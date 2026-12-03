"""Run: python -m pytest scraper/gw/test_gw_prereqs.py"""

from gw_prereqs import expand_codes, parse_page, parse_prerequisite, parse_text


def test_single_and_and():
    assert parse_prerequisite("CSCI 1111.") == [["CSCI1111"]]
    assert parse_prerequisite("CSCI 1111 and MATH 1231.") == [["CSCI1111"], ["MATH1231"]]


def test_either_or():
    assert parse_prerequisite("CSCI 1012 or CSCI 1111.") == [["CSCI1012", "CSCI1111"]]
    assert parse_prerequisite("CSCI 1111, CSCI 1011, or CSCI 1012.") == [
        ["CSCI1111", "CSCI1011", "CSCI1012"]]


def test_lists_and_semicolons():
    assert parse_prerequisite("CSCI 1111, CSCI 1112, and CSCI 2113.") == [
        ["CSCI1111"], ["CSCI1112"], ["CSCI2113"]]
    assert parse_prerequisite("CSCI 1311 or MATH 2971; and CSCI 1112.") == [
        ["CSCI1311", "MATH2971"], ["CSCI1112"]]
    assert parse_prerequisite("(CSCI 1012 or CSCI 1111) and (MATH 1220 or MATH 1231).") == [
        ["CSCI1012", "CSCI1111"], ["MATH1220", "MATH1231"]]


def test_gw_bulletin_patterns():
    # An either-or list, then a separate need after a comma.
    assert parse_prerequisite("IAFF 1005 or PSC 1003 or PSC 1012W, IAFF 2101.") == [
        ["IAFF1005", "PSC1003", "PSC1012W"], ["IAFF2101"]]
    assert parse_prerequisite("IAFF 1005, or PSC 1003, or PSC 1012W.") == [
        ["IAFF1005", "PSC1003", "PSC1012W"]]
    # "; or" offers an alternative to the clause before it.
    assert parse_prerequisite("MBAD 6211 and MBAD 6224; or IBUS 6101 and MBAD 6211.") == [
        ["MBAD6211"], ["MBAD6224", "IBUS6101"]]
    assert parse_prerequisite(
        "IAFF 1005 or PSC 1003; ANTH 1002 or ANTH 1002W; or ANTH 1004 or ANTH 1004W.") == [
        ["IAFF1005", "PSC1003"], ["ANTH1002", "ANTH1002W", "ANTH1004", "ANTH1004W"]]


def test_bare_numbers_take_the_subject_before_them():
    assert expand_codes("CSCI 2113 or 2541W") == "CSCI 2113 or CSCI 2541W"
    assert parse_prerequisite("MATH 1231 or 1252.") == [["MATH1231", "MATH1252"]]


def test_free_text_is_left_out():
    assert parse_prerequisite("Minimum grade of C- in CSCI 1112; or permission of the instructor.") == [
        ["CSCI1112"]]
    assert parse_prerequisite("Permission of the instructor.") == []


PAGE = """
<div class="courseblock">
 <p class="courseblocktitle"><strong>CSCI&#160;1112. Algorithms and Data Structures. 3 Credits.</strong></p>
 <p class="courseblockdesc">Basic data structures and algorithms.</p>
 <p class="courseblockextra"><strong>Prerequisites:</strong> <a class="bubblelink code">CSCI&#160;1111</a> or <a>CSCI&#160;1011</a>.</p>
 <p class="courseblockextra">Restricted to students in the School of Engineering.</p>
</div>
<div class="courseblock">
 <p class="courseblocktitle"><strong>CSCI&#160;1010. Computer Science Orientation. 1 Credit.</strong></p>
 <p class="courseblockdesc">An introduction to the major.</p>
</div>
"""


def test_prerequisite_in_the_description_stops_at_its_sentence():
    page = """<div class="courseblock"><p class="courseblocktitle"><strong>IAFF&#160;3201W. Topics. 3 Credits.</strong></p>
    <p class="courseblockdesc">Topics vary. Prerequisites: <a>IAFF&#160;1005</a> or <a>PSC&#160;1003</a>. Includes a significant engagement in writing.</p></div>"""
    found = parse_page(page)["IAFF3201W"]
    assert found["prerequisiteText"] == "IAFF 1005 or PSC 1003."
    assert found["prerequisite"] == [["IAFF1005", "PSC1003"]]


def test_parses_a_bulletin_page():
    found = parse_page(PAGE)
    assert found["CSCI1112"]["prerequisite"] == [["CSCI1111", "CSCI1011"]]
    assert found["CSCI1112"]["description"].startswith("Basic data structures")
    assert "Restricted to students" in found["CSCI1112"]["description"]
    assert found["CSCI1010"]["prerequisite"] == []


def test_parses_the_bulletin_pdf_text():
    header = "The George Washington University Bulletin 2026-2027"
    text = "\n".join([header, "12", "Computer Science (CSCI)", "Prerequisite: ECON 1011.",
        "CSCI 1111. Introduction to Software Development. 3",
        "Credits.", "Programming in Java. Restricted to SEAS students.",
        "\f" + header, "13",
        "CSCI 1112. Algorithms and Data Structures. 3 Credits.",
        "Basic data structures. Prerequisites: CSCI 1111 or",
        "CSCI 1011.", "Economics (ECON)",
        "ECON 2101. Intermediate Micro. 1-3 Credits.", "Prices. Prerequisite: ECON 1011.",
        "Professors: A. Smith, B. Jones"]
        + ["\f" + header + "\nPrerequisite: ECON 1011.\n" + "x" for _ in range(30)])
    found = parse_text(text)
    assert set(found) == {"CSCI1111", "CSCI1112", "ECON2101"}
    assert found["CSCI1111"]["prerequisite"] == []
    assert found["CSCI1111"]["description"] == "Programming in Java. Restricted to SEAS students."
    assert found["CSCI1112"]["prerequisite"] == [["CSCI1111", "CSCI1011"]]
    assert "Economics" not in found["CSCI1112"]["description"]
    assert found["ECON2101"]["prerequisite"] == [["ECON1011"]]
    assert found["ECON2101"]["description"] == "Prices. Prerequisite: ECON 1011."


def test_prerequisite_needs_the_colon():
    page = """<div class="courseblock"><p class="courseblocktitle"><strong>PSYC&#160;2011. Intro. 3 Credits.</strong></p>
    <p class="courseblockdesc">This course is a prerequisite for PSYC 3125.</p></div>"""
    assert parse_page(page)["PSYC2011"]["prerequisite"] == []
