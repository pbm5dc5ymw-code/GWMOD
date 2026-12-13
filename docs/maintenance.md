# Maintenance

Part of [GWCourses](../README.md). Data publishing is in [scraper/README.md](../scraper/README.md); deployment is in [deployment.md](deployment.md).

Manual tasks at the start of each semester.

## Each semester

1. **Scrape and publish the data.** See [scraper/README.md § Maintenance](../scraper/README.md#maintenance): run the pipeline, publish to D1 and `src/data/api`, add the exam timetable once released.
2. **Refresh the academic calendar** once a year, when GW confirms the next academic year's calendar (usually in February). `python3 scraper/academic_calendar.py --upsync`, then commit `src/data/api/calendar.json`. It reads the semester calendar PDF and feeds the `/calendar` page, the `/calendar.ics` feed and the timetable's `.ics` export. Subscribers get the new year the next time their calendar app refreshes the feed. See [scraper/README.md § Academic calendar](../scraper/README.md#academic-calendar).

## Prerequisites and course descriptions

GW publishes prerequisites only in the University Bulletin (https://bulletin.gwu.edu/courses/), which sits behind a bot check that lets only browsers in. They are added one department at a time, by hand:

1. Open the department's course page in a browser (for example https://bulletin.gwu.edu/courses/csci/) and save it as a web page (HTML).
2. Put the file in `scraper/gw/bulletin/` (gitignored; any file name).
3. Run `python3 scraper/gw/gw_prereqs.py`. It parses every saved page, adds the results to `scraper/gw/bulletin.json` (committed, so the saved pages need not be kept) and merges descriptions and prerequisite groups into `src/data/api/metadata/*.json`. It prints prerequisite sentences it could not turn into course codes; GW's wording still shows in the course's description.
4. Reload D1 as in [scraper/README.md § Maintenance](../scraper/README.md#maintenance), then commit `scraper/gw/bulletin.json` and the metadata.

`gw_scraper.py` re-applies `bulletin.json` whenever it rewrites the metadata, so a new semester's scrape keeps the prerequisites. All departments come from the 2026-2027 Bulletin PDF (saved from the Bulletin's print options); IAFF and HIST also from their saved pages, which take priority.

## Rate My Professors scores

Course pages show each instructor's Rate My Professors score from `src/data/rmp/ratings.json`. Refresh it after each semester's scrape with `python3 scraper/gw/gw_rmp.py` (it downloads GW's professors from Rate My Professors in a few requests and matches GW's "Last, F" names, keeping only unambiguous matches), then commit the file. Rate My Professors has no public API and its terms restrict copying its content; the site owner chose to show the scores anyway.

## When fonts change

The web fonts are committed subsets, rebuilt by hand with `python3 scripts/fonts/subset-fonts.py`. Rerun it when a new character shows up on most pages, when a weight or font feature is added, or when the source fonts are replaced; see [fonts.md § When to rerun](fonts.md#when-to-rerun).

## Schools

The School filter puts each class in a GW school by its subject code (CSCI → School of Engineering and Applied Science), using `src/data/api/schools.json`. When a new subject code appears, add it to `SUBJECT_SCHOOLS` in `scraper/gw/gw_schools.py` and run `python3 scraper/gw/gw_schools.py`; it prints any subject the table is missing (with the Bulletin's guess when the Bulletin PDF is in `scraper/gw/bulletin/`). Then rebuild the data and reload D1 as in [scraper/README.md § Maintenance](../scraper/README.md#maintenance).

## Programs (DegreeMAP page)

The DegreeMAP page's "Add a major, minor or concentration" list comes from the Bulletin PDF: `python3 scraper/gw/gw_programs.py` reads every undergraduate major, minor and concentration and its requirement tables into `src/data/api/programs.json` (committed). Rerun it when a new Bulletin comes out (save the PDF as `scraper/gw/bulletin/bulletin-YYYY-YYYY.pdf` and update `PDF` in the script), then commit the file. The reading is approximate: each program is a list of sections and their courses, with a count only where the Bulletin states one clearly, and the page tells students to check the Bulletin.

Whether a shared class may count for both programs comes from `sharing()` in `src/lib/programs.ts`, which only encodes rules the Bulletin states: the Elliott School's double-major rule (general education, introductory requirements and language count for both; at most five other major classes between International Affairs and a regional major; no regional concentration matching the regional major) and no double counting within International Affairs except WID. Check that section of a new Bulletin (search "Double Majors" under the Elliott School) and update the rule and `ESIA_SHARED_LIMIT` if it changes. Every other pair says to ask an advisor. The script also keeps a program's total credits where its text states them (`credits`, most minors), which the "fewest extra classes" ranking uses; majors' totals in the text are often the whole degree, so only totals of 90 credits or fewer are kept.
