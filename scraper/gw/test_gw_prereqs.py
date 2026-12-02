"""Run: python -m pytest scraper/gw/test_gw_prereqs.py"""

from gw_prereqs import expand_codes, parse_page, parse_prerequisite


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


def test_parses_a_bulletin_page():
    found = parse_page(PAGE)
    assert found["CSCI1112"]["prerequisite"] == [["CSCI1111", "CSCI1011"]]
    assert found["CSCI1112"]["description"].startswith("Basic data structures")
    assert "Restricted to students" in found["CSCI1112"]["description"]
    assert found["CSCI1010"]["prerequisite"] == []
