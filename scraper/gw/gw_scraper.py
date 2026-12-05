"""
gw_scraper.py
=============

Scrapes GW's public Schedule of Classes (https://my.gwu.edu/mod/pws/) and
writes the JSON files the site reads, in the same shape the NTU pipeline
produced, so the frontend needs no changes:

    src/data/api/semesters.json         [{code, name}, ...] newest first
    src/data/api/metadata/{Y}_{S}.json  {code: {searchKeys, code, title, au}}
    src/data/api/indexes/{Y}_{S}.json   {code: {optionKey: [slot, ...]}}
    src/data/api/exams/{Y}_{S}.json     {}  (GW exam schedule: not scraped yet)

GW terms map onto the site's academic-year model (year the fall starts in):

    Fall 2026   (termId 202603) -> "2026;1"
    Spring 2027 (termId 202701) -> "2026;2"
    Summer 2027 (termId 202702) -> "2026;S"

Course codes drop the space ("CSCI 1111" -> "CSCI1111") to fit the site's
code pattern. An "option" (NTU's "index") is one lecture section plus one of
each linked section type (lab, discussion), keyed by CRNs joined with "-".

robots.txt on my.gwu.edu allows /mod/pws. Pages are cached under
scraper/gw/cache and requests are spaced out; pass --refetch to re-download.

Usage:
    python scraper/gw/gw_scraper.py --terms 202603 202701 --campuses 1
"""

from __future__ import annotations

import argparse
import itertools
import json
import math
import re
import sys
import time
from pathlib import Path

import requests

import gw_prereqs
from bs4 import BeautifulSoup

BASE = "https://my.gwu.edu/mod/pws/"
ROOT = Path(__file__).resolve().parents[2]
CACHE = Path(__file__).resolve().parent / "cache"
OUT = ROOT / "src" / "data" / "api"
USER_AGENT = "GWCourses course planner (unofficial, student project)"
DELAY_S = 0.5

CAMPUSES = {
    1: "Main Campus",
    2: "Mount Vernon Campus",
    3: "Virginia Science & Technology Campus",
    4: "Off Campus",
    6: "CCAS Dean's Seminars",
    7: "Online Courses",
    8: "Corcoran School of the Arts and Design",
}

DAY_LETTERS = {"M": 1, "T": 2, "W": 3, "R": 4, "F": 5, "S": 6, "U": 7}

# Section title -> one of the site's six class types.
TYPE_RULES = [
    (re.compile(r"\blab", re.I), "LAB"),
    (re.compile(r"discussion|recitation|tutorial|problem session", re.I), "TUT"),
    (re.compile(r"seminar", re.I), "SEM"),
    (re.compile(r"studio", re.I), "DES"),
    (re.compile(r"research|independent study|thesis|dissertation|internship", re.I), "PRJ"),
]

MAX_OPTIONS_PER_LECTURE = 60

_session = requests.Session()
_session.headers["User-Agent"] = USER_AGENT
_last_request = 0.0


# ---------------------------------------------------------------------------
# fetching
# ---------------------------------------------------------------------------


def fetch(path: str, refetch: bool) -> str:
    """GET BASE+path, cached on disk."""
    global _last_request
    name = re.sub(r"[^A-Za-z0-9_.-]+", "_", path) + ".html"
    cached = CACHE / name
    if cached.exists() and not refetch:
        return cached.read_text(encoding="utf-8")
    wait = DELAY_S - (time.monotonic() - _last_request)
    if wait > 0:
        time.sleep(wait)
    for attempt in range(4):
        try:
            r = _session.get(BASE + path, timeout=30)
            r.raise_for_status()
            break
        except requests.RequestException as e:
            if attempt == 3:
                raise
            print(f"  retry {path}: {e}", file=sys.stderr)
            time.sleep(2 ** attempt)
    _last_request = time.monotonic()
    CACHE.mkdir(parents=True, exist_ok=True)
    cached.write_text(r.text, encoding="utf-8")
    return r.text


def fetch_terms(refetch: bool) -> list[tuple[str, str]]:
    """[(termId, "Spring 2027"), ...] from the landing page, newest first."""
    soup = BeautifulSoup(fetch("", refetch), "html.parser")
    names: dict[str, str] = {}
    for a in soup.find_all("a", href=True):
        m = re.search(r"termId=(\d{6})", a["href"])
        if m and m.group(1) not in names:
            names[m.group(1)] = term_name(m.group(1))
    return sorted(names.items(), reverse=True)


