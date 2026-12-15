import type { AllModule } from "@/types/mods"
import { meets, type Requirement } from "@/lib/degreemap"
import { planAhead, type Graph } from "@/lib/next-classes"
import {
  ESIA_SHARED_LIMIT,
  programBlock,
  sharing,
  type Block,
  type Program,
  type ShareRule
} from "@/lib/programs"

/**
 * The fewest classes that finish every requirement in view: classes that count
 * for several requirements first, prerequisites included, each class counting
 * at most once per program and across programs only where the Bulletin allows
 * it. A greedy pick, so close to the fewest, not proven so.
 */

export interface Fill {
  block: number
  req: Requirement
}

export interface Pick {
  code: string
  /** Requirements it counts toward, at most one per program. */
  fills: Fill[]
  /** Classes in the plan it is a prerequisite for. */
  before: string[]
  /** The loosest rule it relies on to count twice, if it does. */
  shared: ShareRule | null
  /** Terms of prerequisites before it: 0 means it can be taken now. */
  step: number
}

export interface Need {
  block: number
  req: Requirement
  left: number
}

/** Where one requirement stands. */
export interface Row {
  block: number
  req: Requirement
  /** Classes it needs in all (credits as 3-credit classes). */
  total: number
  /** Classes still needed after those taken. */
  left: number
  /** Taken classes counted toward it (Bulletin programs only). */
  taken: string[]
  /** An alternative not chosen (another language or region). */
  skipped: boolean
  /** Classes the plan takes for it. */
  picks: string[]
}

export interface LeastPlan {
  picks: Pick[]
  /** Requirements no class in the schedule could finish. */
  unmet: Need[]
  /** Every requirement in view, in block order. */
  rows: Row[]
}

/** Classes left for a requirement: credits as 3-credit classes. */
const size = (r: Requirement) =>
  r.unit === "credit" ? Math.ceil(r.count / 3) : r.count

/** Exact course codes a requirement lists, or null for an open one. */
function exactCodes(r: Requirement) {
  if (r.attributes.length || !r.courses.length) return null
  const out: string[] = []
  for (const p of r.courses) {
    if (!p.subject || !/^\d{4}[A-Z]?$/.test(p.number)) return null
    out.push(`${p.subject}${p.number}`)
  }
  return out
}

/**
 * Each block's requirements as needs, less classes already taken (Bulletin
 * programs only: an audit's requirements are already what is left), keeping
 * only the cheapest option of each set of alternatives.
 */
function assess(
  blocks: Block[],
  done: Set<string>,
  attrsOf: (code: string) => readonly string[]
): Row[] {
  const out: Row[] = []
  blocks.forEach((block, b) => {
    const used = new Set<string>()
    const needs = block.requirements.map((req) => {
      const total = size(req)
      let left = total
      const taken: string[] = []
      if (block.source !== "audit")
        for (const code of done) {
          if (left <= 0) break
          if (!used.has(code) && meets(req, code, attrsOf(code))) {
            used.add(code)
            taken.push(code)
            left--
          }
        }
      return { block: b, req, total, left, taken, skipped: false, picks: [] }
    })
    // Alternatives: keep the option with the fewest classes left.
    const best = new Map<string, string>()
    const cost = new Map<string, number>()
    for (const n of needs) {
      if (!n.req.alt) continue
      const key = `${n.req.alt}:${n.req.option}`
      cost.set(key, (cost.get(key) ?? 0) + n.left)
    }
    // Ties go to the option the program is named for (Asia for Asian
    // Studies), then the first listed.
    const named = (option: string) =>
      Number(
        block.name.toLowerCase().includes(option.toLowerCase().slice(0, 4))
      )
    for (const [key, c] of cost) {
      const [alt, option] = key.split(":")
      const cur = best.get(alt)
      const curCost = cur === undefined ? Infinity : cost.get(`${alt}:${cur}`)!
      if (c < curCost || (c === curCost && named(option) > named(cur!)))
        best.set(alt, option)
    }
    for (const n of needs) {
      n.skipped = !!n.req.alt && best.get(n.req.alt) !== n.req.option
      out.push(n)
    }
  })
  return out
}

