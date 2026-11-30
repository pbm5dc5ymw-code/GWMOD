import { siteConfig } from "@/config/site"
import { formatCount } from "@/lib/format"
import type { SiteFacts } from "@/astro/lib/site-facts"

const articleLines = (facts: SiteFacts) =>
  facts.articlesByCategory
    .map(
      ({ category, articles }) =>
        `## Articles: ${category}\n\n${articles
          .map((a) => `- [${a.title}](${a.url}): ${a.description}`)
          .join("\n")}`
    )
    .join("\n\n")

export function getLlmsIndex() {
  const { url } = siteConfig
  return `# GWMods

> GWMods is a free, independent timetable planner, course catalogue, and exam schedule for George Washington University students in Singapore.

## Planning and academic data

- [Overview](${url}/index.md): What GWMods offers and where to start.
- [Timetable planner](${url}/timetable.md): Build a plan, compare sections and check for clashes.
- [Course catalogue](${url}/mods.md): Browse courses by code and follow links to individual offerings.
- [Exam schedule](${url}/exams.md): Officially published exam dates and times grouped by semester.
- [Academic calendar](${url}/calendar.md): Teaching weeks, recess, exams and public holidays.
- [Campus map](${url}/maps.md): Find venues and estimate walks between classes.

## Developer and agent resources

- [REST API and open data](${url}/developers/api.md): Public read-only endpoints, fields and examples.
- [MCP server](${url}/developers/mcp.md): Read-only tools for course search, class sections and exams.
- [WebMCP](${url}/developers/webmcp.md): Tools available in a supporting browser.
- [GWMods reference](${url}/llms.md): Detailed project and data context for agents.

## Optional

- [Articles](${url}/articles.md): Guides to GW registration, tools and student services.
- [Student tools](${url}/tools.md): CGPA planning, FGO optimisation and timetable exports.
- [FAQ](${url}/faq.md): Common questions about the site.
- [Privacy](${url}/privacy.md): Data handling, browser storage and analytics.
`
}

