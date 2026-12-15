import type { AllModule } from "@/types/mods"
import { meets, type CoursePattern, type Requirement } from "@/lib/degreemap"

/**
 * GW majors, minors and concentrations read from the Bulletin
 * (scraper/gw/gw_programs.py, src/data/api/programs.json), and the overlap
 * between any of them and a DegreeMAP audit's blocks.
 */

const LANGUAGE_SUBJECT =
  /^(ARAB|CHIN|FREN|GER|HEBR|ITAL|JAPN|KOR|PERS|PORT|SLAV|SPAN|TURK|HNDI|SWAH|LATN|GREK)$/
const REGIONS = new Set([
  "africa",
  "asia",
  "europe and eurasia",
  "latin america",
  "middle east"
])
const LANGUAGE = {
  test: (code: string) =>
    LANGUAGE_SUBJECT.test(code.match(/^[A-Z]+/)?.[0] ?? "")
}

export type ProgramKind = "major" | "minor" | "concentration"

export interface ProgramSection {
  title: string
  courses: [subject: string, number: string][]
  /** Missing where the Bulletin's wording gave no clear number. */
  count?: number
  unit?: "class" | "credit"
}

export interface Program {
  name: string
  kind: ProgramKind
  /** School code, e.g. "ESIA". */
  school: string
  /** Total credits, where the Bulletin states them (most minors). */
  credits?: number
  sections: ProgramSection[]
}

/** A set of requirements to compare: an audit block, a program or your own. */
export interface Block {
  id: string
  name: string
  source: "audit" | "program" | "custom"
  kind?: ProgramKind
  school?: string
  requirements: Requirement[]
}

let programsPromise: Promise<Program[]> | null = null

/** The Bulletin's programs, loaded the first time they are needed. */
export function loadPrograms(): Promise<Program[]> {
  programsPromise ??= import("@/data/api/programs.json").then(
    (m) => m.default as Program[]
  )
  return programsPromise
}

const pattern = ([subject, number]: [string, string]): CoursePattern => ({
  subject,
  number
})

/** A section's title, tidied: no trailing colon, no table text. */
function sectionTitle(sections: ProgramSection[], i: number): string {
  const t = sections[i].title.replace(/[:.]\s*$/, "").trim()
  // A few titles are read from table text ("Wgss 3136w)").
  if (/\d{4}/.test(t)) return "Other courses"
  // "And the following courses" continues the section before it.
  if (/^and the following/i.test(t) && i > 0)
    return `${sectionTitle(sections, i - 1).replace(/ \(continued\)$/, "")} (continued)`
  return t
}

export function programBlock(p: Program): Block {
  return {
    id: `program:${p.name}`,
    name: p.name,
    source: "program",
    kind: p.kind,
    school: p.school,
    requirements: p.sections.map((s, i) => ({
      title: sectionTitle(p.sections, i),
      block: p.name,
      needed: "",
      count: s.count ?? 1,
      unit: s.unit ?? "class",
      courses: s.courses.map(pattern),
      attributes: [],
      except: [],
      // The Elliott School's regional lists: one region's is needed.
      ...(s.count === undefined && REGIONS.has(s.title.toLowerCase())
        ? { alt: "region", option: s.title }
        : {}),
      // The Bulletin lists every language a program accepts; one will do.
      ...(s.courses.length &&
      s.courses.every(([subj]) => LANGUAGE_SUBJECT.test(subj))
        ? { alt: "language", option: s.courses[0][0] }
        : {})
    }))
  }
}

/** The audit's requirements, one block per DegreeMAP block. */
export function auditBlocks(requirements: Requirement[]): Block[] {
  const byName = new Map<string, Requirement[]>()
  for (const r of requirements) {
    const name = r.block || "DegreeMAP"
    byName.set(name, [...(byName.get(name) ?? []), r])
  }
  return [...byName].map(([name, reqs]) => ({
    id: `audit:${name}`,
    name,
    source: "audit",
    kind: /^minor\b/i.test(name)
      ? "minor"
      : /concentration/i.test(name)
        ? "concentration"
        : /^major\b/i.test(name)
          ? "major"
          : undefined,
    requirements: reqs
  }))
}

/** Classes in `pool` that count toward any of a block's requirements. */
export function blockClasses(block: Block, pool: AllModule[]) {
  return pool.filter((m) =>
    block.requirements.some((r) => meets(r, m.code, m.attributes))
  )
}

/**
 * The school most of a block's classes belong to, for blocks that do not say
 * (audit blocks and your own).
 */
export function likelySchool(classes: AllModule[]) {
  const count = new Map<string, number>()
  for (const m of classes)
    if (m.faculty) count.set(m.faculty, (count.get(m.faculty) ?? 0) + 1)
  return [...count].sort((a, b) => b[1] - a[1])[0]?.[0]
}

export interface Overlap {
  a: number
  b: number
  shared: AllModule[]
}

/** Every pair of blocks with the classes they share, most shared first. */
export function overlaps(classes: AllModule[][]): Overlap[] {
  const out: Overlap[] = []
  const sets = classes.map((list) => new Set(list.map((m) => m.code)))
  for (let a = 0; a < classes.length; a++)
    for (let b = a + 1; b < classes.length; b++)
      out.push({
        a,
        b,
        shared: classes[a].filter((m) => sets[b].has(m.code))
      })
  return out.sort((x, y) => y.shared.length - x.shared.length)
}