export const subjectOf = (code: string) => /^[A-Z]+/.exec(code)?.[0] ?? ""

/**
 * Subjects you already study, with how many of your classes are in each and one
 * more for each program requirement that names it. A wide requirement ("any
 * class with attribute ESRM") is filled from these first, so the plan and its
 * examples stay in your fields rather than in any subject that happens to
 * qualify.
 */
export function familiarSubjects(
  blocks: Block[],
  taken: Iterable<string>
): Map<string, number> {
  const out = new Map<string, number>()
  const add = (s: string | null) => {
    if (s) out.set(s, (out.get(s) ?? 0) + 1)
  }
  for (const c of new Set(taken)) add(subjectOf(c))
  for (const b of blocks)
    for (const r of b.requirements)
      for (const s of new Set(r.courses.map((p) => p.subject))) add(s)
  return out
}

/** The requirements still to finish: not done, not a skipped alternative. */
function needsOf(
  blocks: Block[],
  done: Set<string>,
  attrsOf: (code: string) => readonly string[]
): Need[] {
  return assess(blocks, done, attrsOf)
    .filter((r) => !r.skipped && r.left > 0)
    .map(({ block, req, left }) => ({ block, req, left }))
}

const ORDER: ShareRule[] = ["both", "limited", "ask"]

export function leastClasses(
  blocks: Block[],
  modules: AllModule[],
  taken: Iterable<string>,
  graph: Graph | null
): LeastPlan {
  const done = new Set(taken)
  const byCode = new Map(modules.map((m) => [m.code, m]))
  const attrsOf = (code: string) => byCode.get(code)?.attributes ?? []
  const rows = assess(blocks, done, attrsOf)
  const needs: Need[] = rows
    .filter((r) => !r.skipped && r.left > 0)
    .map(({ block, req, left }) => ({ block, req, left }))

  // Candidates and the needs each could fill.
  const fillable = new Map<string, number[]>()
  const addCandidate = (code: string, i: number) => {
    if (done.has(code)) return
    const list = fillable.get(code) ?? []
    list.push(i)
    fillable.set(code, list)
  }
  needs.forEach((n, i) => {
    const codes = exactCodes(n.req)
    if (codes) {
      for (const c of codes) if (byCode.has(c)) addCandidate(c, i)
    } else
      for (const m of modules)
        if (meets(n.req, m.code, m.attributes)) addCandidate(m.code, i)
  })

  const plan = graph
    ? planAhead(fillable.keys(), done, graph)
    : new Map<string, never>()
  const chains = new Map<string, string[]>()
  const upchain = (code: string) => {
    const known = chains.get(code)
    if (known) return known
    const out: string[] = []
    const stack = [code]
    while (stack.length)
      for (const p of plan.get(stack.pop()!)?.needs ?? [])
        if (!out.includes(p)) {
          out.push(p)
          stack.push(p)
        }
    chains.set(code, out)
    return out
  }

  const picked = new Map<string, Pick>()
  const limitedUsed = new Map<string, number>()
  const pairKey = (a: number, b: number) => (a < b ? `${a}|${b}` : `${b}|${a}`)

  // The needs a class would fill now: one per block, and in a second block
  // only where the Bulletin's rule lets it count twice.
  function fills(code: string) {
    const chosen: number[] = []
    let loosest: ShareRule | null = null
    for (const i of fillable.get(code) ?? []) {
      const n = needs[i]
      if (n.left <= 0 || chosen.some((j) => needs[j].block === n.block))
        continue
      let ok = true
      let rule: ShareRule | null = null
      for (const j of chosen) {
        const r = sharing(blocks[needs[j].block], blocks[n.block], code).rule
        const key = pairKey(needs[j].block, n.block)
        if (
          r === "one" ||
          (r === "limited" && (limitedUsed.get(key) ?? 0) >= ESIA_SHARED_LIMIT)
        )
          ok = false
        else if (!rule || ORDER.indexOf(r) > ORDER.indexOf(rule)) rule = r
      }
      if (!ok) continue
      chosen.push(i)
      if (rule && (!loosest || ORDER.indexOf(rule) > ORDER.indexOf(loosest)))
        loosest = rule
    }
    return { chosen, loosest }
  }

  function take(code: string, before: string[]) {
    const have = picked.get(code)
    if (have) {
      for (const b of before) if (!have.before.includes(b)) have.before.push(b)
      return
    }
    const { chosen, loosest } = fills(code)
    for (const i of chosen) needs[i].left--
    for (let x = 0; x < chosen.length; x++)
      for (let y = x + 1; y < chosen.length; y++) {
        const a = needs[chosen[x]].block
        const b = needs[chosen[y]].block
        if (sharing(blocks[a], blocks[b], code).rule === "limited") {
          const key = pairKey(a, b)
          limitedUsed.set(key, (limitedUsed.get(key) ?? 0) + 1)
        }
      }
    picked.set(code, {
      code,
      fills: chosen.map((i) => ({ block: needs[i].block, req: needs[i].req })),
      before: [...before],
      shared: chosen.length > 1 ? loosest : null,
      step: 0
    })
  }

  const offered = (code: string) =>
    byCode.get(code)?.isCurrentSemester !== false ? 1 : 0
  const known = familiarSubjects(blocks, done)
  for (;;) {
    let best: string | null = null
    let bestScore = 0
    let bestTie = [0, 0, 0, 0]
    for (const code of fillable.keys()) {
      if (picked.has(code)) continue
      const gain = fills(code).chosen.length
      if (!gain) continue
      const extra = upchain(code).filter((c) => !picked.has(c)).length
      const score = gain / (1 + extra)
      // Ties: a class open to everyone (not honors), in a subject you
      // already study, offered this term, with fewer prerequisites.
      const tie = [
        Number(!code.startsWith("HONR")),
        known.get(subjectOf(code)) ?? 0,
        offered(code),
        -extra
      ]
      const k = tie.findIndex((v, i) => v !== bestTie[i])
      if (
        score > bestScore ||
        (score === bestScore && k >= 0 && tie[k] > bestTie[k])
      ) {
        best = code
        bestScore = score
        bestTie = tie
      }
    }
    if (!best) break
    // Prerequisites first, deepest first, so each can fill needs too.
    const chain = [...upchain(best)].reverse()
    for (const c of chain)
      take(
        c,
        [best, ...chain].filter((x) => plan.get(x)?.needs.includes(c))
      )
    take(best, [])
  }

  // When each class can be taken, within the plan.
  if (graph) {
    const steps = planAhead(picked.keys(), done, graph)
    for (const p of picked.values()) p.step = steps.get(p.code)?.step ?? 0
  }
  const picks = [...picked.values()].sort(
    (a, b) => a.step - b.step || a.code.localeCompare(b.code)
  )
  for (const p of picks)
    for (const f of p.fills)
      rows
        .find((r) => r.block === f.block && r.req === f.req)
        ?.picks.push(p.code)
  return { picks, unmet: needs.filter((n) => n.left > 0), rows }
}

