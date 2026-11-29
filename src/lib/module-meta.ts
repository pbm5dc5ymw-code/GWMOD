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
    : `${code} ${moduleData.title} is a ${moduleData.au} AU GW module. See index schedules, class times, exams, venues and prerequisites.`

  return {
    title: `${code} ${moduleData.title} (${moduleData.au} AU) | GWMods`,
    description
  }
}

const FACULTY_ARTICLE: Record<string, { href: string; label: string }> = {
  EEE: { href: "/articles/ntu-eee-modules", label: "GW EEE Modules Guide" },
  ME: { href: "/articles/ntu-mae-modules", label: "GW MAE Modules Guide" },
  CEE: { href: "/articles/ntu-cee-modules", label: "GW CEE Modules Guide" },
  BUS: {
    href: "/articles/ntu-business-modules",
    label: "GW Business Modules Guide"
  },
  SOH: {
    href: "/articles/ntu-humanities-arts-social-sciences-modules",
    label: "GW Humanities Modules Guide"
  }
}

/**
 * Contextual "Planning Guides" links shown on a module page — shared by the
 * static build and the on-demand fallback so they read identically.
 */
export function buildRelatedArticles(moduleData: DbModule) {
  return [
    ...(moduleData.faculty && FACULTY_ARTICLE[moduleData.faculty]
      ? [FACULTY_ARTICLE[moduleData.faculty]]
      : []),
    ...((moduleData.categories ?? []).includes("GLOAD")
      ? [
          {
            href: "/articles/complete-ntu-bde-list",
            label: "Complete GW BDE List"
          },
          {
            href: "/articles/how-to-bid-for-bde-at-ntu",
            label: "How to Bid for a BDE at GW"
          }
        ]
      : []),
    { href: "/articles/ntu-stars-guide", label: "GW STARS Guide" },
    {
      href: "/articles/ntu-degree-audit-guide",
      label: "GW Degree Audit Guide"
    },
    {
      href: "/articles/how-to-plan-for-modules",
      label: "How to Plan GW Modules Before STARS Opens"
    }
  ]
}
