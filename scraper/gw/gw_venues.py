"""
gw_venues.py
============

Builds the Foggy Bottom campus map: GW buildings, a pin for every room in the
schedule, nearby places, background streets and greens, and precomputed walks
between every pair of buildings. Mount Vernon and the Virginia campus are left
out for now; classes there show as "not on the map".

Sources (public, no key):
  - GW building list       https://explore.gwu.edu/buildings  (code, name, address)
  - OpenStreetMap (ODbL)   building outlines, streets and footpaths, places,
                           downloaded in tiles from the OpenStreetMap API
                           (credit shown on the map)

Writes src/data/venues/:
  venues.json   size/origin, one level, buildings, venues (keyed by the exact
                venue string in the schedule, e.g. "FNGR 222"), landmarks
  terrain.json  greens, pitches, roads, paths and other buildings (background)
  walks.json    shortest walking route between every pair of GW buildings

Usage:
    python scraper/gw/gw_venues.py              # use cached downloads
    python scraper/gw/gw_venues.py --refresh    # re-download everything
"""

from __future__ import annotations

import argparse
import heapq
import html
import json
import math
import re
import sys
import time
import unicodedata
import xml.etree.ElementTree as ET
from collections import Counter, defaultdict
from pathlib import Path

import requests
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[2]
CACHE = Path(__file__).resolve().parent / "cache"
OUT = ROOT / "src" / "data" / "venues"
API = ROOT / "src" / "data" / "api"
USER_AGENT = "GWCourses campus map (unofficial student project)"

# Foggy Bottom, with room for the streets around it and the Flagg Building on 17th St.
# The campuses on the map, each (south, west, north, east). Foggy Bottom first:
# the map opens on it. Mount Vernon is about 4 km north-west, linked by the
# Vern Express shuttle.
CAMPUSES = {
    "fb": ("Foggy Bottom", (38.8925, -77.0560, 38.9045, -77.0375)),
    "mv": ("Mount Vernon", (38.9145, -77.0950, 38.9215, -77.0845)),
}
# Where the Vern Express picks up on each campus: a building and the side whose
# street it stops on, or an OSM node by name.
SHUTTLE_STOPS = {
    "fb": ("side", ("TOMP", "west")),  # 23rd St NW, in front of Tompkins Hall
    # Campus Drive, in front of the Women's Leadership Program (GW's Mount
    # Vernon map; OSM's own stop node sits east of the Academic Building).
    "mv": ("point", (38.917901, -77.090648)),
}
SHUTTLE_STOP_NAMES = {
    "fb": "Vern Express stop (23rd St, Tompkins Hall)",
    "mv": "Vern Express stop (Women's Leadership Program)",
}
# Other stops GW's maps show, as markers only: trips are routed via the stops above.
SHUTTLE_EXTRA_STOPS = {
    "mv": [("Vern Express stop (Somers Hall)", 38.917833, -77.089528)],
}
SHUTTLE_LANDMARK = re.compile(r"vern express|campus express", re.I)
LAT0 = min(b[0] for _, b in CAMPUSES.values())  # south
LAT1 = max(b[2] for _, b in CAMPUSES.values())  # north
LON0 = min(b[1] for _, b in CAMPUSES.values())  # west
LON1 = max(b[3] for _, b in CAMPUSES.values())  # east
M_PER_LAT = 111_132.0
M_PER_LON = 111_320.0 * math.cos(math.radians((LAT0 + LAT1) / 2))

OSM_API = "https://api.openstreetmap.org/api/0.6/map"
# Downloaded per campus, in tiles that stay well under the API's 50,000-node
# cap; streets reach a little past each box so walks along its edge still
# route. {campus: (cache file prefix, columns, rows)}.
TILES = {"fb": ("osm_tile", 4, 3), "mv": ("osm_mv_tile", 2, 2)}


def campus_of(lat: float, lon: float) -> str | None:
    for cid, (_, (s, w, n, e)) in CAMPUSES.items():
        if s <= lat <= n and w <= lon <= e:
            return cid
    return None

# Buildings on the Foggy Bottom campus that classes use but GW's list leaves
# out: {code: (name, street address)}. Empty while GW's list covers them all.
EXTRA_BUILDINGS: dict[str, tuple[str, str]] = {}

# GW buildings that OpenStreetMap maps as part of a larger building, by the
# OSM building's name. Phillips, Rome and Smith Hall form the Academic Center.
OSM_NAME_HINTS = {
    "PHIL": "academic center",
    "ROME": "academic center",
    "SMTH": "academic center",
}

# Foggy Bottom's walkways, plazas and cut-throughs, placed by hand from the
# orange areas on GW's own campus map (see walkways.json): plazas as
# rectangles, paths as straight centrelines with a width. They are drawn like
# sidewalks and can be walked across in any direction.
WALKWAYS_FILE = Path(__file__).resolve().parent / "walkways.json"
WALKWAY_GRID_M = 1.5  # spacing of the walkable points laid over each area

# OpenStreetMap names not shown on the map: Veterans Memorial Park is drawn as
# part of Kogan Plaza's green.
HIDDEN_LABELS = {"Veterans Memorial Park"}

# Open spaces OpenStreetMap does not name as an area: {name: (lat, lon)}.
NAMED_PLAZAS = {
    "Kogan Plaza": (38.89888, -77.04734),
    "The Quad": (38.917901, -77.089799),
}

# Extra doors, by the side of the building they are on, for entrances that
# neither OpenStreetMap nor GW's list records. Add to this as you find them.
EXTRA_ENTRANCE_SIDES: dict[str, list[str]] = {
    "MON": ["north"],  # onto Kogan Plaza, as well as G Street
}

# Venue text that is not a place.
NOT_A_PLACE = re.compile(r"^(TBA|ON ?LINE|SEE DEPT|SEE INSTR|REMOTE|OFF CAMPUS|ARR)\b", re.I)

WALK_SPEED = 1.25  # metres per second, an unhurried walk between classes
WALKABLE = {
    "footway", "path", "pedestrian", "steps", "living_street", "residential",
    "service", "unclassified", "tertiary", "tertiary_link", "secondary",
    "secondary_link", "primary", "primary_link", "corridor", "cycleway", "track",
}
ROAD_CLASS = {
    "primary": "major", "primary_link": "major", "secondary": "major",
    "secondary_link": "major", "tertiary": "major", "tertiary_link": "major",
    "trunk": "major", "trunk_link": "major", "motorway": "major", "motorway_link": "major",
    "unclassified": "minor", "residential": "minor", "service": "minor", "living_street": "minor",
    "pedestrian": "path", "footway": "path", "path": "path", "steps": "path", "cycleway": "path",
}


# ---------------------------------------------------------------------------
# geometry
# ---------------------------------------------------------------------------


