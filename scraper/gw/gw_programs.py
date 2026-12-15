"""
Undergraduate majors, minors and concentrations from the GW Bulletin PDF, with
their requirements, for the DegreeMAP page's "Add a program".

The Bulletin is set in two columns, so each column is read on its own
(pdftotext -layout with a crop) and the two are joined page by page. A
program starts at its all-caps heading ("MINOR IN ECONOMICS", "BACHELOR OF
ARTS WITH A MAJOR IN HISTORY", "... , SECURITY POLICY CONCENTRATION") and its
requirements are the table after "REQUIREMENTS":

    Required core courses              -> a section name
    ECON 1011   Principles of ...      -> 1 class: ECON 1011
       or ECON 2103  ...               -> ... or ECON 2103
    Two courses (6 credits) in ECON    -> 2 classes from the courses listed
    electives numbered between 2000       after it, or ECON 2000-4999
    and 4999 ...

The reading is approximate (footnotes, restrictions and "or" between whole
options are not modelled), and the page says so.

    python scraper/gw/gw_programs.py

Writes src/data/api/programs.json (loaded by the page on demand):
    [{"name", "kind": "major"|"minor"|"concentration", "school",
      "sections": [{"title", "courses": [[subject, number]], "count"?, "unit"?}]}]
A section's count is left out where the Bulletin's wording is not clear
enough to read one ("choose from" lists without a number).
"""

from __future__ import annotations

import json
import re
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from gw_schools import HEADERS  # noqa: E402

ROOT = HERE.parents[1]
PDF = HERE / "bulletin" / "bulletin-2026-2027.pdf"
OUT = ROOT / "src" / "data" / "api" / "programs.json"

CAPS = re.compile(r"^[A-Z][A-Z0-9 ,&'’()./:\-–]+$")
PROGRAM = re.compile(r"^(BACHELOR OF .+|MINOR IN .+|.+ CONCENTRATION|.+ CONCENTRATION OR SPECIALIZATION|.+, .+ OPTION)$")
CODE = re.compile(r"^(or |& |and )?([A-Z]{2,4}) (\d{4}[A-Z]?)\b")
NUMBERS = {"one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6, "seven": 7,
           "eight": 8, "nine": 9, "ten": 10, "twelve": 12, "fifteen": 15, "eighteen": 18}
RANGE = [
    re.compile(r"\(([A-Z]{2,4})\)[^.]*?between (\d{4}) and (\d{4})"),
    re.compile(r"\b([A-Z]{2,4}) courses?[^.]*?between (\d{4}) and (\d{4})"),
    re.compile(r"\b([A-Z]{2,4})\)? courses? (?:numbered |at the )?(\d)000[- ]level or above"),
    re.compile(r"\(([A-Z]{2,4})\)[^.]*?at the (\d)000[- ]level or above"),
]
STOP = re.compile(r"^(Plan of study|Suggested program of study|Sample plan|Four-year plan|Special honors|Combined programs?|Concentrations|Specializations|Minors?$|Dual degree|Recommended course sequence)\b", re.I)


def columns() -> list[str]:
    """Each page's text, left column then right."""
    def crop(x: int) -> list[str]:
        return subprocess.run(
            ["pdftotext", "-layout", "-x", str(x), "-y", "0", "-W", "306", "-H", "792",
             str(PDF), "-"], check=True, capture_output=True, text=True).stdout.split("\f")
    return [f"{l}\n{r}" for l, r in zip(crop(0), crop(306))]


