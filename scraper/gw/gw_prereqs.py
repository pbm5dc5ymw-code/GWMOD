"""
Course descriptions and prerequisites from GW's University Bulletin.

The Bulletin (https://bulletin.gwu.edu/courses/) sits behind a bot check that
only lets browsers in, so this does not download anything. Open a department's
course page in a browser, save it as a web page (HTML), and put the file in
scraper/gw/bulletin/ (one file per department, any name), or put the
Bulletin's whole-catalog PDF there. Then:

    python scraper/gw/gw_prereqs.py            # parse saved pages, update metadata

It writes scraper/gw/bulletin.json ({code: {description, prerequisite}}), so the
saved pages need not be kept, and merges it into src/data/api/metadata/*.json:

- description: the Bulletin's course description, with GW's own wording of the
  prerequisites, corequisites and restrictions after it
- prerequisite: the course codes, as groups. Every group is needed; any one
  course within a group will do: [["CSCI1111"], ["MATH1231", "MATH1221"]] is
  CSCI 1111 and (MATH 1231 or MATH 1221).

The groups are a simplification for the prerequisite graph. Free text such as
"permission of the instructor" or "minimum grade of C" is left out of them but
kept in the description. Lines the parser could not turn into codes are printed.
"""

from __future__ import annotations

import html
import json
import re
import subprocess
import sys
from collections import Counter
from pathlib import Path

from bs4 import BeautifulSoup

HERE = Path(__file__).resolve().parent
SAVED = HERE / "bulletin"
OUT = HERE / "bulletin.json"
METADATA = HERE.parents[1] / "src" / "data" / "api" / "metadata"

CODE = re.compile(r"\b([A-Z]{2,4})\s?(\d{4}[A-Z]?)\b")
BARE = re.compile(r"(?<![A-Z\d])(\d{4}[A-Z]?)\b")
# The labelled notes after a description; only the first is a prerequisite.
NOTE = re.compile(
    r"(Prerequisites?|Corequisites?|Prerequisite or concurrent registration|"
    r"Recommended background|Restricted to|Same as|Credit cannot be earned|"
    r"Laboratory fee|May be repeated|Students who)\s*:?", re.I)


def clean(text: str) -> str:
    text = re.sub(r"\s+", " ", html.unescape(text).replace("\xa0", " ")).strip()
    # get_text(" ") puts a space around every link: "CSCI 1111 ." and "( CSCI".
    return re.sub(r"\(\s+", "(", re.sub(r"\s+([.,;:)])", r"\1", text))


def expand_codes(text: str) -> str:
    """Give bare course numbers the subject before them: "CSCI 1111 or 1011"
    becomes "CSCI 1111 or CSCI 1011"."""
    out, subject, pos = [], None, 0
    tokens = sorted(
        [(m.start(), m.end(), m.group(1), m.group(2)) for m in CODE.finditer(text)]
        + [(m.start(), m.end(), None, m.group(1)) for m in BARE.finditer(text)],
        key=lambda t: t[0])
    covered = -1
    for start, end, subj, num in tokens:
        if start < covered:
            continue
        out.append(text[pos:start])
        if subj:
            subject = subj
            out.append(f"{subj} {num}")
        elif subject:
            out.append(f"{subject} {num}")
        else:
            out.append(num)
        pos = covered = end
    out.append(text[pos:])
    return "".join(out)


def codes_in(text: str) -> list[str]:
    return [f"{s}{n}" for s, n in CODE.findall(text)]


def split_top(text: str, sep: str) -> list[str]:
    """Split on `sep` outside parentheses."""
    parts, depth, cur, i = [], 0, "", 0
    while i < len(text):
        c = text[i]
        depth += c == "("
        depth -= c == ")"
        if depth == 0 and text.startswith(sep, i):
            parts.append(cur)
            cur, i = "", i + len(sep)
            continue
        cur += c
        i += 1
    parts.append(cur)
    return [p.strip(" ,.;") for p in parts if p.strip(" ,.;")]


def _and_groups(part: str) -> list[list[str]]:
    """Groups for one clause with no alternatives across semicolons."""
    groups: list[list[str]] = []
    for p in split_top(part, " and "):
        segs = split_top(p, ",")
        # "A, B, or C" is one either-or list; "A or B, C" and "A, B" list
        # separate needs.
        if len(segs) > 1 and re.match(r"or\b", segs[-1].strip(), re.I):
            segs = [p]
        for seg in segs:
            group: list[str] = []
            for code in codes_in(seg):
                if code not in group:
                    group.append(code)
            if group and group not in groups:
                groups.append(group)
    return groups


