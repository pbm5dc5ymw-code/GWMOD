# Course data

GW course data, produced by [`scraper/gw/gw_scraper.py`](../../../scraper/gw/gw_scraper.py)
from GW's public Schedule of Classes (https://my.gwu.edu/mod/pws/).

- `semesters.json`: terms with data, newest first
- `metadata/{term}.json`: course code, title, credits, and where the Bulletin
  has them a description and `prerequisite` groups (every group is needed, any
  one course in a group will do), and `attributes`: the course attribute codes GW's
  schedule tags sections with (`CAH`, `CCOM`, `ESRM`, ...) plus `WID` for a W
  course. `src/lib/course-attributes.ts` names them as requirements
  ("Critical Thinking in the Humanities") from [`scraper/gw/gw_prereqs.py`](../../../scraper/gw/gw_prereqs.py)
- `indexes/{term}.json`: options per course. An option is one lecture section
  plus one of each linked section (lab, discussion), keyed by CRNs joined with `-`
- `exams/{term}.json`: final exams from [`scraper/gw/gw_exams.py`](../../../scraper/gw/gw_exams.py)
  (https://my.gwu.edu/mod/exam_schedules/). One exam per course; when sections sit at
  different times it has `varies: true` and a `sections` map keyed by lecture CRN.
  Only the term the registrar currently publishes is available.
- `attributes.json`: every attribute code with the schedule's description of it
- `calendar.json`: empty for now; GW's academic calendar isn't scraped yet

GW terms are stored under the site's academic-year codes: Fall 2026 is `2026;1`
(`2026_1.json`), Spring 2027 is `2026;2`, Summer 2027 is `2026;S`.

To refresh:

```bash
python scraper/gw/gw_scraper.py --terms 202603 202701
python scraper/gw/gw_exams.py
python scraper/gw/gw_prereqs.py  # descriptions and prerequisites, from Bulletin pages
                                 # saved by hand into scraper/gw/bulletin/ (see the script)
python scraper/gw/gw_rmp.py      # Rate My Professors scores -> src/data/rmp/ratings.json
python scraper/gw/gw_venues.py   # campus map: rooms, places and walks
                                 # (Foggy Bottom walkways come from scraper/gw/walkways.json)
pnpm db:seed-local
```
