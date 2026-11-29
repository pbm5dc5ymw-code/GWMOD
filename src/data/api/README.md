# Course data

GW course data, produced by [`scraper/gw/gw_scraper.py`](../../../scraper/gw/gw_scraper.py)
from GW's public Schedule of Classes (https://my.gwu.edu/mod/pws/).

- `semesters.json`: terms with data, newest first
- `metadata/{term}.json`: course code, title, credits
- `indexes/{term}.json`: options per course. An option is one lecture section
  plus one of each linked section (lab, discussion), keyed by CRNs joined with `-`
- `exams/{term}.json`: empty for now; GW's final exam schedule isn't scraped yet
- `calendar.json`: empty for now; GW's academic calendar isn't scraped yet

GW terms are stored under the site's academic-year codes: Fall 2026 is `2026;1`
(`2026_1.json`), Spring 2027 is `2026;2`, Summer 2027 is `2026;S`.

To refresh:

```bash
python scraper/gw/gw_scraper.py --terms 202603 202701
pnpm db:seed-local
```
