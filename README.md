<h1 align="center">GWCourses</h1>

<p align="center">
  An unofficial course and timetable planner for George Washington University students.<br />
  Not affiliated with or endorsed by GWU.
</p>

> **Based on [NTUMods](https://github.com/Dallas-Ng/ntu-mods) by Dallas Ng (MIT License).**
> This project is being adapted from NTUMods for GW. Parts of this README still describe
> NTUMods features and will be rewritten as the GW version takes shape.

---

<p align="center">
  A free, open source timetable planner for George Washington University students.<br />
  Browse modules, compare class indexes, and build a clash-free timetable without logging into STARS.
</p>

<p align="center">
  <a href="https://gwmod.gwmods.workers.dev">Live site</a> ·
  <a href="https://github.com/pbm5dc5ymw-code/GWMOD/issues/new/choose">Report a bug</a> ·
  <a href="https://github.com/pbm5dc5ymw-code/GWMOD/issues/new/choose">Request a feature</a>
</p>

![GWCourses banner](/public/og-image.png)

**Quick links**

- [Features](#features)
- [Getting started](#getting-started)
- [Project structure](#project-structure)
- [Architecture](docs/architecture.md)
- [Design rules](docs/design.md)
- [Fonts](docs/fonts.md)
- [Contributing](#contributing)
- [Deployment](docs/deployment.md)
- [Maintenance](docs/maintenance.md)
- [Changelog](https://gwmod.gwmods.workers.dev/changelog)
- [Developers](https://gwmod.gwmods.workers.dev/developers)

## Features

**Timetable planning**

- Visual timetable builder with named plans, clash detection and an index picker that highlights alternatives
- Generate mode that produces up to 60 distinct timetables, with constraints for day hours, lunch breaks and spacing, module locks and blocked slots
- Custom courses and blocks (gym, CCA, work) with multiple options, treated as real obstacles during generation
- Walking time between back-to-back classes, shown on the campus map with a warning when the gap is too short
- Share a timetable by URL, or export to `.ics` with a preview
- Appearance settings for radius, density, contrast, colour palette and table scale, with dark mode. Granular control recolours or fades a class type, or one module, so the classes you skip recede

**Modules and exams**

- Every GW module and class index, with historical data back to AY2014
- Filter modules by the days and time window you are free
- Module pages with prerequisites, exam dates, workload information and past index history
- Exam timetable browser with search and grouping
- Favourite modules, and a student links page for STARS, NTULearn, Degree Audit and other portals

**DegreeMAP planner**

- Add a DegreeMAP audit (PDF or pasted text), any major, minor or concentration from the Bulletin, or your own concentration. The audit is read in the browser and never uploaded. AP and transfer credit the audit shows (including AP scores, through the Bulletin's AP chart) counts as taken.
- One summary (requirements left, classes left, classes that count twice) and four tabs:
  - Minimum classes: how many classes are left, each led by the requirement it covers, with classes that cover two requirements first and classes that must come in order grouped. Where several classes fill a slot, one is picked at random as the example (from subjects you already study) and a dropdown lists the others; Shuffle examples draws new ones
  - Requirements: each program's open requirements, with the class to take for each
  - Suggested minors: minors and majors ranked by how few extra classes they would take
  - Overlap: each pair of open requirements, in different programs, that one class could cover, whether the Bulletin lets it count for both (such as the Elliott School's rules), and which pairs your plan already uses
- Majors without a concentration yet (such as International Affairs) offer the Bulletin's concentrations to pick from

**Campus map**

- Foggy Bottom and Mount Vernon: find the building for any class, plus residence halls, food, study spaces and the Metro
- Walking directions and times along streets, campus walkways and plazas; trips between campuses via the Vern Express
- Standard, hybrid and satellite views, and shareable links to an exact view

**For developers**

- Free public course API and open JSON data, documented on the [developers page](https://gwmod.gwmods.workers.dev/developers) with an OpenAPI file
- [Per-page Markdown](docs/markdown.md)

**Guides and community**

- Articles on module selection, BDE and CC choices, STARS, exams and the academic calendar
- In-app feedback form and a public changelog

## Built with

[Astro](https://astro.build/) and React, TypeScript, Tailwind CSS with [shadcn/ui](https://ui.shadcn.com/), and Zustand. Course data is scraped from GW portals by a Python pipeline and served from static JSON plus Cloudflare D1. The site runs on Cloudflare Workers.

See [docs/architecture.md](docs/architecture.md) for how the pieces fit together.

## Getting started

You need Node.js 22+ and [pnpm](https://pnpm.io/).

```bash
git clone https://github.com/pbm5dc5ymw-code/GWMOD.git
cd GWMOD
pnpm install
pnpm db:seed-local   # seeds the local database; takes about a minute
pnpm dev
```

Open [http://localhost:4321](http://localhost:4321). Re-run `pnpm db:seed-local` whenever `src/data/api` changes.

Useful commands:

| Command              | What it does                         |
| -------------------- | ------------------------------------ |
| `pnpm dev`           | Start the dev server                 |
| `pnpm lint`          | oxlint, `astro check`, and `tsc`     |
| `pnpm format:check`  | Prettier check                       |
| `pnpm test`          | Unit tests (Vitest)                  |
| `pnpm test:e2e`      | End-to-end tests (Playwright)        |
| `pnpm build`         | Production build                     |
| `pnpm preview:build` | Build and serve locally on port 8787 |

## Project structure

| Path                | Contents                                         | Docs                                   |
| ------------------- | ------------------------------------------------ | -------------------------------------- |
| `src/`              | Pages, components, hooks, and server helpers     | [src/README.md](src/README.md)         |
| `scraper/`          | Python scrapers that produce the course data     | [scraper/README.md](scraper/README.md) |
| `db/`               | D1 schema and database tooling                   | [db/README.md](db/README.md)           |
| `content/articles/` | Markdown articles                                |                                        |
| `docs/`             | Architecture, deployment, and maintenance guides | [docs/](docs/)                         |

## Contributing

Contributions of every size are welcome, whether that is a typo fix, a bug report, or a new feature. You do not need to be a GW student to help.

**Ways to help**

- Report a bug or suggest an idea through an [issue](https://github.com/pbm5dc5ymw-code/GWMOD/issues/new/choose)
- Fix a bug or improve the documentation
- Improve accessibility, performance, or the mobile experience
- Write or improve an article in `content/articles/`

**How to contribute**

1. For anything beyond a small fix, open an issue first so we can agree on the approach.
2. Fork the repository and create a branch, for example `feat/my-feature`.
3. Make your change, then run `pnpm lint` and `pnpm test`.
4. Open a pull request and fill in the template.

Setup steps and the full checklist are in [CONTRIBUTING.md](CONTRIBUTING.md). Report security issues privately, see [SECURITY.md](SECURITY.md). Participation is governed by the [Code of Conduct](CODE_OF_CONDUCT.md). If you get stuck, open an issue or ask in your pull request; questions are welcome.

Maintainers: see [docs/maintenance.md](docs/maintenance.md) for the per-semester checklist and [docs/deployment.md](docs/deployment.md) for releases.

## Support the original project

NTUMods, which this project is based on, is maintained by Dallas Ng. You can support it by [buying them a coffee](https://buymeacoffee.com/dallasng) or sponsoring on [GitHub](https://github.com/sponsors/Dallas-Ng).

## License and credit

Based on [NTUMods](https://github.com/Dallas-Ng/ntu-mods) by Dallas Ng, released under the MIT License.
The original copyright and license notice are kept in [LICENSE.txt](LICENSE.txt), as the license requires.
Changes in this repository are also released under the MIT License.