def parse_prerequisite(text: str) -> list[list[str]]:
    """Course-code groups from a prerequisite sentence (see the module doc)."""
    text = expand_codes(clean(text))
    text = re.sub(r"\b(one|any) of\b", "", text, flags=re.I)
    # Semicolon clauses are each needed, except one that starts with "or",
    # which is an alternative to the clause before it.
    clauses: list[list[str]] = []
    for part in split_top(text, ";"):
        alt = re.match(r"or\b\s*", part, re.I)
        if alt and clauses:
            clauses[-1].append(part[alt.end():])
        else:
            clauses.append([part])
    groups: list[list[str]] = []
    for alternatives in clauses:
        options = [g for g in (_and_groups(a) for a in alternatives) if g]
        if not options:
            continue
        if len(options) == 1:
            merged = options[0]
        else:
            # (A and B) or (A and C) becomes A and (B or C): groups every
            # alternative shares stay needed; the rest become one either-or.
            common = [g for g in options[0] if all(g in o for o in options[1:])]
            rest: list[str] = []
            for o in options:
                for g in o:
                    if g not in common:
                        rest += [c for c in g if c not in rest]
            merged = common + ([rest] if rest else [])
        for g in merged:
            if g not in groups:
                groups.append(g)
    return groups


def prerequisite_note(notes: str) -> str | None:
    """The prerequisite sentence from a course's notes, if any."""
    # GW writes the note "Prerequisite(s): ..." with a colon; without one the
    # word is prose, often pointing the other way ("is a prerequisite for X").
    m = re.search(r"Prerequisites?\s*:(.*?)(?=" + NOTE.pattern + r"|$)", notes, re.I | re.S)
    if not m or m.group(0).lower().startswith("prerequisite or concurrent"):
        return None
    # The note ends with its sentence; descriptions often run on after it.
    return re.split(r"\s*\.\s+(?=[A-Z])", m.group(1).strip(), maxsplit=1)[0].strip(" .") + "."


def parse_page(page: str) -> dict[str, dict]:
    soup = BeautifulSoup(page, "html.parser")
    out = {}
    for block in soup.select(".courseblock"):
        title = block.select_one(".courseblocktitle")
        if not title:
            continue
        m = CODE.search(clean(title.get_text(" ")))
        if not m:
            continue
        code = f"{m.group(1)}{m.group(2)}"
        desc = " ".join(clean(p.get_text(" ")) for p in block.select(".courseblockdesc"))
        notes = " ".join(clean(p.get_text(" ")) for p in block.select(".courseblockextra"))
        if not desc and not notes:  # older layout: everything after the title
            body = clean(block.get_text(" ")).replace(clean(title.get_text(" ")), "", 1)
            n = NOTE.search(body)
            desc, notes = (body[:n.start()], body[n.start():]) if n else (body, "")
        prereq_text = prerequisite_note(notes) or prerequisite_note(desc)
        out[code] = {
            "description": " ".join(x for x in (desc.strip(), notes.strip()) if x),
            "prerequisite": parse_prerequisite(prereq_text) if prereq_text else [],
            "prerequisiteText": prereq_text,
        }
    return out


# A course heading in the Bulletin's PDF: "CSCI 1112. Algorithms and Data
# Structures. 3 Credits." (credits can be a range: "1-3 Credits").
HEADING = re.compile(
    r"\b([A-Z]{2,4}) (\d{4}[A-Z]?)\. ((?:(?![A-Z]{2,4} \d{4}[A-Z]?\.).){2,200}?)\. "
    r"(\d+(?:\.\d+)?(?: ?(?:-|to|or) ?\d+(?:\.\d+)?)?) Credits?\.")
# The next department's heading, e.g. "Computer Science (CSCI)", which can trail
# the last course before it.
DEPT_HEADING = re.compile(r"\s+[A-Z][A-Za-z,&'’ -]{2,80} \([A-Z]{2,4}\)\s*$")