def headings(lines: list[str]):
    """(line index, heading, is an undergraduate program) for every program
    heading, wrapped lines joined. Graduate headings only end the program
    before them."""
    i = 0
    while i < len(lines):
        s = lines[i].strip()
        if not (len(s) > 3 and CAPS.match(s)):
            i += 1
            continue
        j, parts = i, []
        while (j < len(lines) and lines[j].strip() and CAPS.match(lines[j].strip())
               and lines[j].strip() not in ("REQUIREMENTS", "OVERVIEW")):
            parts.append(lines[j].strip())
            j += 1
        if not parts:
            i += 1
            continue
        h = re.sub(r"\s+(OVERVIEW|GENERAL EDUCATION)$", "", " ".join(parts))
        # "UNDERGRADUATE PROGRAMS" sits right above some first headings.
        h = re.sub(r"^(UNDERGRADUATE |GRADUATE )?PROGRAMS ", "", h)
        h = h.split(" MINOR IN ")[-1] if h.count("MINOR IN ") > 1 else h
        if h.count("MINOR IN ") == 0 and " MINOR IN " in h:
            pass
        keep = (PROGRAM.match(h) and not h.startswith(("DUAL", "MASTER", "AND ", "SECONDARY"))
                and "MASTER OF" not in h and "REQUIREMENTS" not in h and "REGULATIONS" not in h
                and h not in ("CONCENTRATION", "CONCENTRATIONS"))
        boundary = re.match(r"^(DUAL |MASTER |DOCTOR |GRADUATE CERTIFICATE|CERTIFICATE|"
                            r"POST-BACCALAUREATE|JURIS|BACHELOR|MINOR)", h)
        if keep or boundary:
            yield i, h, bool(keep)
        i = j


def title(s: str) -> str:
    small = {"and", "of", "in", "the", "for", "with", "or", "a", "an", "on", "to"}
    words = s.lower().split()
    return " ".join(w if (k and w in small) else w[:1].upper() + w[1:] for k, w in enumerate(words)) \
        .replace("(stem)", "(STEM)").replace("Us ", "US ").replace("Lgbt", "LGBT")


def describe(h: str) -> tuple[str, str]:
    """Display name and kind for a heading."""
    h = h.replace(" OR SPECIALIZATION", "")
    if h.startswith("MINOR IN "):
        return f"{title(h[9:])} minor", "minor"
    m = re.search(r"MAJOR IN (.+)", h)
    major = m.group(1) if m else re.sub(r"^BACHELOR OF [A-Z ]+? (IN|WITH) (A )?", "", h)
    if "," in major and ("CONCENTRATION" in major or major.endswith("OPTION")):
        parent, conc = major.split(",", 1)
        conc = re.sub(r"\s+(CONCENTRATION|OPTION)$", "", conc.strip())
        return f"{title(parent)}: {title(conc)} concentration", "concentration"
    if h.endswith("CONCENTRATION") and not m:
        degree = "Business Administration" if "BUSINESS" in h else ""
        conc = re.sub(r"^BACHELOR OF [A-Z ]+? WITH (A|AN) ", "", h)
        conc = re.sub(r"\s+CONCENTRATION$", "", conc)
        return f"{degree + ': ' if degree else ''}{title(conc)} concentration", "concentration"
    degree = re.match(r"BACHELOR OF ([A-Z ]+?)(?: OR BACHELOR OF [A-Z ]+?)? (?:IN|WITH)", h)
    short = {"ARTS": "BA", "SCIENCE": "BS", "FINE ARTS": "BFA", "MUSIC": "BM",
             "BUSINESS ADMINISTRATION": "BBA"}
    d = short.get(degree.group(1), "") if degree else ""
    if " OR BACHELOR OF " in h:
        d = "BA/BS"
    return f"{title(major)} major{f' ({d})' if d else ''}", "major"


ROW = re.compile(r"^(or |& |and )?([A-Z]{2,4}) (\d{4}[A-Z]?)(?:\s{2,}|:|\s*\(|$)")
COUNT = re.compile(
    r"\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|eighteen)"
    r"\s+(?:additional\s+|upper-level\s+|elective\s+|more\s+)*"
    r"(?:(courses?|credits?)\b(?:\s*\(\d+ credits?\))?[^.:]{0,130}?\b(?:selected|taken|chosen|from|in)\b"
    r"|(of the following))",
    re.I)
LISTY = re.compile(r"elective|select|choose|option|list|following|supporting|one of", re.I)


def count_of(text: str) -> tuple[int, str] | None:
    m = COUNT.search(text)
    if not m:
        return None
    n = m.group(1).lower()
    count = int(n) if n.isdigit() else NUMBERS.get(n, 1)
    unit = "credit" if (m.group(2) or "").lower().startswith("credit") else "class"
    if unit == "credit" and count < 3:
        return None
    return count, unit