/**
 * About how many more classes a program would take on top of what you have
 * taken and plan to take: its listed classes and their prerequisites, or, for a
 * minor whose total credits the Bulletin states, the classes still short of
 * that total if more. Classes in the minor's own subject count toward its
 * electives.
 */
export function extraFor(
  program: Program,
  modules: AllModule[],
  have: Iterable<string>,
  graph: Graph | null
) {
  const done = new Set(have)
  const block = programBlock(program)
  const { picks, unmet } = leastClasses([block], modules, done, graph)
  const listed = new Set(
    program.sections.flatMap((s) => s.courses.map(([a, b]) => a + b))
  )
  const bySubject = new Map<string, number>()
  for (const code of listed) {
    const subj = code.match(/^[A-Z]+/)![0]
    bySubject.set(subj, (bySubject.get(subj) ?? 0) + 1)
  }
  const common = [...bySubject].filter(([, n]) => n >= 2)
  const main = (common.length ? common : [...bySubject]).map(([subj]) => subj)
  // Prerequisite courses (a language's first two years) come before the
  // program's own credits and do not count toward them.
  const before = new Set(
    program.sections
      .filter((s) => /prerequisite/i.test(s.title))
      .flatMap((s) => s.courses.map(([a, b]) => a + b))
  )
  const counts = (code: string) =>
    !before.has(code) &&
    (listed.has(code) ||
      main.some((subj) => new RegExp(`^${subj}[2-4]\\d{3}`).test(code)))
  const applied = [...done].filter(counts).length
  const fromSections = picks.length + unmet.reduce((s, n) => s + n.left, 0)
  // GW minors are 15 to 24 credits: without a stated total, assume 18.
  // Majors are rarely read whole from the Bulletin: assume at least 12
  // classes (36 credits, the low end at GW).
  const listedSize = needsOf([block], new Set<string>(), () => [])
    .filter((n) => !/prerequisite/i.test(n.req.title))
    .reduce((s, n) => s + n.left, 0)
  const minorCredits =
    program.credits && program.credits >= 12 ? program.credits : null
  const total =
    program.kind === "minor"
      ? Math.ceil((minorCredits ?? 18) / 3)
      : Math.max(listedSize, 12)
  const stated =
    program.kind === "minor" ? minorCredits !== null : listedSize >= 12
  const fromTotal = Math.max(0, total - applied)
  return {
    extra: Math.max(fromSections, fromTotal),
    applied: Math.min(applied, total),
    total,
    /** False where the total is assumed, not read from the Bulletin. */
    stated
  }
}