def to_m(lon: float, lat: float) -> tuple[float, float]:
    return ((lon - LON0) * M_PER_LON, (LAT1 - lat) * M_PER_LAT)


def to_lonlat(x: float, y: float) -> tuple[float, float]:
    return (LON0 + x / M_PER_LON, LAT1 - y / M_PER_LAT)


def dist_ll(a: tuple[float, float], b: tuple[float, float]) -> float:
    ax, ay = to_m(*a)
    bx, by = to_m(*b)
    return math.hypot(ax - bx, ay - by)


def simplify(pts: list[tuple[float, float]], tol: float) -> list[tuple[float, float]]:
    """Douglas-Peucker in map metres."""
    if len(pts) < 3:
        return pts

    def perp(p, a, b):
        (px, py), (ax, ay), (bx, by) = p, a, b
        dx, dy = bx - ax, by - ay
        if dx == dy == 0:
            return math.hypot(px - ax, py - ay)
        t = max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)))
        return math.hypot(px - (ax + t * dx), py - (ay + t * dy))

    keep = [False] * len(pts)
    keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        i, j = stack.pop()
        best, idx = 0.0, None
        for k in range(i + 1, j):
            d = perp(pts[k], pts[i], pts[j])
            if d > best:
                best, idx = d, k
        if idx is not None and best > tol:
            keep[idx] = True
            stack += [(i, idx), (idx, j)]
    return [p for p, k in zip(pts, keep) if k]


def flat(pts: list[tuple[float, float]]) -> list[float]:
    return [round(c, 1) for p in pts for c in p]


def point_in(poly: list[tuple[float, float]], x: float, y: float) -> bool:
    hit = False
    for (ax, ay), (bx, by) in zip(poly, poly[1:] + poly[:1]):
        if (ay > y) != (by > y) and x < (bx - ax) * (y - ay) / (by - ay) + ax:
            hit = not hit
    return hit