def fetch_subjects(camp: int, term: str, refetch: bool) -> list[str]:
    html = fetch(f"subjects.cfm?campId={camp}&termId={term}", refetch)
    return sorted(set(re.findall(r"courses\.cfm\?campId=\d+&termId=\d+&subjId=([A-Za-z0-9]+)", html)))


def fetch_subject_pages(camp: int, term: str, subj: str, refetch: bool) -> list[str]:
    pages = []
    for page in range(1, 50):
        html = fetch(f"courses.cfm?campId={camp}&termId={term}&subjId={subj}&pageNum={page}", refetch)
        pages.append(html)
        if "nextPage()" not in html:
            break
    return pages


# ---------------------------------------------------------------------------
# parsing
# ---------------------------------------------------------------------------


def term_name(term: str) -> str:
    season = {"01": "Spring", "02": "Summer", "03": "Fall"}.get(term[4:], "Term")
    return f"{season} {term[:4]}"


def term_code(term: str) -> tuple[str, str]:
    """termId -> (site semester code "2026;2", file stem "2026_2")."""
    year, part = int(term[:4]), term[4:]
    if part == "03":
        code = f"{year};1"
    elif part == "01":
        code = f"{year - 1};2"
    else:
        code = f"{year - 1};S"
    return code, code.replace(";", "_")


def to_24h(t: str) -> str:
    m = re.fullmatch(r"(\d{1,2}):(\d{2})\s*([AP])M", t.strip(), re.I)
    if not m:
        raise ValueError(t)
    h, mins, ap = int(m.group(1)), m.group(2), m.group(3).upper()
    if ap == "P" and h != 12:
        h += 12
    if ap == "A" and h == 12:
        h = 0
    return f"{h:02d}{mins}"


def duration_units(start: str, end: str) -> int:
    """Half-hour grid rows covered: from the row holding the start to the row
    holding the end, so 11:10-12:25 fills 11:00-12:30 (3 rows)."""
    s = (int(start[:2]) * 60 + int(start[2:])) // 30
    e = math.ceil((int(end[:2]) * 60 + int(end[2:])) / 30)
    return max(1, e - s)


def cell_lines(td) -> list[str]:
    return [s.strip() for s in td.get_text("\n").split("\n") if s.strip()]


def class_type(title: str, is_primary: bool) -> str:
    for rx, t in TYPE_RULES:
        if rx.search(title):
            return t
    return "LEC" if is_primary else "TUT"


def parse_meetings(day_td, room_td) -> list[dict]:
    """Day/time cell "TR\\n11:10AM - 12:25PM" (possibly repeated) -> slots."""
    lines = cell_lines(day_td)
    rooms = [r for r in cell_lines(room_td) if r]
    room = " ".join(rooms) if rooms else ""
    meetings = []
    i = 0
    while i < len(lines):
        days = lines[i]
        times = lines[i + 1] if i + 1 < len(lines) else ""
        i += 2
        m = re.fullmatch(r"(.+?)\s*-\s*(.+)", times)
        if not re.fullmatch(r"[MTWRFSU]+", days) or not m:
            continue
        try:
            start, end = to_24h(m.group(1)), to_24h(m.group(2))
        except ValueError:
            continue
        for d in days:
            meetings.append({"day": DAY_LETTERS[d], "time": f"{start}-{end}",
                             "duration": duration_units(start, end), "venue": room})
    return meetings


def parse_row(tr) -> dict | None:
    tds = tr.find_all("td", recursive=False)
    if len(tds) < 10:
        return None
    status = tds[0].get_text(strip=True).upper()
    crn = tds[1].get_text(strip=True)
    subj_num = " ".join(tds[2].get_text(" ", strip=True).split())
    m = re.fullmatch(r"([A-Z]{2,6})\s+(\d{4}[A-Z]?)", subj_num)
    if not crn.isdigit() or not m:
        return None
    credits = re.search(r"\d+(?:\.\d+)?", tds[5].get_text(" ", strip=True))
    return {
        "status": status,
        "crn": crn,
        "code": m.group(1) + m.group(2),
        "section": tds[3].get_text(strip=True),
        "title": " ".join(tds[4].get_text(" ", strip=True).split()),
        # "3.00" -> "3", "1.50" -> "1.5"
        "credits": f"{float(credits.group(0)):g}" if credits else "0",
        "instructor": " ".join(tds[6].get_text(" ", strip=True).split()),
        "meetings": parse_meetings(tds[8], tds[7]),
    }


