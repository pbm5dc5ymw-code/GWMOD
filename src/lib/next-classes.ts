import type { DbPrerequisiteNode } from "@/lib/server/db/types"

/**
 * When each class you still want becomes possible, given what you have taken
 * and the prerequisite graph: now, after one term, after two, and so on.
 */

export type Graph = Record<string, DbPrerequisiteNode>

export interface PlanNode {
  code: string
  /** Terms of prerequisites still to take first: 0 means ready now. */
  step: number
  /** Counts toward one of your programs; false for prerequisites only. */
  counts: boolean
  /** The untaken prerequisites picked for it, one per group it still needs. */
  needs: string[]
  /** Other classes that would do instead, per picked prerequisite. */
  instead: Record<string, string[]>
}

const subject = (code: string) => code.match(/^[A-Z]+/)?.[0] ?? ""

function groupsOf(code: string, graph: Graph) {
  const n = graph[code]
  if (!n) return []
  return (n.groups ?? n.requires.map((c) => [c]))
    .map((g) => g.filter(Boolean))
    .filter((g) => g.length > 0)
}

/**
 * Plan every `wanted` class, plus the prerequisites on the way to it. A class
 * with a group no taken or plannable class can meet (a loop in the graph) is
 * left out.
 */
export function planAhead(
  wanted: Iterable<string>,
  taken: Iterable<string>,
  graph: Graph
): Map<string, PlanNode> {
  const done = new Set(taken)
  const want = new Set([...wanted].filter((c) => !done.has(c)))
  const steps = new Map<string, number>()
  const visiting = new Set<string>()

  // -1 for taken, Infinity for a loop.
  function step(code: string): number {
    if (done.has(code)) return -1
    const known = steps.get(code)
    if (known !== undefined) return known
    if (visiting.has(code)) return Infinity
    visiting.add(code)
    let s = 0
    for (const g of groupsOf(code, graph))
      s = Math.max(s, Math.min(...g.map(step)) + 1)
    visiting.delete(code)
    steps.set(code, s)
    return s
  }

  // Of a group, the class to take: not an honors-only class if there is
  // another, then one you want anyway, then the soonest (taken first), then
  // one in the same subject, then the lowest number.
  function pick(code: string, group: string[]) {
    const honors = (c: string) => Number(subject(c) === "HONR")
    return [...group].sort(
      (a, b) =>
        honors(a) - honors(b) ||
        Number(want.has(b)) - Number(want.has(a)) ||
        step(a) - step(b) ||
        Number(subject(b) === subject(code)) -
          Number(subject(a) === subject(code)) ||
        a.localeCompare(b)
    )[0]
  }

  const out = new Map<string, PlanNode>()
  function add(code: string) {
    if (out.has(code) || done.has(code)) return
    const s = step(code)
    if (!Number.isFinite(s)) return
    const needs: string[] = []
    const instead: Record<string, string[]> = {}
    for (const g of groupsOf(code, graph)) {
      if (g.some((c) => done.has(c))) continue
      const p = pick(
        code,
        g.filter((c) => Number.isFinite(step(c)))
      )
      needs.push(p)
      instead[p] = g.filter((c) => c !== p)
    }
    const node = { code, step: s, counts: want.has(code), needs, instead }
    out.set(code, node)
    needs.forEach(add)
    // The picked classes, not the soonest ones, set when it can be taken.
    node.step = Math.max(0, ...needs.map((c) => (out.get(c)?.step ?? -1) + 1))
  }
  want.forEach(add)
  return out
}

/** Every class a node leads to or comes from in the plan, itself included. */
export function chainOf(code: string, plan: Map<string, PlanNode>) {
  const chain = new Set([code])
  const up = [code]
  while (up.length)
    for (const n of plan.get(up.pop()!)?.needs ?? [])
      if (!chain.has(n)) {
        chain.add(n)
        up.push(n)
      }
  const down = [code]
  const seen = new Set([code])
  while (down.length) {
    const c = down.pop()!
    for (const node of plan.values())
      if (node.needs.includes(c) && !seen.has(node.code)) {
        seen.add(node.code)
        chain.add(node.code)
        down.push(node.code)
      }
  }
  return chain
}
