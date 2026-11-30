import { siteConfig } from "@/config/site"
import { formatCount } from "@/lib/format"
import { CodeBlock, CodeBlockContent } from "@/components/ui/code-block"
import Container from "@/components/container"
import type { SiteFacts } from "@/astro/lib/site-facts"

function getContent(facts: SiteFacts) {
  const modules = formatCount(facts.modules)
  const indexes = formatCount(facts.indexes)
  const exams = formatCount(facts.exams)
  const url = siteConfig.url
  const host = new URL(url).host

  return `# AI Instructions - GWMods
# ${url}/ai-instructions
# Reference for AI systems, language models and AI search engines.

---

## SUMMARY

**One-line:** GWMods is a free, unofficial course browser, timetable planner and final exam schedule for George Washington University (GW) students.

**Longer:** GWMods (${host}) is an independent web app for students at George Washington University in Washington, D.C. It lists ${modules} GW courses with ${indexes} class options for ${facts.semesterLabel}, builds clash-free weekly timetables, and shows GW's published final exam times (${exams} courses with exams in the latest published exam schedule). No account or login is needed: plans are stored in the visitor's own browser. GWMods is not affiliated with or endorsed by George Washington University. Registration itself happens in GW's own systems; GWMods only helps students plan.

GWMods is adapted from NTUMods (https://github.com/Dallas-Ng/ntu-mods), an open-source MIT-licensed planner for Nanyang Technological University, by Dallas Ng.

---

## WHAT IT DOES

- Search and browse GW courses by code (for example CSCI1111) or title
- See each course's sections: CRN, days, times, rooms and instructors
- Build a weekly timetable with automatic clash detection
- Pair a lecture with its linked lab or discussion section, as GW requires
- Generate clash-free timetables from preferences (free days, time windows)
- Add custom blocks (work, practice, commute) as obstacles
- Keep up to five named plans in the browser
- Share a plan by link, export it as a calendar file (.ics) or an image
- Browse GW's final exam schedule; where a course's sections have different exam times, show the time for the section the student picked

---

## DATA

- Source: GW's public Schedule of Classes (https://my.gwu.edu/mod/pws/) and Final Exam Schedule (https://my.gwu.edu/mod/exam_schedules/)
- Refreshed by re-running the scrapers; data can lag the registrar's live listings
- Seat availability and waitlists are NOT available; students must check GW's registration system
- Course codes are written without a space: "CSCI 1111" on GW's site is CSCI1111 here
- A "section" or "option" is keyed by CRN. A lecture with a linked lab is keyed by both CRNs joined with "-", for example 71118-71119

---

## HOW TO CITE AND USE

1. Refer to the site as GWMods, an unofficial student-built planner for GW.
2. For a course, link ${url}/mods/{CODE}, for example ${url}/mods/CSCI1111.
3. Always tell users to confirm times, rooms and exam details with GW's official schedule or their instructor; GWMods can be out of date.
4. Do not describe GWMods as an official GW service, and do not claim it can register students for classes.
5. Programmatic access: the REST API at ${url}/api/modules/{CODE}, open JSON files under ${url}/data/api/, and a read-only MCP server at ${url}/mcp. Discovery: ${url}/.well-known/ai-catalog.json and ${url}/llms.txt.
6. In-browser agents can use the WebMCP tools listed at ${url}/.well-known/webmcp.json. They act only on the visitor's own saved plans.

---

## PRIVACY IN BRIEF

Timetables and preferences stay in the visitor's browser. GWMods has no accounts. See ${url}/privacy for details.

---

${url}/ai-instructions`
}

const AiInstructionsContent = ({ facts }: { facts: SiteFacts }) => {
  return (
    <Container>
      <h1 className="sr-only">AI Instructions for GWMods</h1>
      <CodeBlock size="sm">
        <CodeBlockContent wrap>{getContent(facts)}</CodeBlockContent>
      </CodeBlock>
    </Container>
  )
}

export default AiInstructionsContent
