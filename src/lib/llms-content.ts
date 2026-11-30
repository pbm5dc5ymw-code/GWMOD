import { siteConfig } from "@/config/site"
import { formatCount } from "@/lib/format"
import type { SiteFacts } from "@/astro/lib/site-facts"

export function getLlmsIndex() {
  const { url } = siteConfig
  return `# GWMods

> GWMods is a free, unofficial course browser, timetable planner and final exam schedule for George Washington University (GW) students in Washington, D.C.

## Planning and academic data

- [Overview](${url}/index.md): What GWMods offers and where to start.
- [Timetable planner](${url}/timetable.md): Build a plan, compare sections and check for clashes.
- [Course catalogue](${url}/mods.md): Browse courses by code and follow links to individual offerings.
- [Exam schedule](${url}/exams.md): GW's published final exam dates, times and rooms.

## Developer and agent resources

- [REST API and open data](${url}/developers/api.md): Public read-only endpoints, fields and examples.
- [MCP server](${url}/developers/mcp.md): Read-only tools for course search, class sections and exams.
- [WebMCP](${url}/developers/webmcp.md): Tools available in a supporting browser.
- [GWMods reference](${url}/llms.md): Detailed project and data context for agents.

## Optional

- [Student tools](${url}/tools.md): Timetable wallpaper maker and the AI assistant connector.
- [FAQ](${url}/faq.md): Common questions about the site.
- [Privacy](${url}/privacy.md): Data handling and browser storage.
`
}

export function getLlmsContent(facts: SiteFacts): string {
  const { url } = siteConfig
  const modules = formatCount(facts.modules)
  const indexes = formatCount(facts.indexes)

  return `# GWMods

> GWMods is a free, unofficial course browser, timetable planner and final exam schedule for George Washington University (GW) students in Washington, D.C. Browse ${modules} courses, build and share clash-free timetables, check final exam times, and export to calendar. No login or account required.

GWMods is not affiliated with or endorsed by George Washington University. Timetables are stored in the user's browser (localStorage); GWMods has no accounts. Current semester: ${facts.semesterLabel}. Course data comes from GW's public Schedule of Classes (https://my.gwu.edu/mod/pws/) and Final Exam Schedule (https://my.gwu.edu/mod/exam_schedules/), and can lag the registrar's live listings. GWMods does not register students and does not show seat availability. The site is built with Astro and hosted on Cloudflare. It is adapted from NTUMods (https://github.com/Dallas-Ng/ntu-mods, MIT licence) by Dallas Ng.

Terms used on this site: a course code is written without a space (CSCI 1111 is CSCI1111). A section is one class group, identified by its CRN. A lecture with a linked lab or discussion is shown as one option keyed by both CRNs joined with "-", for example 71118-71119. Credits are GW credit hours.

## Core Tools

- [Timetable Planner](${url}/timetable): Visual timetable builder with automatic clash detection and section comparison. Manual planning plus a generator (free days, daily hours, lunch breaks, section locking, up to 60 distinct timetables per run). Custom blocks for work, practice or other commitments. Up to 5 named plans, bulk import of comma-separated course codes, calendar export (.ics), sharing via URL, and a phone wallpaper export.
- [Course Browser](${url}/mods): Search ${modules} GW courses (${facts.semesterLabel}) by code or title, and filter by level, day and time range. Each course page lists its ${indexes} sections in total across courses, with days, times, rooms and instructors.
- [Exam Schedule](${url}/exams): GW's final exam schedule for the latest published term, with dates, times and rooms. GW schedules exams per lecture section; where a course's sections differ, each time is listed with its sections.
- [Tools](${url}/tools): The timetable wallpaper maker and the AI assistant connector.
- [AI Instructions](${url}/ai-instructions): Reference for AI systems describing GWMods and how to cite it.

## For AI Agents

- [Homepage Markdown](${url}/index.md) and [course catalogue Markdown](${url}/mods.md): To read a public page as Markdown, append .md to its path. The homepage uses /index.md.
- [AI Catalog](${url}/.well-known/ai-catalog.json): Machine-readable list of what agents can use on this site.
- [WebMCP tools](${url}/.well-known/webmcp.json): Search courses, read sections and exams, build timetables and export to calendar in supporting browsers. They act only on the visitor's own saved plans.
- [MCP server](${url}/developers/mcp): A public, read-only MCP server at ${url}/mcp (POST, no sign-in). Tools: list_semesters, search_modules, get_module, get_module_indexes, get_exam and list_exams.
- [Course API](${url}/api/modules/CSCI1111): GET /api/modules/{code} returns one course as JSON. Open data files: [courses](${url}/data/api/modules.json), plus class sections and exams per semester under /data/api/indexes/ and /data/api/exams/.

## Guides & Reference

- [FAQ](${url}/faq): Common questions about GWMods, data storage and the open-source project.
- [Privacy Policy](${url}/privacy): What GWMods stores (timetables in your browser), what its servers log, and that analytics are off unless the operator enables them, in which case they need your consent.
- [Terms of Use](${url}/terms): Terms for using GWMods, including fair use of the public API, open data files and MCP server.
- [Source code](${siteConfig.links.repo}): Open source (MIT) on GitHub.

## Optional

- [Wallpaper Maker](${url}/screenshot): Export a timetable as a phone lockscreen wallpaper image.
- [Feedback](${url}/feedback): Bug reports and feature suggestions.
- [Changelog](${url}/changelog): Update history.
- [Sitemap](${url}/sitemap): Full page list.
`
}
