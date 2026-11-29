# Course data (empty for now)

The original NTU course data (about 67 MB of JSON) was deliberately not copied
into this repository. GW data will go here once the GW scraper in `scraper/`
is written. It must keep the same file layout and JSON shape the site reads:

- `semesters.json`, `calendar.json`
- `metadata/{term}.json`: course code, title, credits
- `indexes/{term}.json`: sections (CRNs) with day, time and room
- `exams/{term}.json`

The original files are available in the NTUMods repository if you need a
reference: https://github.com/Dallas-Ng/ntu-mods/tree/main/src/data/api
