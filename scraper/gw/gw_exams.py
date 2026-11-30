"""
gw_exams.py
===========

Scrapes GW's Final Exam Schedule (https://my.gwu.edu/mod/exam_schedules/,
allowed by robots.txt) and writes src/data/api/exams/{Y}_{S}.json.

The page embeds the whole schedule as a JSON array (`var scheduleData = [...]`)
with one record per lecture section: CRN, subject, course number, section,
exam date and time, building and room. GW schedules exams per section, but the
site stores one exam per course, so each course gets:

    {
      "date": "11 December 2026", "day": 5,
      "start_time": "10.20 am", "end_time": "12.20 pm",
      "key": "CSCI1010", "name": "Course title", "duration": 4,
      "venue": "FNGR 108",                      # or "See instructor"
      "varies": true,                           # only when sections differ
      "sections": { "52950": {...same fields} }  # only when sections differ
    }

The top-level exam is the one most sections share. Where sections differ, the
timetable shows the exam of the section the student picked (by lecture CRN).

Only the term the registrar currently publishes is available; run this once the
schedule is out, after gw_scraper.py has written that term's metadata.

Usage:
    python scraper/gw/gw_exams.py
"""

from __future__ import annotations

import argparse
import collections
import html
import json
import re
import sys
from datetime import datetime
from pathlib import Path

import requests

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gw_scraper import CACHE, OUT, USER_AGENT, term_code, write_json  # noqa: E402

URL = "https://my.gwu.edu/mod/exam_schedules/"
SEASONS = {"Spring": "01", "Summer": "02", "Fall": "03"}


def fetch(refetch: bool) -> str:
    cached = CACHE / "exam_schedules.html"
    if cached.exists() and not refetch:
        return cached.read_text(encoding="utf-8")
    r = requests.get(URL, headers={"User-Agent": USER_AGENT}, timeout=60)
    r.raise_for_status()
    CACHE.mkdir(parents=True, exist_ok=True)
    cached.write_text(r.text, encoding="utf-8")
    return r.text


def page_term(page: str) -> str:
    """"Fall 2026 Undergraduate Final Exam Schedule" -> termId "202603"."""
    m = re.search(r"\b(Spring|Summer|Fall)\s+(\d{4})\b[^<]{0,40}Final Exam Schedule", page)
    if not m:
        raise ValueError("Could not find the term on the exam schedule page")
    return m.group(2) + SEASONS[m.group(1)]


def schedule_records(page: str) -> list[dict]:
    m = re.search(r"var\s+scheduleData\s*=\s*", page)
    if not m:
        raise ValueError("scheduleData not found; the page layout may have changed")
    records, _ = json.JSONDecoder().raw_decode(page[m.end():])
    return records


_TIME = r"(\d{1,2})(?::(\d{2}))?\s*([ap]\.?m\.?)?"


def _minutes(h: str, m: str | None, mer: str | None) -> tuple[int, str | None]:
    hh, mm = int(h), int(m or 0)
    mer = mer[0].lower() if mer else None
    if mer == "p" and hh != 12:
        hh += 12
    if mer == "a" and hh == 12:
        hh = 0
    return hh * 60 + mm, mer


def parse_exam(text: str) -> tuple[datetime, int, int] | None:
    """"Friday, December 11, 2026 10:20am-12:20pm" -> (date, start, end) in
    minutes since midnight. Tolerates "12:40-2:40pm", "11,2026" and
    "10:20 AM - 12:20 PM". None if it isn't a dated, timed exam."""
    t = html.unescape(text or "").replace("–", "-")
    m = re.search(r"([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})\s+" + _TIME + r"\s*-\s*" + _TIME, t, re.I)
    if not m:
        return None
    try:
        date = datetime.strptime(f"{m.group(1)} {m.group(2)} {m.group(3)}", "%B %d %Y")
    except ValueError:
        return None
    end, end_mer = _minutes(m.group(7), m.group(8), m.group(9))
    if m.group(6):
        start, _ = _minutes(m.group(4), m.group(5), m.group(6))
    else:
        # "12:40-2:40pm": the start takes the end's am/pm, unless that would
        # put it after the end ("11:00-1:00pm" starts at 11am).
        start, _ = _minutes(m.group(4), m.group(5), end_mer)
        if start > end:
            start -= 12 * 60
    if end <= start:
        return None
    return date, start, end


def fmt_time(minutes: int) -> str:
    """630 -> "10.30 am", the site's exam time format."""
    h, m = divmod(minutes, 60)
    mer = "am" if h < 12 else "pm"
    h12 = h % 12 or 12
    return f"{h12}.{m:02d} {mer}"


def venue(rec: dict) -> str:
    bldg, room = (rec.get("BLDG") or "").strip(), (rec.get("ROOM") or "").strip()
    if bldg.upper() == "SEE" or room.upper() == "INSTR":
        return "See instructor"
    return " ".join(p for p in (bldg, room) if p) or "TBA"


def convert(records: list[dict], titles: dict[str, str]) -> tuple[dict, list[str]]:
    by_course: dict[str, dict[str, dict]] = collections.defaultdict(dict)
    skipped = []
    for rec in records:
        subj, crse = (rec.get("SUBJ") or "").strip(), (rec.get("CRSE") or "").strip()
        crn = str(rec.get("CRN") or "").strip()
        parsed = parse_exam(rec.get("EXAM", ""))
        if not subj or not crse or not crn or not parsed:
            skipped.append(f"{subj} {crse}.{rec.get('SEC')}: {html.unescape(rec.get('EXAM') or '')!r}")
            continue
        code = subj + crse
        date, start, end = parsed
        by_course[code][crn] = {
            "date": date.strftime("%d %B %Y").lstrip("0"),
            "day": date.weekday() + 1,
            "start_time": fmt_time(start),
            "end_time": fmt_time(end),
            "key": code,
            "name": titles.get(code, f"{subj} {crse}"),
            "duration": (end - start + 29) // 30,
            "venue": venue(rec),
        }

    result = {}
    for code, sections in by_course.items():
        when = lambda e: (e["date"], e["start_time"], e["end_time"])  # noqa: E731
        counts = collections.Counter(when(e) for e in sections.values())
        top = max(counts.values())
        # Most common exam; ties go to the earliest CRN's.
        main = next(e for _, e in sorted(sections.items()) if counts[when(e)] == top)
        exam = dict(main)
        if len(counts) > 1:
            exam["varies"] = True
            exam["sections"] = dict(sorted(sections.items()))
        elif len({e["venue"] for e in sections.values()}) > 1:
            exam["venue"] = "Varies by section"
        result[code] = exam
    return dict(sorted(result.items())), skipped


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--refetch", action="store_true", help="ignore the cached page")
    a = ap.parse_args()

    page = fetch(a.refetch)
    term = page_term(page)
    _, stem = term_code(term)
    meta_path = OUT / "metadata" / f"{stem}.json"
    if not meta_path.exists():
        sys.exit(f"No course data for {stem}; run gw_scraper.py --terms {term} first")
    titles = {k: v["title"] for k, v in json.loads(meta_path.read_text()).items()}

    exams, skipped = convert(schedule_records(page), titles)
    write_json(OUT / "exams" / f"{stem}.json", exams)
    varies = sum(1 for e in exams.values() if e.get("varies"))
    print(f"{stem}: {len(exams)} courses with exams ({varies} vary by section)")
    if skipped:
        print(f"skipped {len(skipped)} records without a dated, timed exam:")
        for s in skipped[:15]:
            print("  ", s)


if __name__ == "__main__":
    main()
