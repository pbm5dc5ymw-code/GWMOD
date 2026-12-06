import type { AllModule } from "@/types/mods"
import { meets, type CoursePattern, type Requirement } from "@/lib/degreemap"

/**
 * GW majors, minors and concentrations read from the Bulletin
 * (scraper/gw/gw_programs.py, src/data/api/programs.json), and the overlap
 * between any of them and a DegreeMAP audit's blocks.
 */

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

export function programBlock(p: Program): Block {
  return {
    id: `program:${p.name}`,
    name: p.name,
    source: "program",
    kind: p.kind,
    school: p.school,
    requirements: p.sections.map((s) => ({
      title: s.title,
      block: p.name,
      needed: "",
      count: s.count ?? 1,
      unit: s.unit ?? "class",
      courses: s.courses.map(pattern),
      attributes: [],
      except: []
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
