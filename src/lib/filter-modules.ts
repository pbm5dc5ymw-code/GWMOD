import type { AllModule, ModsGroupBy } from "@/types/mods"
import { MODULE_CATEGORY, MODULE_FACULTY } from "@/lib/module-constants"
import type { SeasonIndexes } from "@/hooks/use-season-indexes"

export const CODE_QUERY_RE = /^[a-z]{2,4}\d*/i

export const TYPE_PRIORITY: ModuleType[] = [
  "CNY",
  "USP",
  "GERP",
  "MLOAD",
  "GLOAD",
  "CORE"
]

/**
 * A course's level: the first digit of its number (CSCI2113 is 2, i.e. 2000
 * level).
 */
export const courseLevel = (code: string) => code.match(/\d/)?.[0] ?? "?"

export function getGroupKey(module: AllModule, groupBy: ModsGroupBy): string {
  switch (groupBy) {
    case "level":
      return courseLevel(module.code)
    case "au":
      return module.au ?? "?"
    case "faculty":
      return module.faculty || "OTHER"
    case "type": {
      const cats = module.categories ?? []
      if (cats.length === 0) return "OTHER"
      return TYPE_PRIORITY.find((p) => cats.includes(p)) ?? cats[0]
    }
    default:
      return ""
  }
}

export function getGroupLabel(key: string, groupBy: ModsGroupBy): string {
  switch (groupBy) {
    case "level":
      return `Level ${key}`
    case "au":
      return `${key} AU`
    case "faculty":
      return `${MODULE_FACULTY[key as ModuleFaculty] ?? key} (${key})`
    case "type":
      return MODULE_CATEGORY[key as ModuleType] ?? key
    default:
      return key
  }
}

export function groupModules(modules: AllModule[], groupBy: ModsGroupBy) {
  const map = new Map<string, AllModule[]>()
  for (const m of modules) {
    const key = getGroupKey(m, groupBy)
    if (!map.has(key)) map.set(key, [])
    map.get(key)!.push(m)
  }
  const entries = Array.from(map.entries()).map(([key, mods]) => ({
    key,
    label: getGroupLabel(key, groupBy),
    modules: mods
  }))
  if (groupBy === "level" || groupBy === "au") {
    entries.sort((a, b) =>
      a.key.localeCompare(b.key, "en-US", { numeric: true })
    )
  } else {
    entries.sort((a, b) => a.label.localeCompare(b.label, "en-US"))
  }
  return entries
}

/**
 * Parses a multi-value filter param ("2,3", or "all"/empty for no filter). A
 * single value like "2" still parses, so older links keep working.
 */
export function parseFilterList(value: string | undefined): string[] {
  if (!value || value === "all") return []
  return value.split(",").filter(Boolean)
}

export function filterModules(
  modules: AllModule[],
  opts: {
    searchTerm: string
    requirement: string
    moduleFaculty: string
    moduleLevel: string
    currentOnly: boolean
    favouritesOnly?: boolean
    favouriteModules?: string[]
    allowedDays?: number[]
    timeStart?: number
    timeEnd?: number
    indexes?: SeasonIndexes
  }
): AllModule[] {
  let filtered = modules

  if (opts.currentOnly) {
    filtered = filtered.filter((m) => m.isCurrentSemester)
  }

  if (opts.favouritesOnly && opts.favouriteModules) {
    filtered = filtered.filter((m) => opts.favouriteModules!.includes(m.code))
  }

  // Requirements: a class must meet every one picked, so two at once lists
  // the classes that double count.
  const requirements = parseFilterList(opts.requirement)
  if (requirements.length > 0) {
    filtered = filtered.filter((m) =>
      requirements.every((r) => m.attributes?.includes(r))
    )
  }

  const faculties = parseFilterList(opts.moduleFaculty)
  if (faculties.length > 0) {
    filtered = filtered.filter((m) => faculties.includes(m.faculty ?? ""))
  }

  const levels = parseFilterList(opts.moduleLevel)
  if (levels.length > 0) {
    filtered = filtered.filter((m) => levels.includes(courseLevel(m.code)))
  }

  if (opts.allowedDays && opts.allowedDays.length > 0 && opts.indexes) {
    filtered = filtered.filter((m) => {
      const mi = opts.indexes![m.code]
      if (!mi) return true
      return Object.values(mi).some((slots) =>
        slots.every((s) => opts.allowedDays!.includes(s.day))
      )
    })
  }

  if (
    (opts.timeStart !== undefined || opts.timeEnd !== undefined) &&
    opts.indexes
  ) {
    filtered = filtered.filter((m) => {
      const mi = opts.indexes![m.code]
      if (!mi) return true
      return Object.values(mi).some((slots) =>
        slots.every((s) => {
          const [startStr, endStr] = s.time.split("-")
          const st = parseInt(startStr)
          const en = parseInt(endStr)
          return (
            (opts.timeStart === undefined || st >= opts.timeStart) &&
            (opts.timeEnd === undefined || en <= opts.timeEnd)
          )
        })
      )
    })
  }

  if (opts.searchTerm) {
    const q = opts.searchTerm.toLowerCase().trim()
    // Codes are stored without a space ("CSCI2113"); GW writes "CSCI 2113".
    const qCode = q.replace(/\s+/g, "")
    const codeHit = (m: AllModule) => m.code.toLowerCase().includes(qCode)
    if (CODE_QUERY_RE.test(q)) {
      const codeMatches = filtered.filter(codeHit)
      const titleMatches = filtered.filter(
        (m) => !codeHit(m) && m.title.toLowerCase().includes(q)
      )
      filtered = [...codeMatches, ...titleMatches]
    } else {
      filtered = filtered.filter(
        (m) => m.title.toLowerCase().includes(q) || codeHit(m)
      )
    }
  }

  return filtered
}