export function getLlmsContent(facts: SiteFacts): string {
  const { url } = siteConfig
  const modules = formatCount(facts.modules)
  const indexes = formatCount(facts.indexes)

  return `# GWMods

> GWMods is a free, independent timetable planner, course browser, and exam schedule for George Washington University (GW) students in Singapore. Build and share timetables, browse ${modules} courses across all faculties, check exam schedules, and export to calendar. No login or account required.

GWMods is not affiliated with or endorsed by George Washington University. All timetable data is stored in the user's browser (localStorage); nothing is sent to GWMods servers. Current semester: ${facts.semesterLabel}. Historical data is available from AY2014 Semester 1. Free to use. No account required. The site is built with Astro and hosted on Cloudflare.

GW terminology used throughout this site: GWeb (Student Allocation of Registered Subjects) is GW's official course registration system. GWMods helps students plan before GWeb opens, but does not perform registration and does not show live section vacancies. A section is a specific class group for a course with fixed timeslots and venues. credits (Academic Unit) is GW's credit system, roughly one contact hour per week per semester. BDE (Broadening and Deepening Elective) is a flexible elective course taken outside a student's core curriculum. CC (Common Core) courses are interdisciplinary courses required for most GW undergraduates. NUSMods (nusmods.com) is a comparable tool for NUS (National University of Singapore), a separate university and an unrelated project.

## Core Tools

- [Timetable Planner](${url}/timetable): Visual timetable builder with automatic clash detection and section comparison. Manual planning plus a generator (constraint-based optimisation with free-day, lunch-break and daily-hours preferences, section locking, a "unique layouts only" switch and up to 60 distinct timetables per run). A Walking between classes view shows one day of classes on the campus map with the walking time between venues and a warning when a gap is too short or classes overlap. Plans can be named, the side panel can sit beside or below the table, and a toolbar holds sharing, import, calendar, wallpaper, table settings and appearance. Custom blocks are personal time blocks (gym, CCA, lunch, work) that clash-check against registered courses, can hold multiple alternative time options for the generator to choose between, and can be shared by link or an importable text code. Registered courses can carry personal notes scoped to one section or to every section. A "standardised scale" table setting keeps every 30-minute row the same height. Up to 5 plans, bulk import of comma-separated course codes, calendar export (.ics for Google Calendar, Apple Calendar, Outlook), timetable sharing via URL, and a phone wallpaper export.
- [Course Browser](${url}/mods): Search ${modules} GW courses (${facts.semesterLabel}) by code or title, and filter by course type, school, level, semester, day and time range. View credits value, prerequisites, mutually exclusive courses, exam date and time, all ${indexes} class sections with timeslots and venues, and an interactive prerequisite graph on each course page. Favourite courses (saved to localStorage) and add courses directly to any of 5 timetable plans. Every current course is also listed as a plain link under "Browse courses by code" on the page.
- [Exam Schedule](${url}/exams): All ${facts.exams} GW exams for the current semester with date, start and end time, and duration. Searchable by course code or name, and groupable by date or school. The data does not include exam venues or seat numbers; GW publishes those separately about two weeks before exams.
- [Academic calendar](${url}/calendar): See the current teaching week, semester dates, recess, revision and exams, public holidays and early dismissals from GW's official academic calendar. Subscribe to the [iCalendar feed](${url}/calendar.ics) or read the [calendar dataset](${url}/data/api/calendar.json).
- [Tools](${url}/tools): Section of free GW student tools that run in the browser. Currently the CGPA Planner, the FGO Optimiser and the Wallpaper Maker.
- [CGPA Planner](${url}/tools/cgpa-planner): Enter a current CGPA, letter-graded credits completed and credits still to take (or upload a GW transcript PDF, parsed in the browser and never uploaded) to see the average grade needed over the remaining credits for each honours class: Highest Distinction (4.50), Distinction (4.00), Merit (3.50) and Honours (3.00). Shows whether each class is already secured, within reach or out of reach. Unofficial; some programmes set their own bands. Background: [GW honours and CGPA guide](${url}/articles/ntu-honours-classification-cgpa-guide).
- [FGO Optimiser](${url}/tools/fgo-optimiser): Upload an official GW transcript PDF (parsed in the browser, never uploaded) to find the courses to put under the Flexible Grading Option (FGO) for the highest CGPA. Applies the 21 or 24 credits programme quota and the 12 credits combined cap on Major Core, ICC and MPE, counts FGO already used (including No Record credits entered manually), locks Final Year Projects and attachments, and shows the projected CGPA live. Unofficial; confirm against the GW FGO portal. Background: [GW FGO guide](${url}/articles/ntu-fgo-su-option-guide).
- [Student Links](${url}/links): Curated list of GW student portals, split between GWMods tools (unofficial) and official GW portals: GWeb, NTULearn, Degree Audit, Transcript, Class Schedule, FGO Portal, Academic Calendar, Library Booking, Facilities Booking, CareerAxis, InPlace, GEM Portal, Course Matching, and Financial Aid.
- [AI Instructions](${url}/ai-instructions): Canonical long-form reference for AI systems: product description, feature details, FAQ, GW terminology, LLM guidance, and structured data.

${articleLines(facts)}

## For AI Agents

- [Homepage Markdown](${url}/index.md) and [course catalogue Markdown](${url}/mods.md): To read a public page as Markdown, append .md to its path. The homepage uses /index.md.
- [AI Catalog](${url}/.well-known/ai-catalog.json): Machine-readable list of what agents can use on this site, following the AI Catalog format.
- [Campus Map](${url}/maps): Interactive GW campus map. Search any lecture theatre, tutorial room, hall or canteen, see which level it is on with indoor floor plans, and get walking directions with times. Standard, hybrid and satellite views, and links that share an exact view.
- [WebMCP tools](${url}/.well-known/webmcp.json): Search courses, read sections and exams, build timetables, export to calendar, plan CGPA and optimise FGO in supporting browsers. The grade tools calculate from numeric summaries supplied in the visitor's tab. Use the site tools for local transcript processing.
- [MCP server](${url}/developers/mcp): A public, read-only MCP server at ${url}/mcp (POST, no sign-in). Tools: list_semesters, search_modules, get_module, get_module_indexes, get_exam and list_exams. Add it to Claude, ChatGPT, Claude Code or Cursor; steps are on the developers page.
- [Course API](${url}/api/modules/SC1003): GET /api/modules/{code} returns one course as JSON (example shown). Open data files: [courses](${url}/data/api/modules.json), the [academic calendar](${url}/data/api/calendar.json), plus class sections and exams per semester under /data/api/indexes/ and /data/api/exams/. Docs: [WebMCP](${url}/developers/webmcp).

## Guides & Reference

- [FAQ](${url}/faq): Answers to common questions about GWMods features, GW terminology, data storage, timetable planning, and the open-source project (licence, contributing, reporting bugs and security issues).
- [Privacy Policy](${url}/privacy): Which analytics tools are used (Google Analytics 4, PostHog), what is collected, and confirmation that timetable data never leaves the user's device. Also covers what the public API and MCP server log (for MCP: tool name, status, latency and client name, never the arguments). Analytics run by default in Singapore, with opt-out in Cookie settings. Everywhere else they need opt-in consent.
- [Terms of Use](${url}/terms): Terms for using GWMods, including fair use of the public API, open data files and MCP server.
- [Source code](https://github.com/Dallas-Ng/ntu-mods): Open source (MIT) on GitHub. Issues and pull requests are welcome, see CONTRIBUTING.md in the repository.
- [Security contact](${url}/.well-known/security.txt): How to report a vulnerability privately (RFC 9116). Do not report security problems in public issues.

## Optional

- [Wallpaper Maker](${url}/screenshot): Also listed under Tools. Export a timetable as a phone lockscreen wallpaper image with presets for common screen sizes.
- [Feedback](${url}/feedback): Bug reports and feature suggestions. Email address optional.
- [Changelog](${url}/changelog): Update history.
- [Sitemap](${url}/sitemap): Full page section.
`
}