# Where a course list gives way to other text that can trail its last course.
TRAILER = re.compile(
    r"\s+(?:(?:Distinguished |University |Associate |Assistant |Adjunct |Visiting )*"
    r"(?:Professors?|Lecturers?|Instructors?)(?: of [A-Z][a-z]+)*(?: Emerit[ia])?:|"
    r"Code Title Credits|Courses A-Z Index|Explanation of Course Numbers|"
    r"Faculty\b|Chair:|Director:|COURSES\b|Visit (?:the )?program website|"
    r"The George Washington University Bulletin \d{4}-\d{4}).*$")


def parse_text(text: str) -> dict[str, dict]:
    """Courses from the Bulletin's PDF, as text (pdftotext)."""
    pages = [[line.strip() for line in page.splitlines() if line.strip()]
             for page in text.split("\f")]
    # Running headers and footers repeat at the top and bottom of many pages.
    # Only those edges are checked: a line such as a common prerequisite can
    # repeat dozens of times in the body. "Credits." lands on an edge when a
    # course heading wraps, so it is kept.
    edges = Counter(line for page in pages for line in page[:2] + page[-2:])
    kept = []
    for page in pages:
        for i, line in enumerate(page):
            at_edge = i < 2 or i >= len(page) - 2
            if re.fullmatch(r"\d{1,4}", line):
                continue
            if at_edge and edges[line] >= 25 and not re.search(r"Credits?\.$", line):
                continue
            kept.append(line)
    flat = clean(" ".join(kept))
    out: dict[str, dict] = {}
    heads = list(HEADING.finditer(flat))
    for i, m in enumerate(heads):
        end = heads[i + 1].start() if i + 1 < len(heads) else len(flat)
        body = flat[m.end():end][:2000]
        body = DEPT_HEADING.sub("", TRAILER.sub("", body)).strip()
        code = f"{m.group(1)}{m.group(2)}"
        # A course is often listed twice (a school's pages and Courses A-Z).
        # The copy with more text has picked up whatever followed it.
        if code in out and len(out[code]["description"]) <= len(body):
            continue
        prereq_text = prerequisite_note(body)
        out[code] = {
            "description": body,
            "prerequisite": parse_prerequisite(prereq_text) if prereq_text else [],
            "prerequisiteText": prereq_text,
        }
    return out


def read_saved(path: Path) -> dict[str, dict]:
    if path.suffix.lower() == ".pdf":
        text = subprocess.run(["pdftotext", "-enc", "UTF-8", str(path), "-"],
                              check=True, capture_output=True, text=True).stdout
        return parse_text(text)
    return parse_page(path.read_text(encoding="utf-8", errors="replace"))


def merge_into_metadata(bulletin: dict[str, dict]) -> int:
    changed = 0
    for path in sorted(METADATA.glob("*.json")):
        data = json.loads(path.read_text(encoding="utf-8"))
        for code, meta in data.items():
            info = bulletin.get(code)
            if not info:
                continue
            if info["description"]:
                meta["description"] = info["description"]
            if info["prerequisite"]:
                meta["prerequisite"] = info["prerequisite"]
            else:
                meta.pop("prerequisite", None)
        path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        changed += 1
    return changed


def main() -> None:
    bulletin = json.loads(OUT.read_text(encoding="utf-8")) if OUT.exists() else {}
    # PDFs first, so a department's saved web page (cleaner text) wins.
    pages = sorted((p for p in SAVED.glob("*") if p.suffix.lower() in (".htm", ".html", ".pdf")),
                   key=lambda p: (p.suffix.lower() != ".pdf", p.name)) if SAVED.exists() else []
    for page in pages:
        found = read_saved(page)
        print(f"{page.name}: {len(found)} courses, "
              f"{sum(1 for f in found.values() if f['prerequisite'])} with prerequisites")
        for code, f in found.items():
            if f["prerequisiteText"] and not f["prerequisite"]:
                print(f"  {code}: no course codes in {f['prerequisiteText']!r}")
        bulletin.update({c: {"description": f["description"], "prerequisite": f["prerequisite"]}
                         for c, f in found.items()})
    if not bulletin:
        sys.exit(f"No saved Bulletin pages in {SAVED} and no {OUT.name} yet.")
    OUT.write_text(json.dumps(dict(sorted(bulletin.items())), ensure_ascii=False, indent=1) + "\n",
                   encoding="utf-8")
    print(f"{OUT.name}: {len(bulletin)} courses; updated {merge_into_metadata(bulletin)} metadata files")


if __name__ == "__main__":
    main()
