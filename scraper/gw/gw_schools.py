"""
Which GW school or college each subject code belongs to.

SUBJECT_SCHOOLS below is the mapping, by subject name, as GW is organised
(the Corcoran and the School of Media and Public Affairs sit in Columbian
College; the Trachtenberg School's PPPA too). The Bulletin PDF is used to
check it and to fill in subjects added later: every page carries its school's
name as a running header, so the script counts which schools' pages each
subject's courses appear on. That count is only a fallback, because a
school's requirement lists name other schools' courses (Engineering lists
PHYS, Columbian College lists ANAT); subjects it fills in are printed for a
look.

    python scraper/gw/gw_schools.py      # the PDF in scraper/gw/bulletin/ is optional

Writes src/data/api/schools.json: {"CSCI": "SEAS", "IAFF": "ESIA", ...}.
School names: src/lib/module-constants.ts (MODULE_FACULTY).
"""

from __future__ import annotations

import glob
import json
import re
import subprocess
from collections import Counter, defaultdict
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
SAVED = HERE / "bulletin"
OUT = ROOT / "src" / "data" / "api" / "schools.json"

SUBJECT_SCHOOLS = {
    school: subjects.split()
    for school, subjects in {
        "CCAS": "ACA AFST AMST ANTH ARAB ARTH ASTR BISC CAH CCAS CDAD CDES CFN CGD CHEM CHIN "
                "CIAR CIXD CLAS CMST CMUS COMM CORX CPJ CSA CTAD DATS EALL EAP ECON ENGL ENVR "
                "FILM FORP FORS FREN GEOG GEOL GER GREK HEBR HIST HOMP HSSJ ITAL JAPN JSTD KOR "
                "LATN MATH NRSC ORSC PERS PHIL PHYS PORT PPPA PSC PSTD PSYC PSYD QSS REL RGSS "
                "SLAV SLHS SMPA SOC SPAN STAT UW UYGR WGSS",
        "ESIA": "IAFF",
        "GWSB": "ACCY BADM DNSC FINA IBUS ISTM MBAD MGT MKTG SMPP TSTD",
        "SEAS": "APSC BME CE CSCI ECE EMSE MAE SEAS",
        "GWSPH": "BIOS EPID EXNS HSML LSPA PUBH",
        "SMHS": "ANAT BIOC BMSC CANC CERT CML COHM CRA CTS CULI EHS EMED GENO HCQ HCS HFR "
                "HLWL HSCI INTM MED MICR MLS OT PA PATH PED PHAR PT RAFF THS",
        "SON": "NURS",
        "GSEHD": "CNSL CPED EDUC HDEV HOL SEHD SPED",
        "CPS": "CPS LGAF PMGT PSCS PSHS PSLX PSPB PSPR PSUS",
        "ISP": "EXCH GFI GTCH HONR IDIS NSC SUST TSAP UNIV WLP",
    }.items()
}

# Running header -> school code, for the Bulletin fallback.
HEADERS = {
    "Columbian College of Arts and Sciences": "CCAS",
    "College of Professional Studies": "CPS",
    "Elliott School of International Affairs": "ESIA",
    "Graduate School of Education and Human Development": "GSEHD",
    "GW School of Business": "GWSB",
    "Milken Institute School of Public Health": "GWSPH",
    "School of Engineering and Applied Science": "SEAS",
    "School of Medicine and Health Sciences": "SMHS",
    "GW School of Nursing": "SON",
    "Interdisciplinary and Special Programs": "ISP",
}
HEADING = re.compile(r"^([A-Z]{2,4}) \d{4}[A-Z]?\. ", re.M)


def bulletin_tally() -> dict[str, str]:
    """Subject -> the school whose Bulletin pages list most of its courses."""
    pdfs = sorted(SAVED.glob("*.pdf"))
    if not pdfs:
        return {}
    text = subprocess.run(["pdftotext", "-enc", "UTF-8", str(pdfs[-1]), "-"],
                          check=True, capture_output=True, text=True).stdout
    tally: dict[str, Counter] = defaultdict(Counter)
    school = None
    for page in text.split("\f"):
        lines = [l.strip() for l in page.splitlines() if l.strip()]
        edges = lines[:2] + lines[-2:]
        if "Courses A-Z Index" in edges:
            school = None  # alphabetical; belongs to no school
        else:
            school = next((HEADERS[l] for l in edges if l in HEADERS), school)
        if school:
            for subject in HEADING.findall("\n".join(lines)):
                tally[subject][school] += 1
    return {s: c.most_common(1)[0][0] for s, c in tally.items()}


def main() -> None:
    schools = {s: school for school, subjects in SUBJECT_SCHOOLS.items() for s in subjects}
    offered = {re.match(r"[A-Z]+", code).group()
               for f in glob.glob(str(ROOT / "src/data/api/metadata/*.json"))
               for code in json.load(open(f, encoding="utf-8"))}
    guessed = bulletin_tally()
    for subject in sorted(offered - set(schools)):
        if subject in guessed:
            schools[subject] = guessed[subject]
            print(f"  {subject}: not in SUBJECT_SCHOOLS; the Bulletin suggests {guessed[subject]}")
        else:
            print(f"  {subject}: not in SUBJECT_SCHOOLS and not placed by the Bulletin")
    OUT.write_text(json.dumps(dict(sorted(schools.items())), indent=1) + "\n", encoding="utf-8")
    print(f"{OUT.relative_to(ROOT)}: {len(schools)} subjects; "
          + ", ".join(f"{k} {v}" for k, v in Counter(schools.values()).most_common()))


if __name__ == "__main__":
    main()
