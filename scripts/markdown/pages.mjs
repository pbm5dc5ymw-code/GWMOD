import { DEV_LINKS } from "../../src/lib/developers/pages.ts"
import { calendar, changelog, modules } from "./catalogues.mjs"
import { apiReference, exams, modulePage } from "./data.mjs"
import {
  discardIslands,
  island,
  listLinks,
  remove,
  select,
  splitCardLinks,
  stripHeadingPermalinks
} from "./html.mjs"

function landing(context) {
  const demo = island(context.content, "landing-demo")
  demo?.closest("section")?.remove()
  discardIslands(context, ["landing-showcase"])
  splitCardLinks(context)
}

function timetable(context) {
  discardIslands(context, ["timetable-page-content"])
  context.append.push(
    "## Open the planner\n\n[Build a GW timetable](" +
      new URL("/timetable", context.url).href +
      ")."
  )
  splitCardLinks(context)
}

function campusMap(context) {
  discardIslands(context, ["maps-page-content"])
  context.append.push(
    "## Open the map\n\n[Search venues and get walking directions](" +
      context.url.href +
      ")."
  )
}

function degreemap(context) {
  discardIslands(context, ["degreemap-page"])
  context.append.push(
    "## Open the planner\n\nAdd a DegreeMAP audit (a PDF or pasted text) at [" +
      context.url.href +
      "]; it is read in the browser and never uploaded."
  )
}

function sharedTimetable({ url }) {
  return `# Shared GW timetable

Open the original share link in a browser to view the plan. You can copy a shared plan into your own timetable to edit it.

[Start a new timetable](${new URL("/timetable.md", url).href}).`
}

function feedback(context) {
  discardIslands(context, ["feedback-card"])
  context.append.push(
    `## Send feedback\n\n[Open the feedback form](${context.url.href}). You can include an email address for a reply.`
  )
}

function debug(context) {
  discardIslands(context, ["debug-content"])
  context.append.push(
    `Open the [debug page](${context.url.href}) in your browser to inspect local data. Resetting clears all local timetable data.`
  )
}

function article(context) {
  discardIslands(context, ["article-toc", "article-view-tracker"])
  splitCardLinks(context)
}

function articleCatalogue(context) {
  for (const title of select(context.content, 'a[href^="/articles/"] h2')) {
    const metadata = title.previousElementSibling
    if (!metadata || metadata.tagName !== "DIV") continue
    metadata.textContent = Array.from(metadata.children, (item) =>
      item.textContent.trim()
    )
      .filter(Boolean)
      .join(" · ")
    title.parentNode.insertBefore(metadata, title.nextSibling)
  }
  splitCardLinks(context)
}

function sitemap(context) {
  const { document, content } = context
  remove(content, 'a[href^="#modules-"]')
  for (const group of select(content, 'section[id^="modules-"]')) {
    listLinks(document, select(group, 'a[href^="/classes/"]'))
  }
  splitCardLinks(context)
}

function studentLinks(context) {
  stripHeadingPermalinks(context.content)
  splitCardLinks(context)
}

function developerDocs(context) {
  discardIslands(context, ["article-toc", "side-nav-drawer", "github-stars"])
  // The hash icon is a visual permalink. Keep the heading text and let
  // Markdown consumers generate their own heading anchors.
  stripHeadingPermalinks(context.content)
  splitCardLinks(context)
}

async function developerReference(context) {
  developerDocs(context)
  await apiReference(context)
}

// Ordered FAQ and policy prose already has semantic section markup. Giving
// it an explicit profile keeps a new interactive page from silently using it.
function prose({ content }) {
  remove(content, "form")
}

const pages = new Map([
  ...DEV_LINKS.map(({ href }) => [href, developerDocs]),
  ["/", landing],
  ["/articles", articleCatalogue],
  ["/calendar", calendar],
  ["/changelog", changelog],
  ["/debug", debug],
  ["/degreemap", degreemap],
  ["/developers/api", developerReference],
  ["/exams", exams],
  ["/faq", prose],
  ["/feedback", feedback],
  ["/links", studentLinks],
  ["/maps", campusMap],
  ["/classes", modules],
  ["/privacy", prose],
  ["/share", sharedTimetable],
  ["/sitemap", sitemap],
  ["/terms", prose],
  ["/timetable", timetable]
])

export function renderPage(context) {
  const { page } = context
  const render =
    pages.get(page) ??
    (/^\/classes\/[^/]+$/.test(page) ? modulePage : undefined) ??
    (/^\/articles\/[^/]+$/.test(page) ? article : undefined)
  if (!render) throw new Error(`No Markdown renderer for ${page}`)
  return render(context)
}