/** A section's size in words: "Choose 2", "6 required", "Choose from". */
export function sectionSize(s: ProgramSection) {
  if (s.count === undefined) return "Choose from these"
  if (s.unit === "credit") return `${s.count} credits`
  return s.count >= s.courses.length
    ? `${s.count} required`
    : `Choose ${s.count}`
}

/**
 * "International Affairs" from "Major in International Affairs" or
 * "International Affairs major (BA)".
 */
export function majorField(name: string) {
  return name
    .replace(/^major\s+(in|of)\s+/i, "")
    .replace(/\s+major\b.*$/i, "")
    .trim()
}

/**
 * Majors in view that have Bulletin concentrations but none chosen yet, with
 * the concentrations to pick from.
 */
export function missingConcentrations(blocks: Block[], programs: Program[]) {
  const out: { field: string; options: Program[] }[] = []
  const chosen = blocks.filter((b) => b.kind === "concentration")
  for (const b of blocks) {
    if (b.kind !== "major") continue
    const field = majorField(b.name).toLowerCase()
    if (out.some((o) => o.field.toLowerCase() === field)) continue
    const options = programs.filter(
      (p) =>
        p.kind === "concentration" &&
        p.name.toLowerCase().startsWith(`${field}:`)
    )
    if (!options.length) continue
    // An audit block such as "Concentration in Security Policy" or one added
    // from the list counts as chosen.
    const has = chosen.some(
      (c) =>
        c.source === "audit" || c.name.toLowerCase().startsWith(`${field}:`)
    )
    if (!has) out.push({ field: majorField(b.name), options })
  }
  return out
}

/**
 * "Security Policy" from "International Affairs: Security Policy
 * concentration".
 */
export const concentrationName = (p: Program) =>
  p.name.replace(/^[^:]*:\s*/, "").replace(/\s+concentration$/i, "")

/**
 * Whether a class shared by two programs may count toward both. Only the rules
 * the Bulletin states are applied; everything else is for the student's schools
 * to decide.
 */
export type ShareRule = "both" | "limited" | "one" | "ask"

export interface Sharing {
  rule: ShareRule
  /** Why, in a sentence. */
  why: string
}

/** The Elliott School introductory requirements, the same for every major. */
const ESIA_INTRO = new Set([
  "IAFF1001",
  "IAFF1005",
  "ECON1011",
  "ECON1012",
  "HIST1011",
  "PSC1001",
  "ANTH1002",
  "ANTH1004",
  "GEOG1001",
  "GEOG1003"
])

/** Major classes International Affairs and a regional major may share. */
export const ESIA_SHARED_LIMIT = 5

const isIA = (b: Block) =>
  (b.kind === "major" && /international affairs/i.test(majorField(b.name))) ||
  (b.kind === "concentration" &&
    (/^international affairs:/i.test(b.name) ||
      (b.source === "audit" && b.school === "ESIA")))
const isRegional = (b: Block) =>
  b.kind === "major" && b.school === "ESIA" && !isIA(b)
const isGenEd = (b: Block) => b.source === "audit" && !b.kind

/** The International Affairs concentration a regional major rules out. */
const REGION: Record<string, string> = {
  "asian studies": "Asia",
  "latin american and hemispheric studies": "Latin America",
  "middle east studies": "Middle East",
  "european and eurasian studies": "Europe and Eurasia"
}

export function sharing(a: Block, b: Block, code: string): Sharing {
  const esia = (x: Block) => x.school === "ESIA"
  if ((isGenEd(a) && esia(b)) || (isGenEd(b) && esia(a)))
    return {
      rule: "both",
      why: "General education classes count toward Elliott School majors too."
    }
  const iaPair = (isIA(a) && isRegional(b)) || (isIA(b) && isRegional(a))
  const twoRegional = isRegional(a) && isRegional(b)
  if (iaPair || twoRegional) {
    if (ESIA_INTRO.has(code))
      return {
        rule: "both",
        why: "An Elliott School introductory requirement counts for both majors."
      }
    if (LANGUAGE.test(code))
      return {
        rule: "both",
        why: "Language classes for the proficiency requirement count for both, if the language is approved for the regional major."
      }
    if (iaPair)
      return {
        rule: "limited",
        why: `Only ${ESIA_SHARED_LIMIT} major classes may count for both International Affairs and a regional major.`
      }
  }
  const iaMajorAndConc = isIA(a) && isIA(b) && a.kind !== b.kind
  if (iaMajorAndConc)
    return code.endsWith("W")
      ? {
          rule: "both",
          why: "Writing in the Disciplines classes may count twice within International Affairs."
        }
      : {
          rule: "one",
          why: "Classes may not count twice between International Affairs requirements, except Writing in the Disciplines."
        }
  return {
    rule: "ask",
    why: "The Bulletin leaves this to your schools, so ask your advisor."
  }
}

/** A pairing the Bulletin does not allow, if this is one. */
export function pairConflict(a: Block, b: Block): string | null {
  for (const [major, conc] of [
    [a, b],
    [b, a]
  ]) {
    if (!isRegional(major) || !isIA(conc) || conc.kind !== "concentration")
      continue
    const region = REGION[majorField(major.name).toLowerCase()]
    if (region && concentrationField(conc.name) === region.toLowerCase())
      return `The Bulletin does not allow an International Affairs ${region} concentration with the ${majorField(major.name)} major.`
  }
  return null
}

const concentrationField = (name: string) =>
  name
    .replace(/^[^:]*:\s*/, "")
    .replace(/^concentration\s+in\s+/i, "")
    .replace(/\s+concentration$/i, "")
    .trim()
    .toLowerCase()
