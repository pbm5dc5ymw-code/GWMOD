"""
Rate My Professors scores for GW instructors.

Fetches every professor Rate My Professors lists at George Washington
University (school 353) from the GraphQL endpoint its own website uses, a
page of 1,000 at a time, then matches them to the instructors in GW's
Schedule of Classes. GW lists instructors as "Last, F", so a professor is
kept only when exactly one rated professor at GW has that last name and
first initial; ambiguous names are left out rather than risk showing the
wrong person's score.

    python scraper/gw/gw_rmp.py              # fetch (cached for the day) and write
    python scraper/gw/gw_rmp.py --refetch    # ignore the cache

Writes src/data/rmp/ratings.json:
    {"fetched": "YYYY-MM-DD", "school": 353,
     "instructors": {"Warford, N": {"id", "name", "dept", "r", "d", "n", "w"}}}
where r is the average rating (out of 5), d the average difficulty (out of
5), n the number of ratings and w the percentage who would take the
professor again (null when Rate My Professors has none).

Rate My Professors has no public API and its terms of use restrict copying
its content; this was added at the site owner's request.
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import re
import sys
import time
import unicodedata
from pathlib import Path

import requests

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
CACHE = HERE / "cache" / "rmp_teachers.json"
OUT = ROOT / "src" / "data" / "rmp" / "ratings.json"
INDEXES = ROOT / "src" / "data" / "api" / "indexes"

ENDPOINT = "https://www.ratemyprofessors.com/graphql"
# The site's own requests carry this fixed, public header.
HEADERS = {"Authorization": "Basic dGVzdDp0ZXN0", "Content-Type": "application/json",
           "User-Agent": "GWCourses course planner (unofficial student project)"}
SCHOOL_ID = "U2Nob29sLTM1Mw=="  # George Washington University, Washington DC (legacy id 353)
SCHOOL_LEGACY_ID = 353
QUERY = """query T($q: TeacherSearchQuery!, $first: Int, $after: String) {
  newSearch { teachers(query: $q, first: $first, after: $after) {
    pageInfo { hasNextPage endCursor }
    edges { node { legacyId firstName lastName department
                   avgRating avgDifficulty numRatings wouldTakeAgainPercent } } } } }"""


def fetch_teachers(refetch: bool) -> list[dict]:
    today = dt.date.today().isoformat()
    if CACHE.exists() and not refetch:
        cached = json.loads(CACHE.read_text(encoding="utf-8"))
        if cached.get("fetched") == today:
            return cached["teachers"]
    teachers, after = [], None
    while True:
        body = {"query": QUERY, "variables": {"q": {"text": "", "schoolID": SCHOOL_ID},
                                              "first": 1000, "after": after}}
        r = requests.post(ENDPOINT, json=body, headers=HEADERS, timeout=60)
        r.raise_for_status()
        page = r.json()["data"]["newSearch"]["teachers"]
        teachers += [e["node"] for e in page["edges"]]
        print(f"  {len(teachers)} professors", flush=True)
        if not page["pageInfo"]["hasNextPage"]:
            break
        after = page["pageInfo"]["endCursor"]
        time.sleep(1.5)  # be gentle
    CACHE.parent.mkdir(parents=True, exist_ok=True)
    CACHE.write_text(json.dumps({"fetched": today, "teachers": teachers}), encoding="utf-8")
    return teachers


def norm(s: str) -> str:
    """Lower case, no accents, letters only: "O'Brien-Smith" -> "obriensmith"."""
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z]", "", s.lower())


def schedule_instructors() -> set[str]:
    """Every "Last, F" in the schedule; co-taught sections list several, split on ";"."""
    names = set()
    for path in INDEXES.glob("*.json"):
        for options in json.loads(path.read_text(encoding="utf-8")).values():
            for slots in options.values():
                for s in slots:
                    for name in (s.get("remarks") or "").split(";"):
                        name = name.strip()
                        if re.fullmatch(r"[^,]+, ?[A-Za-z]", name):
                            names.add(name)
    return names


def match(names: set[str], teachers: list[dict]) -> dict[str, dict]:
    rated = [t for t in teachers if (t.get("numRatings") or 0) > 0]
    by_last: dict[str, list[dict]] = {}
    for t in rated:
        by_last.setdefault(norm(t["lastName"]), []).append(t)
    out = {}
    for name in sorted(names):
        last, initial = (p.strip() for p in name.split(",", 1))
        cands = [t for t in by_last.get(norm(last), [])
                 if norm(t["firstName"]).startswith(norm(initial)[:1])]
        if len(cands) != 1:
            continue  # unknown, or two professors who would both read "Last, F"
        t = cands[0]
        w = t.get("wouldTakeAgainPercent")
        out[name] = {
            "id": t["legacyId"],
            "name": " ".join(f'{t["firstName"]} {t["lastName"]}'.split()),
            "dept": t.get("department") or "",
            "r": round(t["avgRating"], 1),
            "d": round(t["avgDifficulty"], 1),
            "n": t["numRatings"],
            "w": round(w) if w is not None and w >= 0 else None,
        }
    return out


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--refetch", action="store_true", help="ignore today's cached download")
    a = ap.parse_args()
    teachers = fetch_teachers(a.refetch)
    names = schedule_instructors()
    if not names:
        sys.exit("No instructors found in src/data/api/indexes; run gw_scraper.py first.")
    matched = match(names, teachers)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps({"fetched": dt.date.today().isoformat(), "school": SCHOOL_LEGACY_ID,
                               "instructors": matched}, ensure_ascii=False, indent=1) + "\n",
                   encoding="utf-8")
    print(f"{len(teachers)} professors on Rate My Professors at GW; "
          f"{len(matched)} of {len(names)} schedule instructors matched -> {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
