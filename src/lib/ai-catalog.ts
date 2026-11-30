// /.well-known/ai-catalog.json: a machine-readable list of what an AI agent
// can use on this site. Format: https://github.com/Agent-Card/ai-catalog
// (specVersion 1.0, entries typed by `type`, each with `url` or inline `data`).

import { siteConfig } from "@/config/site"

export interface AiCatalogInput {
  /** Latest semester with class data, e.g. "2026_2". */
  indexSemester: string
  /** Latest semester with exam data, if any. */
  examSemester: string | null
  updatedAt: string
}

export const WEBMCP_MEDIA_TYPE = "application/webmcp-tools+json"

export function buildAiCatalog({
  indexSemester,
  examSemester,
  updatedAt
}: AiCatalogInput) {
  const abs = (path: string) => `${siteConfig.url}${path}`
  const publisher = new URL(siteConfig.url).hostname
  const entry = (
    identifier: string,
    type: string,
    path: string,
    displayName: string,
    description: string,
    tags: string[],
    representativeQueries: string[]
  ) => ({
    identifier: `urn:air:${publisher}:catalog:${identifier}`,
    displayName,
    type,
    url: abs(path),
    description,
    tags,
    representativeQueries,
    updatedAt
  })

  return {
    specVersion: "1.0",
    host: {
      displayName: siteConfig.name,
      identifier: siteConfig.url,
      documentationUrl: abs("/ai-instructions"),
      logoUrl: abs("/logo.png")
    },
    entries: [
      entry(
        "webmcp-tools",
        WEBMCP_MEDIA_TYPE,
        "/.well-known/webmcp.json",
        "GWMods WebMCP tools",
        "Tools the site registers with WebMCP (document.modelContext) in supporting browsers: search courses, read sections and exams, build and generate timetables, export to calendar, plan CGPA and optimise FGO. This file lists their names and input schemas; calling them needs a browser tab on gw-mods.gwmods.workers.dev.",
        ["webmcp", "tools", "timetable", "ntu"],
        [
          "How can I build a GW timetable with an in-browser assistant?",
          "Which WebMCP tools can export my GWMods timetable?"
        ]
      ),
      entry(
        "mcp-server",
        "application/mcp-server-card+json",
        "/mcp/server-card",
        "GWMods MCP server",
        "Connection details for the public, read-only MCP server. It provides tools to list semesters, search courses, and read course records, class sections and exams.",
        ["mcp", "tools", "modules", "ntu"],
        [
          "How do I connect an MCP client to GWMods?",
          "Which MCP tools can look up GW course prerequisites?"
        ]
      ),
      entry(
        "llms-txt",
        "text/plain",
        "/llms.txt",
        "GWMods llms.txt",
        "Site summary and page section for language models, following the llms.txt convention.",
        ["llms.txt", "documentation"],
        [
          "Where is the GWMods llms.txt site section?",
          "Where can a language model find a plain-text guide to GWMods?"
        ]
      ),
      entry(
        "llms-md",
        "text/markdown",
        "/llms.md",
        "GWMods llms.md",
        "The same summary as llms.txt, served as Markdown.",
        ["llms.txt", "documentation"],
        [
          "Where can I get the GWMods site summary in Markdown?",
          "Which GWMods pages are available for AI assistants to reference?"
        ]
      ),
      entry(
        "ai-instructions",
        "text/html",
        "/ai-instructions",
        "GWMods reference for AI systems",
        "Long-form reference: what GWMods does and does not do, GW terminology (GWeb, section, credits, BDE), and guidance on citing it.",
        ["documentation", "ntu"],
        [
          "What do GWeb, credits and BDE mean at GW?",
          "How should an AI assistant cite GWMods?"
        ]
      ),
      entry(
        "module-api",
        "application/json",
        "/api/modules/SC1003",
        "Course record API",
        "GET /api/modules/{code} returns one GW course as JSON: description, credits, prerequisites, exclusions, restrictions and exam. The URL shown is an example; replace SC1003 with any course code. No authentication, CORS open, read-only. Please cache responses and keep to a modest request rate; excessive use returns 429 with a Retry-After header.",
        ["api", "modules", "ntu"],
        [
          "How do I fetch the GW SC1003 course record as JSON?",
          "Where can I look up the prerequisites and exclusions for a GW course by code?"
        ]
      ),
      entry(
        "modules-dataset",
        "application/json",
        "/data/api/modules.json",
        "All GW courses",
        "Every course GWMods knows about since AY2014 with code, title, credits, school, categories and whether it is offered this semester.",
        ["dataset", "modules", "ntu"],
        [
          "Where can I download the full GW course catalogue?",
          "How do I get course codes, titles and credits in bulk?"
        ]
      ),
      entry(
        "indexes-dataset",
        "application/json",
        `/data/api/indexes/${indexSemester}.json`,
        "Class sections, latest semester",
        "Every class section for the latest semester, keyed by course code then section, with day, time, venue and class type. Replace the semester in the path (for example 2026_1) for earlier ones.",
        ["dataset", "timetable", "ntu"],
        [
          "Where can I download this semester's GW class sections?",
          "Which dataset lists GW class times and venues by course and section?"
        ]
      ),
      entry(
        "academic-calendar",
        "application/json",
        "/data/api/calendar.json",
        "GW academic calendar dataset",
        "Academic year and semester dates, teaching weeks, breaks, exams and holidays. For individual course exam dates, use the exam timetable.",
        ["dataset", "calendar", "ntu"],
        ["When is recess week at GW?", "What are the GW semester dates?"]
      ),
      entry(
        "academic-calendar-feed",
        "text/calendar",
        "/calendar.ics",
        "GW academic calendar subscription",
        "Public iCalendar feed for GW academic dates. Suitable for subscribing in calendar apps.",
        ["calendar", "icalendar", "ntu"],
        [
          "Can I subscribe to the GW academic calendar?",
          "Where is the GW calendar ICS feed?"
        ]
      ),
      entry(
        "campus-map",
        "text/html",
        "/maps",
        "GW campus map",
        "Interactive campus map for finding buildings, teaching venues, halls and food. Includes indoor floor plans where available and walking directions. Use a browser to search the map.",
        ["maps", "venues", "ntu"],
        [
          "Where is this GW tutorial room?",
          "How do I walk between two GW buildings?"
        ]
      ),
      entry(
        "cgpa-planner",
        "text/html",
        "/tools/cgpa-planner",
        "GW CGPA planner",
        "Browser-based CGPA projections and honours targets. In-browser agents can call calculate_cgpa_targets and project_cgpa via WebMCP using grade summaries. The planner processes transcript PDFs locally.",
        ["cgpa", "grades", "ntu"],
        [
          "What grades do I need for Distinction?",
          "What will my CGPA be if I average a B+?"
        ]
      ),
      entry(
        "fgo-optimiser",
        "text/html",
        "/tools/fgo-optimiser",
        "GW FGO optimiser",
        "Browser-based Flexible Grading Option optimisation. In-browser agents can call optimise_fgo via WebMCP with numeric course summaries and the applicable quota. The optimiser processes transcript PDFs locally.",
        ["fgo", "cgpa", "ntu"],
        [
          "Which eligible courses should I use FGO on?",
          "How would FGO change my CGPA within my quota?"
        ]
      ),
      ...(examSemester
        ? [
            entry(
              "exams-dataset",
              "application/json",
              `/data/api/exams/${examSemester}.json`,
              "Exam timetable, latest semester",
              "Exam date, start and end time and duration by course code. Venues are not published in this data.",
              ["dataset", "exams", "ntu"],
              [
                "Where can I download the latest GW exam timetable as JSON?",
                "Which dataset lists exam dates and durations by GW course code?"
              ]
            )
          ]
        : [])
    ]
  }
}