# Every attribute code seen, with GW's schedule description of it.
ATTRIBUTES: dict[str, str] = {}


def parse_attributes(tr) -> list[str]:
    """A section's course attribute codes, e.g. ["CAH", "CCOM"]. GW lists each
    as "CODE: Description" (CAH: GenEd:CritThinkingHumanities); retired ones
    say INACTIVE. Descriptions are collected in ATTRIBUTES."""
    out = []
    for row in tr.select("table tr"):
        cells = [c.get_text(" ", strip=True) for c in row.find_all("td")]
        if len(cells) < 2:
            continue
        code = cells[0].rstrip(": ").strip()
        desc = re.sub(r"\s+", " ", cells[1])
        if code and desc and "INACTIVE" not in desc.upper():
            ATTRIBUTES[code] = desc
            out.append(code)
    return out


def parse_page(html: str) -> list[dict]:
    """Each primary section, with its linked sections under "linked"."""
    soup = BeautifulSoup(html, "html.parser")
    out = []
    for table in soup.select("table.courseListing"):
        primary, linked = None, []
        last = None
        for tr in table.find_all("tr"):
            classes = tr.get("class") or []
            # A section's "Course Attributes" sit in a hidden row right after it.
            if "crseRow2" in classes and last is not None and tr.find(
                    "a", attrs={"aria-label": re.compile(r"^View Course Attributes")}):
                last["attributes"] = parse_attributes(tr)
                continue
            if "crseRow1" not in classes:
                continue
            row = parse_row(tr)
            if not row:
                continue
            last = row
            if "secondaryCoursetable" in classes:
                linked.append(row)
            elif primary is None:
                primary = row
        if primary:
            primary["linked"] = linked
            out.append(primary)
    return out


# ---------------------------------------------------------------------------
# convert
# ---------------------------------------------------------------------------


def slots_for(section: dict, is_primary: bool, key: str) -> list[dict]:
    t = class_type(section["title"], is_primary)
    return [{
        "key": key,
        "type": t,
        "group": section["section"],
        "day": mt["day"],
        "time": mt["time"],
        "venue": mt["venue"] or "TBA",
        "remarks": section["instructor"],
        "duration": mt["duration"],
    } for mt in section["meetings"]]


def merge_same_time(slots: list[dict]) -> list[dict]:
    """A lecture and a linked section that meet at the same day and time are one
    class (usually a cross-listed course taught together). Keep one block: the
    first (the lecture's) type, room and instructor, both section numbers, and
    the other room if it differs."""
    out: list[dict] = []
    by_when: dict[tuple, dict] = {}
    for slot in slots:
        when = (slot["day"], slot["time"])
        first = by_when.get(when)
        if first is None:
            by_when[when] = slot
            out.append(slot)
            continue
        if slot["group"] not in first["group"].split("/"):
            first["group"] = f'{first["group"]}/{slot["group"]}'
        if slot["venue"] not in (first["venue"], "TBA") and slot["venue"] not in first["venue"].split(" / "):
            first["venue"] = f'{first["venue"]} / {slot["venue"]}'
    return out


