"""Run: python -m pytest scraper/gw/test_gw_exams.py"""

from gw_exams import convert, fmt_time, parse_exam


def test_parses_the_usual_format():
    date, start, end = parse_exam("Friday&#44; December 11&#44; 2026 10:20am-12:20pm")
    assert date.strftime("%Y-%m-%d") == "2026-12-11"
    assert (fmt_time(start), fmt_time(end)) == ("10.20 am", "12.20 pm")


def test_tolerates_gw_formatting_slips():
    assert fmt_time(parse_exam("Friday, December 11, 2026 12:40-2:40pm")[1]) == "12.40 pm"
    assert parse_exam("Friday, December 11,2026 8:00am-10:00am")[0].day == 11
    _, s, e = parse_exam("Monday, December 14, 2026 10:20 AM - 12:20 PM")
    assert (fmt_time(s), fmt_time(e)) == ("10.20 am", "12.20 pm")


def test_rejects_impossible_times():
    assert parse_exam("Monday, December 14, 2026 10:20am-2:20am") is None


def rec(crn, exam, room="108"):
    return {"CRN": crn, "SUBJ": "ACCY", "CRSE": "3101", "SEC": "10",
            "EXAM": exam, "BLDG": "FNGR", "ROOM": room}


def test_keeps_per_section_exams_when_they_differ():
    exams, skipped = convert([
        rec("1", "Monday, December 14, 2026 10:20am-12:20pm"),
        rec("2", "Monday, December 14, 2026 10:20am-12:20pm"),
        rec("3", "Thursday, December 17, 2026 7:40pm-9:40pm"),
    ], {"ACCY3101": "Intermediate Accounting I"})
    e = exams["ACCY3101"]
    assert not skipped
    assert e["varies"] is True and set(e["sections"]) == {"1", "2", "3"}
    assert e["date"] == "14 December 2026"  # the time most sections share
    assert e["sections"]["3"]["start_time"] == "7.40 pm"


def test_same_time_has_no_sections():
    exams, _ = convert([rec("1", "Monday, December 14, 2026 10:20am-12:20pm"),
                        rec("2", "Monday, December 14, 2026 10:20am-12:20pm", "210")], {})
    e = exams["ACCY3101"]
    assert "sections" not in e and e["venue"] == "Varies by section"