def hull(pts: list[tuple[float, float]], pad: float = 0.0) -> list[tuple[float, float]]:
    """Convex hull (monotone chain), pushed out by `pad` metres from its centre."""
    pts = sorted(set(pts))
    if len(pts) < 3:
        return pts

    def cross(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

    lower, upper = [], []
    for p in pts:
        while len(lower) >= 2 and cross(lower[-2], lower[-1], p) <= 0:
            lower.pop()
        lower.append(p)
    for p in reversed(pts):
        while len(upper) >= 2 and cross(upper[-2], upper[-1], p) <= 0:
            upper.pop()
        upper.append(p)
    ring = lower[:-1] + upper[:-1]
    if pad:
        cx = sum(p[0] for p in ring) / len(ring)
        cy = sum(p[1] for p in ring) / len(ring)
        out = []
        for x, y in ring:
            d = math.hypot(x - cx, y - cy) or 1
            out.append((x + (x - cx) / d * pad, y + (y - cy) / d * pad))
        ring = out
    return ring


def centre(ring: list[tuple[float, float]]) -> tuple[float, float]:
    """Area centroid of a ring in metres (falls back to the vertex mean)."""
    a = cx = cy = 0.0
    for (x0, y0), (x1, y1) in zip(ring, ring[1:] + ring[:1]):
        f = x0 * y1 - x1 * y0
        a += f
        cx += (x0 + x1) * f
        cy += (y0 + y1) * f
    if abs(a) < 1e-6:
        return (sum(p[0] for p in ring) / len(ring), sum(p[1] for p in ring) / len(ring))
    return (cx / (3 * a), cy / (3 * a))


# ---------------------------------------------------------------------------
# fetching (cached)
# ---------------------------------------------------------------------------


def cached(name: str, refresh: bool, fetch) -> str:
    path = CACHE / name
    if path.exists() and not refresh:
        return path.read_text(encoding="utf-8")
    text = fetch()
    CACHE.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")
    return text


def fetch_gw_list() -> str:
    r = requests.get("https://explore.gwu.edu/buildings", headers={"User-Agent": USER_AGENT}, timeout=60)
    r.raise_for_status()
    return r.text


def fetch_tile(south: float, west: float, north: float, east: float) -> str:
    url = f"{OSM_API}?bbox={west:.5f},{south:.5f},{east:.5f},{north:.5f}"
    for attempt in range(4):
        try:
            r = requests.get(url, headers={"User-Agent": USER_AGENT}, timeout=120)
            if r.ok and "<osm" in r.text[:400]:
                return r.text
            print(f"  {url}: {r.status_code}", file=sys.stderr)
        except requests.RequestException as e:
            print(f"  {url}: {str(e)[:80]}", file=sys.stderr)
        time.sleep(5 * (attempt + 1))
    sys.exit("OpenStreetMap is unreachable; try again later")


def load_osm(refresh: bool) -> dict[str, list[dict]]:
    """Download the area in tiles from the OpenStreetMap API (cached), merge
    them, and split the result into the groups the map uses. Elements have the
    same shape as Overpass "out body geom" output."""
    nodes: dict[int, dict] = {}
    ways: dict[int, dict] = {}
    rels: dict[int, dict] = {}
    tiles = []
    for cid, (prefix, cols, rows) in TILES.items():
        bs, bw, bn, be = CAMPUSES[cid][1]
        s0, w0, n0, e0 = bs - 0.001, bw - 0.0015, bn + 0.001, be + 0.0015
        for i in range(cols):
            for j in range(rows):
                tiles.append((f"{prefix}_{i}_{j}.osm",
                              s0 + (n0 - s0) * j / rows, w0 + (e0 - w0) * i / cols,
                              s0 + (n0 - s0) * (j + 1) / rows, w0 + (e0 - w0) * (i + 1) / cols))
    for name, south, west, north, east in tiles:
            text = cached(name, refresh, lambda a=(south, west, north, east): fetch_tile(*a))
            root = ET.fromstring(text)
            for el in root:
                tags = {t.get("k"): t.get("v") for t in el.findall("tag")}
                eid = int(el.get("id", 0))
                if el.tag == "node":
                    nodes[eid] = {"type": "node", "id": eid, "lat": float(el.get("lat")),
                                  "lon": float(el.get("lon")), "tags": tags}
                elif el.tag == "way":
                    ways[eid] = {"type": "way", "id": eid, "tags": tags,
                                 "nodes": [int(nd.get("ref")) for nd in el.findall("nd")]}
                elif el.tag == "relation":
                    rels[eid] = {"type": "relation", "id": eid, "tags": tags,
                                 "members": [{"type": m.get("type"), "ref": int(m.get("ref")),
                                              "role": m.get("role")} for m in el.findall("member")]}
    for w in ways.values():
        w["geometry"] = [{"lat": nodes[n]["lat"], "lon": nodes[n]["lon"]} for n in w["nodes"] if n in nodes]
        if len(w["geometry"]) != len(w["nodes"]):
            w["nodes"] = [n for n in w["nodes"] if n in nodes]
    for r in rels.values():
        for m in r["members"]:
            if m["type"] == "way" and m["ref"] in ways:
                m["geometry"] = ways[m["ref"]]["geometry"]

    def in_box(e: dict) -> bool:
        pts = e.get("geometry") or [g for m in e.get("members", []) for g in m.get("geometry", [])]
        if e["type"] == "node":
            pts = [e]
        return any(campus_of(p["lat"], p["lon"]) for p in pts)

    def has(e: dict, key: str, values: set[str] | None = None) -> bool:
        v = e["tags"].get(key)
        return v is not None and (values is None or v in values)

    every = list(ways.values()) + list(rels.values())
    return {
        "buildings": [e for e in every if has(e, "building") and in_box(e)],
        "highways": [w for w in ways.values() if has(w, "highway")],
        "pois": [n for n in nodes.values() if n["tags"] and in_box(n) and (
            has(n, "amenity", {"cafe", "restaurant", "fast_food", "library", "atm", "bank", "pharmacy", "food_court"})
            or has(n, "railway", {"station", "subway_entrance"}) or has(n, "highway", {"bus_stop"})
            or has(n, "leisure", {"fitness_centre", "sports_centre"}))],
        "entrances": [n for n in nodes.values() if "entrance" in n["tags"] and in_box(n)
                      and n["tags"].get("entrance") not in ("emergency", "no", "exit")],
        "areas": [w for w in ways.values() if in_box(w) and (
            has(w, "leisure", {"park", "pitch", "garden"}) or has(w, "landuse", {"grass"})
            or has(w, "amenity", {"parking"}))],
    }


# ---------------------------------------------------------------------------
# GW buildings
# ---------------------------------------------------------------------------


def parse_gw_list(page: str) -> dict[str, dict]:
    """{code: {name, address, lon, lat}} from GW's building list."""
    soup = BeautifulSoup(page, "html.parser")
    out = {}
    for h3 in soup.find_all("h3"):
        span = h3.find("span", class_="testimonial-light")
        if not span:
            continue
        code = span.get_text(" ", strip=True).strip("() ").replace("\xa0", " ")
        name = " ".join(h3.get_text(" ", strip=True).replace(span.get_text(" ", strip=True), "").split())
        p = h3.find_next_sibling("p")
        address, lon, lat = "", None, None
        if p and p.find("a"):
            a = p.find("a")
            address = " ".join(a.get_text(" ", strip=True).split())
            m = re.search(r"@(-?\d+\.\d+),(-?\d+\.\d+)", a.get("href", ""))
            m2 = re.search(r"!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)", a.get("href", ""))
            if m2:
                lat, lon = float(m2.group(1)), float(m2.group(2))
            elif m:
                lat, lon = float(m.group(1)), float(m.group(2))
        # "Accessible entrance located on the south-east side of the building
        # off of G Street": the sides of the building its doors are on.
        notes = []
        for sib in h3.find_next_siblings():
            if sib.name == "h3":
                break
            notes.append(sib.get_text(" ", strip=True))
        sides = re.findall(r"\b((?:north|south)(?:-(?:east|west))?|east|west)\b(?=[^.]*?\bsides?\b)",
                           " ".join(notes).lower())
        out[code] = {"code": code, "name": html.unescape(name), "address": address, "lon": lon, "lat": lat,
                     "sides": sides}
    return out


STREET_WORDS = {"st": "street", "nw": "northwest", "ne": "northeast", "sw": "southwest",
                "se": "southeast", "ave": "avenue", "av": "avenue", "rd": "road"}


def norm_address(a: str) -> str:
    words = re.sub(r"[^a-z0-9 ]", " ", re.sub(r"\(eye\)", "", a.lower())).split()
    return " ".join(STREET_WORDS.get(w, w) for w in words)


def norm_name(n: str) -> str:
    """Lower case, no accents ("Duquès" -> "duques"), "&" -> "and"."""
    n = unicodedata.normalize("NFKD", n).encode("ascii", "ignore").decode()
    return " ".join(re.sub(r"[^a-z0-9 ]", " ", n.lower().replace("&", "and")).split())


# ---------------------------------------------------------------------------
# OSM shapes
# ---------------------------------------------------------------------------


def join_segments(parts: list[list[dict]]) -> list[list[dict]]:
    """Join a multipolygon's open outer pieces end to end into closed rings."""
    key = lambda p: (p["lat"], p["lon"])  # noqa: E731
    rings, open_parts = [], [list(p) for p in parts if p]
    while open_parts:
        cur = open_parts.pop()
        while key(cur[0]) != key(cur[-1]):
            for i, nxt in enumerate(open_parts):
                if key(nxt[0]) == key(cur[-1]):
                    cur += nxt[1:]
                elif key(nxt[-1]) == key(cur[-1]):
                    cur += nxt[::-1][1:]
                else:
                    continue
                open_parts.pop(i)
                break
            else:
                break  # cannot close: drop it
        if key(cur[0]) == key(cur[-1]):
            rings.append(cur)
    return rings


def outer_rings(e: dict) -> list[list[tuple[float, float]]]:
    if e["type"] == "way" and e.get("geometry"):
        rings = [e["geometry"]]
    elif e["type"] == "relation":
        rings = join_segments([m["geometry"] for m in e.get("members", [])
                               if m.get("role") == "outer" and m.get("geometry")])
    else:
        rings = []
    out = []
    for g in rings:
        pts = [to_m(p["lon"], p["lat"]) for p in g]
        if len(pts) >= 4 and pts[0] == pts[-1]:
            out.append(pts[:-1])
    return out


def osm_address(tags: dict) -> str:
    if "addr:housenumber" in tags and "addr:street" in tags:
        return norm_address(f'{tags["addr:housenumber"]} {tags["addr:street"]}')
    return ""


def match_buildings(gw: dict[str, dict], osm_buildings: list[dict]):
    shapes = []
    for e in osm_buildings:
        rings = outer_rings(e)
        if rings:
            tags = e.get("tags", {})
            shapes.append({"id": e["id"], "tags": tags, "rings": rings,
                           "name": norm_name(tags.get("name", "")), "addr": osm_address(tags)})

    matched, unmatched = {}, []
    for code, b in gw.items():
        want = norm_name(b["name"])
        addr = norm_address(b["address"])
        cand = [s for s in shapes if s["name"] and (s["name"] == want or want in s["name"] or s["name"] in want)]
        if not cand and code in OSM_NAME_HINTS:
            cand = [s for s in shapes if s["name"] == OSM_NAME_HINTS[code]]
        if not cand and addr:
            same = [s for s in shapes if s["addr"] == addr]
            if len(same) == 1:
                cand = same
        if not cand and b["lon"] is not None:
            x, y = to_m(b["lon"], b["lat"])
            cand = [s for s in shapes if any(point_in(r, x, y) for r in s["rings"])]
        if cand:
            best = max(cand, key=lambda s: sum(abs(sum(x0 * y1 - x1 * y0 for (x0, y0), (x1, y1) in zip(r, r[1:] + r[:1]))) for r in s["rings"]))
            matched[code] = best
        else:
            unmatched.append(code)
    return matched, shapes, unmatched


# ---------------------------------------------------------------------------
# venues from the schedule
# ---------------------------------------------------------------------------


def schedule_venues() -> Counter:
    """Each distinct meeting's venue string, counted."""
    counts: Counter = Counter()
    for path in sorted((API / "indexes").glob("*.json")):
        seen = set()
        for code, opts in json.loads(path.read_text()).items():
            for slots in opts.values():
                for s in slots:
                    key = (code, s["group"], s["day"], s["time"], s["venue"])
                    if key not in seen:
                        seen.add(key)
                        counts[s["venue"].strip()] += 1
    return counts


def resolve(venue: str, codes: list[str]) -> str | None:
    """"SEH 1300 AND SEH 1400" -> "SEH"; None when no mapped building is named."""
    for part in re.split(r" AND | / ", venue):
        part = part.strip()
        if not part or NOT_A_PLACE.match(part):
            continue
        for code in codes:  # longest first, so "1957 E" wins over "1957"
            if part == code or part.startswith(code + " "):
                return code
    return None


# ---------------------------------------------------------------------------
# walking network
# ---------------------------------------------------------------------------


def seg_dist(x: float, y: float, a: tuple[float, float], b: tuple[float, float]) -> float:
    (ax, ay), (bx, by) = a, b
    dx, dy = bx - ax, by - ay
    t = 0 if dx == dy == 0 else max(0, min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
    return math.hypot(x - (ax + t * dx), y - (ay + t * dy))


class Walkways:
    """The hand-placed walkways in map metres: plazas (rings) and paths
    (centrelines with a width)."""

    def __init__(self) -> None:
        data = json.loads(WALKWAYS_FILE.read_text(encoding="utf-8"))
        self.areas = [[to_m(lon, lat) for lon, lat in a["ring"]] for a in data["areas"]]
        self.lawns = [[to_m(lon, lat) for lon, lat in a["ring"]] for a in data.get("lawns", [])]
        self.osm_path_areas = [[to_m(lon, lat) for lon, lat in a["ring"]]
                               for a in data.get("osmPathAreas", [])]
        self.paths = [(p["width"], [to_m(lon, lat) for lon, lat in p["line"]]) for p in data["paths"]]
        # City blocks whose walkways are all mapped here, kept 10 m in from the
        # street centrelines so sidewalks stay out of them.
        self.blocks = []
        for b in data.get("blocks", []):
            pts = [to_m(lon, lat) for lon, lat in b["ring"]]
            xs, ys = [p[0] for p in pts], [p[1] for p in pts]
            self.blocks.append((min(xs) + 10, min(ys) + 10, max(xs) - 10, max(ys) - 10))
        self.boxes = []
        for r in self.areas:
            xs, ys = [p[0] for p in r], [p[1] for p in r]
            self.boxes.append((min(xs), min(ys), max(xs), max(ys)))
        for w, line in self.paths:
            xs, ys = [p[0] for p in line], [p[1] for p in line]
            self.boxes.append((min(xs) - w / 2, min(ys) - w / 2, max(xs) + w / 2, max(ys) + w / 2))

    def styles_osm_paths(self, pts: list[tuple[float, float]]) -> bool:
        """Whether a path lies in an area whose OSM paths are drawn as walkways."""
        return any(all(point_in(r, x, y) for x, y in pts) for r in self.osm_path_areas)

    def in_mapped_block(self, x: float, y: float) -> bool:
        return any(x0 <= x <= x1 and y0 <= y <= y1 for x0, y0, x1, y1 in self.blocks)

    def contains(self, x: float, y: float) -> bool:
        for r in self.areas:
            if point_in(r, x, y):
                return True
        for w, line in self.paths:
            if any(seg_dist(x, y, a, b) <= w / 2 for a, b in zip(line, line[1:])):
                return True
        return False


def build_graph(highways: list[dict], walkways: Walkways | None = None, blocked=None):
    coords: dict[int, tuple[float, float]] = {}
    adj: dict[int, list[tuple[int, float]]] = defaultdict(list)
    for w in highways:
        tags = w.get("tags", {})
        # Campus paths are often tagged private; students may use them, so only
        # an explicit "no" keeps walkers out.
        if tags.get("highway") not in WALKABLE or tags.get("foot") == "no" or tags.get("access") == "no":
            continue
        nodes, geom = w.get("nodes", []), w.get("geometry", [])
        if len(nodes) != len(geom):
            continue
        for n, g in zip(nodes, geom):
            coords[n] = (g["lon"], g["lat"])
        for a, b in zip(nodes, nodes[1:]):
            d = dist_ll(coords[a], coords[b])
            adj[a].append((b, d))
            adj[b].append((a, d))
        # An open plaza (pedestrian area) can be walked straight across, not
        # only around its edge: link edge points whose straight line stays inside.
        if tags.get("area") == "yes" and nodes[0] == nodes[-1] and len(nodes) <= 120:
            ring = [to_m(*coords[n]) for n in nodes[:-1]]
            ids = nodes[:-1]
            for i in range(len(ids)):
                for j in range(i + 2, len(ids)):
                    (x0, y0), (x1, y1) = ring[i], ring[j]
                    if all(point_in(ring, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t) for t in (0.2, 0.4, 0.5, 0.6, 0.8)):
                        d = math.dist(ring[i], ring[j])
                        adj[ids[i]].append((ids[j], d))
                        adj[ids[j]].append((ids[i], d))

    # Walkways: a fine grid of points over each area, each linked to its
    # neighbours (diagonals too), so a route can cut straight across. Points on
    # an area's edge link to the nearest path or street point within 9 m,
    # which joins each walkway to the sidewalks and paths around it.
    if walkways:
        g = WALKWAY_GRID_M
        cell: dict[tuple[int, int], int] = {}
        next_id = -1
        for x0, y0, x1, y1 in walkways.boxes:
            for i in range(int(x0 // g), int(x1 // g) + 1):
                for j in range(int(y0 // g), int(y1 // g) + 1):
                    x, y = (i + .5) * g, (j + .5) * g
                    if (i, j) not in cell and walkways.contains(x, y) and not (blocked and blocked(x, y)):
                        cell[(i, j)] = next_id
                        coords[next_id] = to_lonlat((i + .5) * g, (j + .5) * g)
                        next_id -= 1
        for (i, j), n in cell.items():
            for di, dj in ((1, 0), (0, 1), (1, 1), (1, -1)):
                m = cell.get((i + di, j + dj))
                if m is not None:
                    d = g * math.hypot(di, dj)
                    adj[n].append((m, d))
                    adj[m].append((n, d))
        street = {n: to_m(*coords[n]) for n in coords if n >= 0}
        sgrid: dict[tuple[int, int], list[int]] = defaultdict(list)
        for n, (x, y) in street.items():
            sgrid[(int(x // 10), int(y // 10))].append(n)
        for (i, j), n in cell.items():
            edge = sum((i + di, j + dj) in cell for di, dj in ((1, 0), (-1, 0), (0, 1), (0, -1))) < 4
            x, y = (i + .5) * g, (j + .5) * g
            best, best_d = None, 9.0 if edge else 2.0
            for cx in range(int(x // 10) - 1, int(x // 10) + 2):
                for cy in range(int(y // 10) - 1, int(y // 10) + 2):
                    for m in sgrid[(cx, cy)]:
                        d = math.dist((x, y), street[m])
                        if d < best_d:
                            best, best_d = m, d
            if best is not None:
                adj[n].append((best, best_d))
                adj[best].append((n, best_d))

    # OpenStreetMap paths often stop a step short of the sidewalk they meet
    # (Kogan Plaza's did), leaving them cut off. Join each path end to the
    # nearest other path point within 10 m, as a walker would step across.
    GAP = 10.0
    pos = {n: to_m(*coords[n]) for n in adj}
    grid: dict[tuple[int, int], list[int]] = defaultdict(list)
    for n, (x, y) in pos.items():
        grid[(int(x // GAP), int(y // GAP))].append(n)
    for n in [n for n in adj if len(adj[n]) == 1]:
        x, y = pos[n]
        near = {m for m, _ in adj[n]} | {n}
        best, best_d = None, GAP
        gx, gy = int(x // GAP), int(y // GAP)
        for cx in (gx - 1, gx, gx + 1):
            for cy in (gy - 1, gy, gy + 1):
                for m in grid[(cx, cy)]:
                    if m in near:
                        continue
                    d = math.dist((x, y), pos[m])
                    if d < best_d:
                        best, best_d = m, d
        if best is not None:
            adj[n].append((best, best_d))
            adj[best].append((n, best_d))
    return coords, adj


def walk_network(adj, min_nodes: int = 300) -> set[int]:
    """Every sizeable connected piece of the path network: one per campus.
    Small islands (a lone path in a car park) are left out."""
    seen, keep = set(), set()
    for start in adj:
        if start in seen:
            continue
        comp, stack = {start}, [start]
        while stack:
            n = stack.pop()
            for m, _ in adj[n]:
                if m not in comp:
                    comp.add(m)
                    stack.append(m)
        seen |= comp
        if len(comp) >= min_nodes:
            keep |= comp
    return keep


def largest_component(adj) -> set[int]:
    seen, best = set(), set()
    for start in adj:
        if start in seen:
            continue
        comp, stack = {start}, [start]
        while stack:
            n = stack.pop()
            for m, _ in adj[n]:
                if m not in comp:
                    comp.add(m)
                    stack.append(m)
        seen |= comp
        if len(comp) > len(best):
            best = comp
    return best


def dijkstra(adj, src: int):
    dist, prev = {src: 0.0}, {}
    heap = [(0.0, src)]
    while heap:
        d, n = heapq.heappop(heap)
        if d > dist[n]:
            continue
        for m, w in adj[n]:
            nd = d + w
            if nd < dist.get(m, math.inf):
                dist[m] = nd
                prev[m] = n
                heapq.heappush(heap, (nd, m))
    return dist, prev


def ll_key(lon: float, lat: float) -> str:
    return f"{json.dumps(lon)},{json.dumps(lat)}"


# ---------------------------------------------------------------------------
# main
# ---------------------------------------------------------------------------


POI_CATEGORY = [
    (lambda t: t.get("railway") in ("station", "subway_entrance"), "transport"),
    (lambda t: t.get("highway") == "bus_stop", "transport"),
    (lambda t: t.get("amenity") in ("cafe", "restaurant", "fast_food", "food_court"), "food"),
    (lambda t: t.get("amenity") == "library", "study"),
    (lambda t: t.get("leisure") in ("fitness_centre", "sports_centre"), "sports"),
    (lambda t: t.get("amenity") in ("atm", "bank", "pharmacy"), "services"),
    (lambda t: t.get("amenity") == "parking", "parking"),
]


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--refresh", action="store_true", help="re-download the GW list and OpenStreetMap data")
    a = ap.parse_args()

    gw = parse_gw_list(cached("gw_buildings.html", a.refresh, fetch_gw_list))
    for code, (name, address) in EXTRA_BUILDINGS.items():
        gw.setdefault(code, {"code": code, "name": name, "address": address, "lon": None, "lat": None})
    osm = load_osm(a.refresh)

    matched, shapes, unmatched = match_buildings(gw, osm["buildings"])
    # Mapped campuses only: drop matches whose outline is outside every campus.
    def campus_of_shape(sh: dict) -> str | None:
        cs = {campus_of(*to_lonlat(x, y)[::-1]) for r in sh["rings"] for x, y in r}
        return cs.pop() if len(cs) == 1 else None
    matched = {c: s for c, s in matched.items() if campus_of_shape(s)}
    campus_codes = Counter(campus_of_shape(s) for s in matched.values())
    print(f"GW buildings: {len(gw)} listed, {len(matched)} on the map "
          f"({', '.join(f'{CAMPUSES[c][0]} {n}' for c, n in campus_codes.items())})")
    off_map = sorted(c for c in gw if c not in matched)
    print(f"  not on the map (other campuses or no outline): {', '.join(off_map)}")

    # --- venues -----------------------------------------------------------
    counts = schedule_venues()
    codes = sorted(matched, key=len, reverse=True)
    slots_by_code: Counter = Counter()
    venues = {}
    centres = {c: centre(max(s["rings"], key=len)) for c, s in matched.items()}
    for venue, n in counts.items():
        code = resolve(venue, codes)
        if not code:
            continue
        x, y = centres[code]
        lon, lat = to_lonlat(x, y)
        venues[venue] = {
            "poi": len(venues) + 1,
            "code": venue,
            "name": gw[code]["name"],  # shown under the room, e.g. "Tompkins Hall"
            "b": matched[code]["id"],
            "z": 0,
            "floor": None,
            "lon": round(lon, 6),
            "lat": round(lat, 6),
            "x": round(x, 1),
            "y": round(y, 1),
            "how": "exact",
            "slots": n,
        }
        slots_by_code[code] += n
    physical = {v: n for v, n in counts.items() if v and not NOT_A_PLACE.match(v)}
    on_map = sum(n for v, n in physical.items() if v in venues)
    total = sum(physical.values())
    print(f"Class meetings with a room: {total}; on the map: {on_map} ({on_map / total:.0%})")
    missing = Counter()
    for v, n in physical.items():
        if v not in venues:
            missing[v.split(" AND ")[0].rsplit(" ", 1)[0]] += n
    print("  most common buildings not on the map:", ", ".join(f"{b} ({n})" for b, n in missing.most_common(15)))

    # --- buildings ----------------------------------------------------------
    # Codes that share one OSM outline (the Academic Center) become one building.
    by_shape: dict[int, list[str]] = defaultdict(list)
    for code, s in matched.items():
        by_shape[s["id"]].append(code)
    buildings = []
    for sid, cs in by_shape.items():
        cs.sort(key=lambda c: -slots_by_code[c])
        s = matched[cs[0]]
        names = [gw[c]["name"] for c in cs]
        if len(cs) == 1:
            name = names[0]
        elif any(c in OSM_NAME_HINTS for c in cs):  # "Academic Center (Phillips Hall, ...)"
            name = f'{s["tags"].get("name", names[0])} ({", ".join(names)})'
        else:  # "Ross Hall and Himmelfarb Library"
            name = " and ".join(names)
        buildings.append({
            "id": sid,
            "name": name,
            "short": "/".join(cs),
            "rings": [flat(simplify(r + r[:1], 0.6)[:-1]) for r in s["rings"]],
            "levels": [0],
            "slots": sum(slots_by_code[c] for c in cs),
            "indoor": False,
            "hall": len(cs) == 1 and "house" in names[0].lower() and not slots_by_code[cs[0]],
        })
    buildings.sort(key=lambda b: b["name"])
    building_ids = {s["id"] for s in matched.values()}

    # --- landmarks ----------------------------------------------------------
    landmarks = []
    for e in osm["pois"] + osm["areas"]:
        tags = e.get("tags", {})
        cat = next((c for test, c in POI_CATEGORY if test(tags)), None)
        if not cat:
            continue
        if e["type"] == "node":
            lon, lat = e["lon"], e["lat"]
            x, y = to_m(lon, lat)
        else:
            rings = outer_rings(e)
            if not rings:
                continue
            x, y = centre(rings[0])
        name = tags.get("name") or {"transport": "Bus stop" if tags.get("highway") == "bus_stop" else "Metro entrance",
                                    "parking": "Parking"}.get(cat)
        if not name:
            continue
        inside = next((s["id"] for s in matched.values() if any(point_in(r, x, y) for r in s["rings"])), None)
        landmarks.append({"id": e["id"], "c": cat, "n": name, "b": inside, "z": 0, "x": round(x, 1), "y": round(y, 1)})

    # Residence halls: OSM dormitories that are not one of GW's teaching buildings.
    for sh in shapes:
        if sh["tags"].get("building") == "dormitory" and sh["tags"].get("name") and sh["id"] not in building_ids:
            x, y = centre(max(sh["rings"], key=len))
            landmarks.append({"id": sh["id"], "c": "hall", "n": sh["tags"]["name"], "b": None,
                              "z": 0, "x": round(x, 1), "y": round(y, 1)})

    # Each campus's extent, for the map's campus switcher and first view.
    campuses = []
    for cid, (cname, _) in CAMPUSES.items():
        xs, ys = [], []
        for code, sh in matched.items():
            if campus_of_shape(sh) == cid:
                for r in sh["rings"]:
                    xs += [p[0] for p in r]
                    ys += [p[1] for p in r]
        if xs:
            campuses.append({"id": cid, "name": cname,
                             "bounds": [round(min(xs) - 40), round(min(ys) - 40),
                                        round(max(xs) + 40), round(max(ys) + 40)]})

    width, height = to_m(LON1, LAT0)
    data = {
        "size": {"width": round(width), "height": round(height)},
        "origin": {"lon0": LON0, "lat1": LAT1, "mPerLon": round(M_PER_LON, 3), "mPerLat": M_PER_LAT},
        "levels": [{"z": 0, "name": "Ground"}],
        "campuses": campuses,
        "buildings": buildings,
        "venues": dict(sorted(venues.items())),
        "landmarks": landmarks,
    }

    # --- terrain (background) ----------------------------------------------
    # Buildings, for keeping walkway points and lawns out of them.
    INDEX = 25.0
    ring_index: dict[tuple[int, int], list] = defaultdict(list)
    for sh in shapes:
        for r in sh["rings"]:
            xs, ys = [p[0] for p in r], [p[1] for p in r]
            for i in range(int(min(xs) // INDEX), int(max(xs) // INDEX) + 1):
                for j in range(int(min(ys) // INDEX), int(max(ys) // INDEX) + 1):
                    ring_index[(i, j)].append(r)

    def in_building(x: float, y: float) -> bool:
        return any(point_in(r, x, y) for r in ring_index.get((int(x // INDEX), int(y // INDEX)), []))

    walkways = Walkways()
    terrain = {"green": [], "pitch": [], "water": [], "streams": [],
               "roads": {"major": [], "minor": [], "path": []}, "blocks": [],
               "plaza": [], "labels": []}

    def label(name: str, ring: list[tuple[float, float]]) -> None:
        x, y = centre(ring)
        if name not in HIDDEN_LABELS and 0 <= x <= to_m(LON1, LAT0)[0] and 0 <= y <= to_m(LON1, LAT0)[1]:
            terrain["labels"].append({"n": name, "x": round(x, 1), "y": round(y, 1)})

    # Paved open spaces people walk across: OSM pedestrian areas, and the
    # named plazas OSM only draws as paths.
    for wy in osm["highways"]:
        t = wy.get("tags", {})
        if t.get("area") == "yes" and t.get("highway") in ("pedestrian", "footway"):
            for r in outer_rings(wy):
                pts = simplify(r + r[:1], 1.0)
                # Skip one the walkways cover or replace: the plaza layer
                # fills even-odd, so an overlap would punch a hole.
                if len(pts) >= 4 and not walkways.contains(*centre(r)) \
                        and not walkways.in_mapped_block(*centre(r)):
                    terrain["plaza"].append(flat(pts[:-1]))
                    if t.get("name"):
                        label(t["name"], r)
    for r in walkways.areas:
        terrain["plaza"].append(flat(r))
    terrain["walkways"] = [{"w": w, "pts": flat(line)} for w, line in walkways.paths]
    for name, (lat, lon) in NAMED_PLAZAS.items():
        x, y = to_m(lon, lat)
        terrain["labels"].append({"n": name, "x": round(x, 1), "y": round(y, 1)})
    for e in osm["areas"]:
        tags = e.get("tags", {})
        layer = "pitch" if tags.get("leisure") == "pitch" else "green" if (
            tags.get("leisure") in ("park", "garden") or tags.get("landuse") == "grass") else None
        if layer:
            for r in outer_rings(e):
                pts = simplify(r + r[:1], 1.5)
                if len(pts) >= 4:
                    terrain[layer].append(flat(pts[:-1]))
                    if tags.get("name") and layer == "green" and len(r) >= 4:
                        label(tags["name"], r)
    # Lawns from the walkways file, as rectangles of 0.5 m rows less the
    # buildings. OSM greens that touch a lawn join it, so the two never
    # overlap (the green layer fills even-odd) or leave a seam between them.
    STEP = 0.5
    for ring in walkways.lawns:
        lx, ly = [p[0] for p in ring], [p[1] for p in ring]
        joined, kept = [], []
        for g in terrain["green"]:
            gx, gy = g[0::2], g[1::2]
            touches = min(gx) <= max(lx) and max(gx) >= min(lx) and min(gy) <= max(ly) and max(gy) >= min(ly)
            if touches and any(point_in(ring, x, y) for x, y in zip(gx, gy)) or (
                    touches and any(point_in(list(zip(gx, gy)), x, y) for x, y in ring)):
                joined.append(list(zip(gx, gy)))
            else:
                kept.append(g)
        terrain["green"] = kept
        cover = [ring] + joined
        xs = [p[0] for r in cover for p in r]
        ys = [p[1] for r in cover for p in r]

        def open_ground(x: float, y: float) -> bool:
            return any(point_in(r, x, y) for r in cover) and not in_building(x, y)

        rows: list[tuple[float, list[tuple[float, float]]]] = []
        y = min(ys)
        while y < max(ys):
            runs, start, x = [], None, min(xs)
            while x <= max(xs):
                inside = open_ground(x + STEP / 2, y + STEP / 2)
                if inside and start is None:
                    start = x
                if not inside and start is not None:
                    runs.append((start, x))
                    start = None
                x += STEP
            if start is not None:
                runs.append((start, x))
            rows.append((y, runs))
            y += STEP
        # Stack rows whose runs match into taller rectangles.
        open_rects: dict[tuple[float, float], float] = {}
        for y, runs in rows + [(max(ys) + STEP, [])]:
            for run in list(open_rects):
                if run not in runs:
                    y0 = open_rects.pop(run)
                    terrain["green"].append(flat([(run[0], y0), (run[1], y0), (run[1], y), (run[0], y)]))
            for run in runs:
                open_rects.setdefault(run, y)

    for s in shapes:
        if s["id"] in building_ids:
            continue
        for r in s["rings"]:
            pts = simplify(r + r[:1], 1.0)
            if len(pts) >= 4:
                terrain["blocks"].append(flat(pts[:-1]))
    for wy in osm["highways"]:
        cls = ROAD_CLASS.get(wy.get("tags", {}).get("highway"))
        if cls and wy.get("geometry"):
            pts = simplify([to_m(g["lon"], g["lat"]) for g in wy["geometry"]], 1.5)
            if cls != "path":
                if len(pts) >= 2:
                    terrain["roads"][cls].append(flat(pts))
                continue
            # On campuses whose paths all count as walkways (Mount Vernon), draw
            # OSM's own paths in the walkway style.
            if pts and walkways.styles_osm_paths(pts):
                terrain["walkways"].append({"w": 2.5, "pts": flat(pts)})
                continue
            # The walkways show where to walk: drop the OSM path lines that run
            # across them or through a block whose walkways are all mapped,
            # which only clutter the drawing. Routing still uses them.
            run: list[tuple[float, float]] = []
            for a, b in zip(pts, pts[1:]):
                mid = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
                if walkways.contains(*mid) or walkways.in_mapped_block(*mid) \
                        or (walkways.contains(*a) and walkways.contains(*b)):
                    if len(run) >= 2:
                        terrain["roads"]["path"].append(flat(run))
                    run = []
                    continue
                run = run or [a]
                run.append(b)
            if len(run) >= 2:
                terrain["roads"]["path"].append(flat(run))

    # --- walks ----------------------------------------------------------------
    coords, adj = build_graph(osm["highways"], walkways, in_building)
    main_part = walk_network(adj)
    nodes = [n for n in main_part]
    node_m = {n: to_m(*coords[n]) for n in nodes}

    def snap(x: float, y: float) -> int:
        return min(nodes, key=lambda n: (node_m[n][0] - x) ** 2 + (node_m[n][1] - y) ** 2)

    def nearest(x: float, y: float, limit: float) -> tuple[int, float] | None:
        n = snap(x, y)
        d = math.dist((x, y), node_m[n])
        return (n, d) if d <= limit else None

    DIRS = {"north": (0, -1), "south": (0, 1), "east": (1, 0), "west": (-1, 0),
            "north-east": (1, -1), "north-west": (-1, -1), "south-east": (1, 1), "south-west": (-1, 1)}
    osm_entrances = [to_m(e["lon"], e["lat"]) for e in osm["entrances"]]

    def entrances_for(code: str) -> list[tuple[float, float]]:
        """Door points on a building's outline: tagged entrances, places where a
        footpath meets the wall, and the sides GW's list names."""
        rings = matched[code]["rings"]
        outline = [p for r in rings for p in r]

        def near_wall(x: float, y: float, tol: float) -> bool:
            for r in rings:
                for (ax, ay), (bx, by) in zip(r, r[1:] + r[:1]):
                    dx, dy = bx - ax, by - ay
                    t = 0 if dx == dy == 0 else max(0, min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
                    if math.hypot(x - (ax + t * dx), y - (ay + t * dy)) <= tol:
                        return True
            return False

        pts = [p for p in osm_entrances if near_wall(*p, 3.0)]
        pts += [node_m[n] for n in nodes if len(adj[n]) == 1 and near_wall(*node_m[n], 4.0)]
        cx, cy = centres[code]
        # Any side that faces a street or path within 15 m likely has a door.
        for dx, dy in ((0, -1), (0, 1), (1, 0), (-1, 0)):
            p = max(outline, key=lambda q: (q[0] - cx) * dx + (q[1] - cy) * dy)
            if math.dist(p, node_m[snap(*p)]) <= 15:
                pts.append(p)
        for side in gw[code].get("sides", []) + EXTRA_ENTRANCE_SIDES.get(code, []):
            dx, dy = DIRS[side]
            pts.append(max(outline, key=lambda p: (p[0] - cx) * dx + (p[1] - cy) * dy))
        if not pts:  # nothing known: a door on each side of the building
            for dx, dy in DIRS.values():
                if abs(dx) + abs(dy) == 1:
                    pts.append(max(outline, key=lambda p: (p[0] - cx) * dx + (p[1] - cy) * dy))
        # Drop near-duplicates.
        out: list[tuple[float, float]] = []
        for p in pts:
            if all(math.dist(p, q) > 6 for q in out):
                out.append(p)
        return out

    INSIDE_M = 15  # an allowance for the walk inside each building

    stops, doors = {}, {}
    for code in matched:
        x, y = centres[code]
        lon, lat = to_lonlat(x, y)
        stops[code] = (round(lon, 6), round(lat, 6))
        doors[code] = [(p, hit) for p in entrances_for(code) if (hit := nearest(*p, 45.0))]
        if not doors[code]:
            doors[code] = [((x, y), (snap(x, y), math.dist((x, y), node_m[snap(x, y)])))]
    print(f"Entrances: {sum(len(d) for d in doors.values())} across {len(doors)} buildings "
          f"(e.g. MON {len(doors.get('MON', []))}, SEH {len(doors.get('SEH', []))}, GELM {len(doors.get('GELM', []))})")

    def multi_dijkstra(sources: list[tuple[int, float, int]]):
        """Shortest distances from several start nodes, each with a head start."""
        dist, prev, origin = {}, {}, {}
        heap = []
        for node, d0, k in sources:
            if d0 < dist.get(node, math.inf):
                dist[node], origin[node] = d0, k
                heapq.heappush(heap, (d0, node))
        while heap:
            d, n = heapq.heappop(heap)
            if d > dist[n]:
                continue
            for m, w in adj[n]:
                nd = d + w
                if nd < dist.get(m, math.inf):
                    dist[m], prev[m], origin[m] = nd, n, origin[n]
                    heapq.heappush(heap, (nd, m))
        return dist, prev, origin

    walks = {}
    order = sorted(stops)
    for i, ca in enumerate(order):
        src = [(hit[0], hit[1], k) for k, (p, hit) in enumerate(doors[ca])]
        dist, prev, origin = multi_dijkstra(src)
        for cb in order[i + 1:]:
            if doors[ca][0][1][0] == doors[cb][0][1][0] and ca != cb and matched[ca]["id"] == matched[cb]["id"]:
                continue  # codes sharing one building
            best = None
            for p, (n, d_out) in doors[cb]:
                if n in dist and (best is None or dist[n] + d_out < best[0]):
                    best = (dist[n] + d_out, n, p)
            if not best:
                continue
            total, nb, door_b = best
            path = [nb]
            while path[-1] in prev:
                path.append(prev[path[-1]])
            path.reverse()
            door_a = doors[ca][origin[nb]][0]
            pts_m = simplify([door_a] + [node_m[n] for n in path] + [door_b], 1.5)
            metres = total + 2 * INSIDE_M
            pts = []
            for x, y in pts_m:
                lon, lat = to_lonlat(x, y)
                pts += [round(lon, 6), round(lat, 6)]
            walks[f"{ll_key(*stops[ca])}>{ll_key(*stops[cb])}"] = {
                "metres": round(metres),
                "seconds": round(metres / WALK_SPEED),
                "pts": pts,
            }
    print(f"Walks: {len(walks)} building pairs over {len(main_part)} path nodes")

    # --- Vern Express stops ---------------------------------------------------
    # Trips between campuses walk to the shuttle stop, ride, and walk on. Each
    # campus's buildings get a stored walk from the stop, keyed "shuttle:<campus>>
    # <building point>" so the site never mistakes a stop for a building.
    def stop_point(cid: str) -> tuple[float, float]:
        kind, ref = SHUTTLE_STOPS[cid]
        if kind == "osm":
            node = next(e for e in osm["pois"] if e.get("tags", {}).get("name") == ref)
            return to_m(node["lon"], node["lat"])
        if kind == "point":
            lat, lon = ref
            return to_m(lon, lat)
        code, side = ref
        rings = matched[code]["rings"]
        outline = [p for r in rings for p in r]
        cx, cy = centres[code]
        dx, dy = DIRS[side]
        face = max((p[0] - cx) * dx + (p[1] - cy) * dy for p in outline)
        # The kerb: about 10 m out from the middle of that face.
        return cx + dx * (face + 10), cy + dy * (face + 10)

    shuttle = []
    for cid, (cname, _) in CAMPUSES.items():
        if cid not in SHUTTLE_STOPS:
            continue
        sx, sy = stop_point(cid)
        node = snap(sx, sy)
        sx, sy = node_m[node]
        slon, slat = to_lonlat(sx, sy)
        shuttle.append({"campus": cid, "name": SHUTTLE_STOP_NAMES[cid],
                        "lon": round(slon, 6), "lat": round(slat, 6), "x": round(sx, 1), "y": round(sy, 1)})
        dist, prev, _ = multi_dijkstra([(node, 0.0, 0)])
        n_walks = 0
        for code in matched:
            if campus_of_shape(matched[code]) != cid:
                continue
            best = None
            for p, (n, d_out) in doors[code]:
                if n in dist and (best is None or dist[n] + d_out < best[0]):
                    best = (dist[n] + d_out, n, p)
            if not best:
                continue
            total, nb, door = best
            path = [nb]
            while path[-1] in prev:
                path.append(prev[path[-1]])
            path.reverse()  # stop ... building
            pts_m = simplify([node_m[n] for n in path] + [door], 1.5)
            metres = total + INSIDE_M
            pts = []
            for x, y in pts_m:
                lon, lat = to_lonlat(x, y)
                pts += [round(lon, 6), round(lat, 6)]
            walks[f"shuttle:{cid}>{ll_key(*stops[code])}"] = {
                "metres": round(metres), "seconds": round(metres / WALK_SPEED), "pts": pts}
            n_walks += 1
        print(f"Shuttle stop {cid}: {SHUTTLE_STOP_NAMES[cid]} at ({sx:.0f}, {sy:.0f}), {n_walks} walks")
    data["shuttle"] = shuttle
    # One marker per stop, in place of OSM's own (often misplaced) stop nodes.
    data["landmarks"] = [l for l in data["landmarks"] if not SHUTTLE_LANDMARK.search(l["n"])]
    for st in shuttle:
        data["landmarks"].append({"id": f"vex-{st['campus']}", "c": "transport", "n": st["name"],
                                  "b": None, "z": 0, "x": st["x"], "y": st["y"]})
    for cid, extras in SHUTTLE_EXTRA_STOPS.items():
        for i, (name, lat, lon) in enumerate(extras):
            x, y = node_m[snap(*to_m(lon, lat))]
            data["landmarks"].append({"id": f"vex-{cid}-{i + 2}", "c": "transport", "n": name,
                                      "b": None, "z": 0, "x": round(x, 1), "y": round(y, 1)})

    OUT.mkdir(parents=True, exist_ok=True)
    for name, obj in (("venues.json", data), ("terrain.json", terrain), ("walks.json", walks)):
        (OUT / name).write_text(json.dumps(obj, separators=(",", ":"), ensure_ascii=False), encoding="utf-8")
    print(f"Wrote {OUT}/venues.json ({len(buildings)} buildings, {len(venues)} venues, "
          f"{len(landmarks)} places), terrain.json and walks.json")


if __name__ == "__main__":
    main()