def convert(sections: list[dict]) -> tuple[dict, dict]:
    live = [s for s in sections if s["status"] != "CANCELLED"]
    linked_crns = {l["crn"] for s in live for l in s["linked"]}

    metadata: dict[str, dict] = {}
    indexes: dict[str, dict[str, list]] = {}
    for s in live:
        meta = metadata.setdefault(s["code"], {
            "searchKeys": [],
            "code": s["code"],
            "title": s["title"],
            "au": s["credits"],
        })
        # Attributes from every lecture section; GW tags them per section,
        # usually the same for all of a course's sections.
        attrs = set(meta.get("attributes", [])) | set(s.get("attributes", []))
        # Writing in the Discipline is not an attribute: GW marks it with a W
        # after the course number (AMST 2020W).
        if re.search(r"\dW$", s["code"]):
            attrs.add("WID")
        if attrs:
            meta["attributes"] = sorted(attrs)
        # Prefer the lecture's title and credits over a lab's.
        if float(s["credits"] or 0) > float(meta["au"] or 0):
            meta["title"], meta["au"] = s["title"], s["credits"]

        # A section that only exists as someone's lab/discussion is not an
        # option on its own.
        if s["crn"] in linked_crns and float(s["credits"] or 0) == 0:
            continue
        by_type: dict[str, list[dict]] = {}
        for l in s["linked"]:
            if l["status"] != "CANCELLED":
                by_type.setdefault(class_type(l["title"], False), []).append(l)
        combos = list(itertools.islice(itertools.product(*by_type.values()), MAX_OPTIONS_PER_LECTURE)) or [()]
        course = indexes.setdefault(s["code"], {})
        for combo in combos:
            key = "-".join([s["crn"], *(c["crn"] for c in combo)])
            slots = slots_for(s, True, key)
            for c in combo:
                slots += slots_for(c, False, key)
            course[key] = merge_same_time(slots)
    return dict(sorted(metadata.items())), dict(sorted(indexes.items()))


# ---------------------------------------------------------------------------
# main
# ---------------------------------------------------------------------------


def write_json(path: Path, data) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--terms", nargs="*", help="termIds, e.g. 202603 202701 (default: all listed)")
    ap.add_argument("--campuses", nargs="*", type=int, default=list(CAMPUSES), help="campIds (default: all)")
    ap.add_argument("--subjects", nargs="*", help="limit to these subject codes, e.g. CSCI MATH")
    ap.add_argument("--refetch", action="store_true", help="ignore the page cache")
    a = ap.parse_args()

    all_terms = fetch_terms(a.refetch)
    terms = [t for t in all_terms if not a.terms or t[0] in a.terms]
    done = []
    for term, name in terms:
        sections: dict[str, dict] = {}
        for camp in a.campuses:
            subjects = fetch_subjects(camp, term, a.refetch)
            if a.subjects:
                subjects = [s for s in subjects if s in a.subjects]
            print(f"{name} / {CAMPUSES.get(camp, camp)}: {len(subjects)} subjects", flush=True)
            for subj in subjects:
                for html in fetch_subject_pages(camp, term, subj, a.refetch):
                    for s in parse_page(html):
                        sections.setdefault(s["crn"], s)
        metadata, indexes = convert(list(sections.values()))
        code, stem = term_code(term)
        write_json(OUT / "metadata" / f"{stem}.json", metadata)
        write_json(OUT / "indexes" / f"{stem}.json", indexes)
        # Exams come from gw_exams.py; only start an empty file, never wipe one.
        if not (OUT / "exams" / f"{stem}.json").exists():
            write_json(OUT / "exams" / f"{stem}.json", {})
        n_opts = sum(len(v) for v in indexes.values())
        print(f"  -> {stem}: {len(metadata)} courses, {n_opts} options", flush=True)
        done.append((term, name))

    # Descriptions and prerequisites from the Bulletin (gw_prereqs.py), which
    # the Schedule of Classes does not carry.
    if gw_prereqs.OUT.exists():
        gw_prereqs.merge_into_metadata(json.loads(gw_prereqs.OUT.read_text(encoding="utf-8")))

    # Attribute codes and their schedule descriptions, for labels.
    if ATTRIBUTES:
        known = json.loads((OUT / "attributes.json").read_text(encoding="utf-8")) \
            if (OUT / "attributes.json").exists() else {}
        known.update(ATTRIBUTES)
        (OUT / "attributes.json").write_text(
            json.dumps(dict(sorted(known.items())), ensure_ascii=False, indent=1) + "\n", encoding="utf-8")

    # semesters.json lists every term that has data on disk, newest first.
    have = {p.stem for p in (OUT / "indexes").glob("*.json")}
    sems = []
    for term, name in all_terms:
        code, stem = term_code(term)
        if stem in have:
            sems.append({"code": code, "name": name})
    write_json(OUT / "semesters.json", sems)
    # The site imports calendar.json; GW's academic calendar isn't scraped
    # yet, and an empty object means "no calendar published".
    if not (OUT / "calendar.json").exists():
        write_json(OUT / "calendar.json", {})
    print(f"semesters.json: {[s['name'] for s in sems]}")


if __name__ == "__main__":
    main()