def group_title(text: str) -> str:
    """A "choose N" paragraph as a requirement name: "Three additional
    upper-level courses (9 credits) in Chinese language and culture, selected
    from the following list:" -> "Three additional upper-level courses in
    Chinese language and culture"."""
    t = re.sub(r"\s*\(\d+ credits?\)", "", text)
    t = re.split(r",?\s+(?:selected|chosen|taken)\b|,?\s+from the following|:|\.\s", t)[0]
    t = t.strip(" ,;")
    return (t[:1].upper() + t[1:])[:90]


def group_name(text: str, section: str) -> str:
    """A "choose N" group's name: its own wording where that says what it is,
    else the heading it sits under."""
    t = group_title(text)
    words = t.lower().split()
    counted = bool(words) and (words[0] in NUMBERS or words[0].isdigit())
    if not counted:
        return section or t
    if len(words) <= 3 and section:  # "One course", "Three additional courses"
        return f"{section}: {t[:1].lower()}{t[1:]}"
    return t


def ranges(text: str) -> list[list[str]]:
    out = []
    for rx in RANGE:
        for m in rx.finditer(text):
            rng = ([m.group(1), f"{m.group(2)}:{m.group(3)}"] if len(m.groups()) == 3
                   else [m.group(1), f"{m.group(2)}000:4999"])
            if rng not in out:
                out.append(rng)
    return out


def requirements(body: list[str]) -> list[dict]:
    """A program's requirement table, read paragraph by paragraph."""
    reqs: list[dict] = []
    section = ""
    group: dict | None = None
    para: list[str] = []
    started = False

    def close():
        nonlocal group
        if group and group["courses"]:
            reqs.append(group)
        group = None

    def flush():
        nonlocal group, section, para
        text = " ".join(para)
        lines, para = para, []
        if not text:
            return
        found = count_of(text)
        rng = ranges(text)
        if found or rng:
            close()
            count, unit = found or (1, "class")
            # Several "choose N" lists can sit under one heading; sharing its
            # name would merge them, so later ones are named from their wording.
            # The heading's name, unless something under it already has it.
            used = any(x["title"] == section for x in reqs)
            name = section if section and not used else group_name(text, section)
            group = {"title": name, "count": count, "unit": unit,
                     "courses": list(rng)}
        elif len(lines) == 1 and len(text) < 70 and not text.endswith((".", ",", ";", ")")) \
                and text[0].isupper() and "(" not in text \
                and not re.search(r"\b(semester|year)$", text, re.I):
            close()
            section = text.rstrip(":")
            if LISTY.search(section):
                group = {"title": section, "count": 1, "unit": "class", "courses": []}

    for raw in body:
        s = raw.strip()
        if not started:
            started = s == "REQUIREMENTS" or s.startswith("Requirements for") or \
                bool(re.match(r"^Code\s{2,}Title", s))
            continue
        if not s:
            flush()
            continue
        if (s in HEADERS or re.fullmatch(r"\d{1,4}", s) or re.match(r"^Code\s{2,}Title", s)
                or s.startswith("The George Washington University Bulletin")):
            continue
        if STOP.match(s):
            break
        if CAPS.match(s) and len(s.split()) >= 2 and not ROW.match(s):
            flush()
            close()
            section = title(s)  # an all-caps subheading, e.g. MAJOR REQUIREMENTS
            continue
        c = ROW.match(s)
        if c and (c.group(1) or len(raw) - len(raw.lstrip()) < 8):
            flush()
            pat = [c.group(2), c.group(3)]
            if c.group(1) in ("& ", "and "):
                continue  # a paired lab: part of the same requirement
            if group is not None:
                if pat not in group["courses"]:
                    group["courses"].append(pat)
            elif c.group(1) == "or " and reqs:
                if pat not in reqs[-1]["courses"]:
                    reqs[-1]["courses"].append(pat)
            else:
                reqs.append({"title": section or f"{pat[0]} {pat[1]}", "count": 1,
                             "unit": "class", "courses": [pat]})
            continue
        if len(raw) - len(raw.lstrip()) >= 10 and not para:
            continue  # a course title wrapping onto the next line
        para.append(s)
    flush()
    close()
    return reqs


