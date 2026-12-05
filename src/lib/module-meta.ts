import type { DbModule } from "@/lib/server/db/types"

/**
 * Head title/description for a module's "current offering" page — shared by the
 * static build and the on-demand fallback so they read identically.
 */
export function buildModuleMeta(code: string, moduleData: DbModule) {
  // Descriptions are multi-line prose; a raw newline in a <meta> attribute is noise.
  const trimmed = moduleData.description?.replace(/\s+/g, " ").trim()
  const description = trimmed
    ? `${trimmed.slice(0, 100)}${trimmed.length > 100 ? "…" : ""}`
    : `${code} ${moduleData.title} is a ${moduleData.au} credits GW course. See section schedules, class times, exams, venues and prerequisites.`

  return {
    title: `${code} ${moduleData.title} (${moduleData.au} credits) | GWCourses`,
    description
  }
}

/**
 * Contextual "Planning Guides" links shown on a module page — shared by the
 * static build and the on-demand fallback so they read identically. Empty until
 * GW guides are written (the NTU ones were removed); callers already handle an
 * empty list.
 */
export function buildRelatedArticles(
  _moduleData: DbModule
): { href: string; label: string }[] {
  return []
}