/**
 * For each class in the plan, the other classes that would fill the same slot:
 * they meet every requirement it counts toward (and may count twice the same
 * way), stand in for it as a prerequisite where it is one, and need nothing you
 * have not taken or planned. Offered this term first.
 */
export function slotOptions(
  blocks: Block[],
  plan: LeastPlan,
  modules: AllModule[],
  taken: Iterable<string>,
  graph: Graph | null
): Map<string, string[]> {
  const done = new Set(taken)
  const known = familiarSubjects(blocks, done)
  const planned = new Set(plan.picks.map((p) => p.code))
  const have = new Set([...done, ...planned])
  const byCode = new Map(modules.map((m) => [m.code, m]))
  const groupsOf = (code: string) => {
    const n = graph?.[code]
    return n ? (n.groups ?? n.requires.map((c) => [c])) : []
  }
  // Its own prerequisites are met by what you have or plan.
  // Not counting the class it would replace.
  const ready = (code: string, instead: string) =>
    groupsOf(code).every((g) => g.some((c) => c !== instead && have.has(c)))

  const out = new Map<string, string[]>()
  for (const p of plan.picks) {
    // Where it is a prerequisite, the group it fills for each later class.
    const groups = p.before.map(
      (b) => groupsOf(b).find((g) => g.includes(p.code)) ?? [p.code]
    )
    let pool: string[]
    if (p.fills.length)
      pool = modules
        .filter((m) => p.fills.every((f) => meets(f.req, m.code, m.attributes)))
        .map((m) => m.code)
    else pool = [...new Set(groups.flat())].filter((c) => byCode.has(c))
    const alts = pool.filter((c) => {
      if (c === p.code || done.has(c) || planned.has(c)) return false
      if (!groups.every((g) => g.includes(c))) return false
      for (let x = 0; x < p.fills.length; x++)
        for (let y = x + 1; y < p.fills.length; y++) {
          const rule = sharing(
            blocks[p.fills[x].block],
            blocks[p.fills[y].block],
            c
          ).rule
          // Not one that may not count twice, or that would use up one of
          // the limited shared classes the plan did not.
          if (rule === "one" || (rule === "limited" && p.shared !== "limited"))
            return false
        }
      return ready(c, p.code)
    })
    alts.sort(
      (a, b) =>
        (known.get(subjectOf(b)) ?? 0) - (known.get(subjectOf(a)) ?? 0) ||
        Number(byCode.get(b)?.isCurrentSemester !== false) -
          Number(byCode.get(a)?.isCurrentSemester !== false) ||
        a.localeCompare(b)
    )
    out.set(p.code, alts)
  }
  return out
}

/**
 * Picks that hang together through prerequisites, each group in the order it
 * must be taken: single classes, and chains such as STAT 1051 then GEOG 3105
 * then GEOG 3107.
 */