def sections(reqs: list[dict]) -> list[dict]:
    """Consecutive requirements under one heading as one section. A count is
    kept only where it is clear: a "choose N" instruction, or a short list of
    individually required courses. Graduate (5000+) courses are dropped."""
    out: list[dict] = []
    for r in reqs:
        courses = [c for c in r["courses"] if not c[1][:1].isdigit() or int(c[1][:1]) < 5]
        if not courses:
            continue
        name = r["title"] if not re.fullmatch(r"[A-Z]{2,4} \d{4}[A-Z]?", r["title"]) \
            else "Required courses"
        last = out[-1] if out else None
        if last and last["title"] == name:
            for c in courses:
                if c not in last["courses"]:
                    last["courses"].append(c)
            last["_reqs"].append(courses)
            last["_singles"] += r["count"] == 1 and len(r["courses"]) <= 3
            last["_groups"] += r["count"] if len(r["courses"]) > 3 or r["count"] > 1 else 0
        else:
            single = r["count"] == 1 and len(courses) <= 3
            out.append({"title": name, "courses": list(courses), "unit": r["unit"], "_reqs": [courses],
                        "_singles": int(single), "_groups": 0 if single else r["count"]})
    final: list[dict] = []
    for sec in out:
        singles, groups, reqs = sec.pop("_singles"), sec.pop("_groups"), sec.pop("_reqs")
        if singles and not groups and singles <= 8:
            # A list of required classes. One with alternatives ("CHIN 4107 or
            # CHIN 4108") is a requirement of its own, so taking both does not
            # count as two of the list.
            alts = [c for c in reqs if len(c) > 1]
            plain = [c[0] for c in reqs if len(c) == 1]
            if plain:
                final.append({**sec, "courses": plain, "count": len(plain), "unit": "class"})
            for c in alts:
                final.append({"title": " or ".join(f"{a} {b}" for a, b in c),
                              "courses": c, "count": 1, "unit": "class"})
            continue
        if groups and not singles:
            sec["count"] = groups
        else:
            sec.pop("unit")
        final.append(sec)
    return final


TOTAL = re.compile(
    r"(?:requirements? must be fulfilled|requires?|consists? of|comprises?|minimum of|total of)"
    r"[^.]{0,40}?\b(\d{2,3})\s+credits", re.I)


def total_credits(body: list[str]) -> int | None:
    """The program's total credits, where its text states them early on."""
    text = re.sub(r"\s+", " ", " ".join(body[:80]))
    m = TOTAL.search(text)
    n = int(m.group(1)) if m else 0
    # 120 and up is the whole degree, not the program.
    return n if 9 <= n <= 90 else None


def main() -> None:
    if not PDF.exists():
        sys.exit(f"Put the Bulletin PDF at {PDF.relative_to(ROOT)} first.")
    pages = columns()
    lines, school_of_line = [], []
    school = ""
    for page in pages:
        page_lines = page.split("\n")
        found = next((HEADERS[l.strip()] for l in page_lines if l.strip() in HEADERS), None)
        school = found or school
        lines += page_lines
        school_of_line += [school] * len(page_lines)

    heads = list(headings(lines))
    programs: dict[str, dict] = {}
    for n, (i, h, keep) in enumerate(heads):
        if not keep:
            continue
        end = heads[n + 1][0] if n + 1 < len(heads) else len(lines)
        secs = sections(requirements(lines[i + 1:end]))
        if not secs:
            continue  # nothing readable, or a graduate program
        name, kind = describe(h)
        credits = total_credits(lines[i + 1:end])
        size = sum(len(x["courses"]) for x in secs)
        if name in programs and programs[name]["_size"] >= size:
            continue
        programs[name] = {"name": name, "kind": kind, "school": school_of_line[i],
                          **({"credits": credits} if credits else {}),
                          "sections": secs, "_size": size}

    out = sorted(programs.values(), key=lambda p: (p["name"].lower()))
    for p in out:
        del p["_size"]
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(out, separators=(",", ":")) + "\n", encoding="utf-8")
    kinds = {k: sum(p["kind"] == k for p in out) for k in ("major", "minor", "concentration")}
    print(f"{OUT.relative_to(ROOT)}: {len(out)} programs ({kinds}), "
          f"{OUT.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