export function groupPicks(
  picks: Pick[],
  /** Whether `p` must still come before `later`; by default, as planned. */
  needed: (p: Pick, later: string) => boolean = () => true
): Pick[][] {
  const index = new Map(picks.map((p, i) => [p.code, i]))
  const parent = picks.map((_, i) => i)
  const find = (i: number): number =>
    parent[i] === i ? i : (parent[i] = find(parent[i]))
  picks.forEach((p, i) => {
    for (const b of p.before) {
      const j = index.get(b)
      if (j !== undefined && needed(p, b)) parent[find(i)] = find(j)
    }
  })
  const groups = new Map<number, Pick[]>()
  picks.forEach((p, i) => {
    const root = find(i)
    groups.set(root, [...(groups.get(root) ?? []), p])
  })
  const out = [...groups.values()].map((g) =>
    [...g].sort((a, b) => a.step - b.step)
  )
  // Classes that cover the most requirements first, then chains, then the rest.
  const covers = (g: Pick[]) => Math.max(...g.map((p) => p.fills.length))
  return out.sort(
    (a, b) =>
      Number(covers(b) > 1) - Number(covers(a) > 1) ||
      Number(b.length > 1) - Number(a.length > 1)
  )
}

/** Rules from most to least permissive, for picking the best a pair allows. */
const RULE_ORDER: ShareRule[] = ["both", "limited", "ask", "one"]

/** Two open requirements, in different programs, that one class can cover. */
export interface ReqOverlap {
  a: Row
  b: Row
  /** The most permissive rule any shared class gets, and why. */
  rule: ShareRule
  why: string
  /** Classes that cover both under that rule: offered, familiar first. */
  classes: string[]
  /** The class the plan already takes for both, if any. */
  inPlan: string | null
}

/**
 * Every pair of open requirements in different programs that a single class
 * could cover, with whether the Bulletin lets it count twice. Pairs the plan
 * already uses come first, then by how freely they may count twice.
 */
export function requirementOverlaps(
  blocks: Block[],
  plan: LeastPlan,
  modules: AllModule[],
  taken: Iterable<string>
): ReqOverlap[] {
  const done = new Set(taken)
  const known = familiarSubjects(blocks, done)
  const open = plan.rows.filter((r) => !r.skipped && r.left > 0)
  const fits = open.map(
    (r) =>
      new Set(
        modules
          .filter(
            (m) => !done.has(m.code) && meets(r.req, m.code, m.attributes)
          )
          .map((m) => m.code)
      )
  )
  const byCode = new Map(modules.map((m) => [m.code, m]))
  const same = (f: Fill, r: Row) =>
    f.block === r.block && f.req.title === r.req.title
  const out: ReqOverlap[] = []
  for (let i = 0; i < open.length; i++)
    for (let j = i + 1; j < open.length; j++) {
      const a = open[i]
      const b = open[j]
      if (a.block === b.block) continue
      const shared = [...fits[i]].filter((c) => fits[j].has(c))
      if (!shared.length) continue
      const rules = new Map<ShareRule, { why: string; codes: string[] }>()
      for (const c of shared) {
        const s = sharing(blocks[a.block], blocks[b.block], c)
        const g = rules.get(s.rule) ?? { why: s.why, codes: [] }
        g.codes.push(c)
        rules.set(s.rule, g)
      }
      const rule = RULE_ORDER.find((r) => rules.has(r))!
      const { why, codes } = rules.get(rule)!
      codes.sort(
        (x, y) =>
          Number(byCode.get(y)?.isCurrentSemester !== false) -
            Number(byCode.get(x)?.isCurrentSemester !== false) ||
          (known.get(subjectOf(y)) ?? 0) - (known.get(subjectOf(x)) ?? 0) ||
          x.localeCompare(y)
      )
      const pick = plan.picks.find(
        (p) =>
          p.fills.some((f) => same(f, a)) && p.fills.some((f) => same(f, b))
      )
      out.push({ a, b, rule, why, classes: codes, inPlan: pick?.code ?? null })
    }
  return out.sort(
    (x, y) =>
      Number(!!y.inPlan) - Number(!!x.inPlan) ||
      RULE_ORDER.indexOf(x.rule) - RULE_ORDER.indexOf(y.rule) ||
      y.classes.length - x.classes.length
  )
}
