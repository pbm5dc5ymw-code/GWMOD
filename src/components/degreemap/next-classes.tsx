"use client"

import { useLayoutEffect, useMemo, useRef, useState } from "react"
import { ChevronDown } from "lucide-react"

import type { AllModule } from "@/types/mods"
import { chainOf, planAhead, type PlanNode } from "@/lib/next-classes"
import { blockClasses, type Block } from "@/lib/programs"
import { cn } from "@/lib/utils"
import { usePrerequisiteGraph } from "@/hooks/use-prerequisite-graph"
import { cardVariants } from "@/components/ui/card"
import { SectionHeading } from "@/components/header"
import { ClassList, TERM } from "@/components/degreemap/class-list"

const termsLabel = (step: number) =>
  step === 0 ? "Ready now" : `After ${step} ${step === 1 ? "term" : "terms"}`

/** Codes on one line: "ECON1011 or HONR2043". */
const either = (codes: string[]) => codes.join(" or ")

interface Edge {
  id: string
  from: string
  /** The classes it leads to: one, or all of a folded box. */
  to: string[]
  d: string
}

/** Classes with the same prerequisite and nothing after them fold from here. */
const GROUP = 4

/**
 * The flow chart: one column per term, each class in the first term it could be
 * taken, arrows from a class to what it opens up.
 */
function FlowChart({
  columns,
  plan,
  titleOf,
  selected,
  onSelect
}: {
  columns: PlanNode[][]
  plan: Map<string, PlanNode>
  titleOf: (code: string) => string | undefined
  selected: string | null
  onSelect: (code: string | null) => void
}) {
  const box = useRef<HTMLDivElement>(null)
  const nodes = useRef(new Map<string, HTMLButtonElement>())
  const [edges, setEdges] = useState<Edge[]>([])
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [open, setOpen] = useState<Set<string>>(new Set())
  const chain = useMemo(
    () => (selected ? chainOf(selected, plan) : null),
    [selected, plan]
  )

  // One prerequisite often opens dozens of classes with nothing after them
  // (IAFF1005 opens most upper-level IAFF). Those fold into one box per
  // column and prerequisite, opened on request.
  const items = useMemo(() => {
    const needed = new Set(columns.flat().flatMap((n) => n.needs))
    return columns.map((col) => {
      const ends = new Map<string, PlanNode[]>()
      for (const n of col)
        if (!needed.has(n.code) && n.needs.length) {
          const key = `group:${col[0]?.step}:${n.needs.join("+")}`
          ends.set(key, [...(ends.get(key) ?? []), n])
        }
      const out: ({ node: PlanNode } | { key: string; group: PlanNode[] })[] =
        []
      const placed = new Set<string>()
      for (const n of col) {
        const entry = [...ends].find(
          ([, g]) => g.length >= GROUP && g.includes(n)
        )
        if (!entry) out.push({ node: n })
        else if (!placed.has(entry[0])) {
          placed.add(entry[0])
          out.push({ key: entry[0], group: entry[1] })
        }
      }
      return out
    })
  }, [columns])

  // Where an arrow ends: the class, or the folded box it is in.
  const anchor = useMemo(() => {
    const m = new Map<string, string>()
    for (const col of items)
      for (const it of col)
        if ("group" in it && !open.has(it.key))
          for (const n of it.group) m.set(n.code, it.key)
    return m
  }, [items, open])

  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const draw = () => {
      const origin = el.getBoundingClientRect()
      const out = new Map<string, Edge>()
      for (const col of columns)
        for (const node of col)
          for (const from of node.needs) {
            const to = anchor.get(node.code) ?? node.code
            const id = `${from}>${to}`
            const seen = out.get(id)
            if (seen) {
              seen.to.push(node.code)
              continue
            }
            const a = nodes.current.get(from)?.getBoundingClientRect()
            const b = nodes.current.get(to)?.getBoundingClientRect()
            if (!a || !b) continue
            const x1 = a.right - origin.left
            const y1 = a.top + a.height / 2 - origin.top
            const x2 = b.left - origin.left
            const y2 = b.top + b.height / 2 - origin.top
            const bend = Math.max(24, (x2 - x1) / 2)
            out.set(id, {
              id,
              from,
              to: [node.code],
              d: `M${x1},${y1} C${x1 + bend},${y1} ${x2 - bend},${y2} ${x2},${y2}`
            })
          }
      setEdges([...out.values()])
      setSize({ w: el.scrollWidth, h: el.scrollHeight })
    }
    draw()
    const ro = new ResizeObserver(draw)
    ro.observe(el)
    return () => ro.disconnect()
  }, [columns, anchor])

  const lit = (e: Edge) =>
    !!chain && chain.has(e.from) && e.to.some((c) => chain.has(c))
  const keep = (key: string) => (el: HTMLButtonElement | null) => {
    if (el) nodes.current.set(key, el)
    else nodes.current.delete(key)
  }
  const toggle = (key: string) => {
    const next = new Set(open)
    if (next.has(key)) next.delete(key)
    else next.add(key)
    setOpen(next)
  }

  const nodeButton = (node: PlanNode) => {
    const on = selected === node.code
    return (
      <button
        key={node.code}
        ref={keep(node.code)}
        type="button"
        aria-pressed={on}
        onClick={() => onSelect(on ? null : node.code)}
        className={cn(
          "flex flex-col gap-0.5 rounded-lg px-3 py-2 text-left transition-colors",
          node.counts
            ? "bg-primary-subtle hover:bg-accent"
            : "bg-background hover:bg-accent",
          chain?.has(node.code) && "ring-primary ring-2",
          on && "ring-[3px]"
        )}>
        <span
          className={cn(
            "font-mono text-xs",
            node.counts ? "text-primary" : "text-muted-foreground"
          )}>
          {node.code}
        </span>
        <span className="line-clamp-2 text-xs font-medium">
          {titleOf(node.code)}
        </span>
      </button>
    )
  }

  return (
    <div className="overflow-x-auto">
      <div ref={box} className="relative flex w-max gap-12 p-1">
        <svg
          aria-hidden
          width={size.w}
          height={size.h}
          className="pointer-events-none absolute inset-0 overflow-visible">
          {/* Lit arrows last, so they draw over the rest. */}
          {[...edges]
            .sort((a, b) => Number(lit(a)) - Number(lit(b)))
            .map((e) => (
              <path
                key={e.id}
                d={e.d}
                fill="none"
                strokeWidth={lit(e) ? 2.5 : 1.5}
                className={cn(
                  "stroke-current",
                  lit(e) ? "text-primary" : "text-muted-foreground"
                )}
              />
            ))}
        </svg>
        {items.map((col, i) => (
          <div key={i} className="relative flex w-48 flex-col gap-2">
            <p className="text-muted-foreground pb-1 text-xs font-medium">
              {termsLabel(columns[i][0]?.step ?? i)}
            </p>
            {col.map((it) => {
              if ("node" in it) return nodeButton(it.node)
              const shown = open.has(it.key)
              const litGroup = it.group.some((n) => chain?.has(n.code))
              return (
                <div key={it.key} className="flex flex-col gap-2">
                  <button
                    ref={shown ? undefined : keep(it.key)}
                    type="button"
                    aria-expanded={shown}
                    onClick={() => toggle(it.key)}
                    className={cn(
                      "bg-primary-subtle hover:bg-accent flex items-center gap-2 rounded-lg px-3 py-2 text-left transition-colors",
                      !shown && litGroup && "ring-primary ring-2"
                    )}>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="text-sm font-semibold">
                        {it.group.length} classes
                      </span>
                      <span className="text-muted-foreground text-xs">
                        {shown
                          ? "Hide them"
                          : "Open after " + it.group[0].needs.join(" and ")}
                      </span>
                    </span>
                    <ChevronDown
                      className={cn(
                        "text-muted-foreground size-4 shrink-0 transition-transform",
                        shown && "rotate-180"
                      )}
                    />
                  </button>
                  {shown && it.group.map(nodeButton)}
                </div>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}

/**
 * "What can I take next?": every class that counts toward your programs and
 * still has prerequisites to go, laid out by the first term you could take it.
 */
export function NextClasses({
  blocks,
  modules,
  taken
}: {
  blocks: Block[]
  modules: AllModule[]
  taken: string[]
}) {
  const graph = usePrerequisiteGraph()
  const firstMajor = blocks.find((b) => b.kind === "major")?.id ?? "all"
  const [focus, setFocus] = useState<string | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const current =
    focus && (focus === "all" || blocks.some((b) => b.id === focus))
      ? focus
      : firstMajor

  const byCode = useMemo(
    () => new Map(modules.map((m) => [m.code, m])),
    [modules]
  )

  // Which programs each class counts toward, for the programs in view.
  const countsFor = useMemo(() => {
    const out = new Map<string, string[]>()
    for (const b of blocks) {
      if (current !== "all" && b.id !== current) continue
      for (const m of blockClasses(b, modules))
        out.set(m.code, [...(out.get(m.code) ?? []), b.name])
    }
    return out
  }, [blocks, modules, current])

  const { plan, columns, ready } = useMemo(() => {
    if (!graph)
      return { plan: new Map<string, PlanNode>(), columns: [], ready: [] }
    const plan = planAhead(countsFor.keys(), taken, graph)
    // The chart: classes with prerequisites still to take, and the chains
    // that lead to them.
    const shown = new Set<string>()
    const climb = (code: string) => {
      if (shown.has(code)) return
      shown.add(code)
      plan.get(code)?.needs.forEach(climb)
    }
    for (const n of plan.values()) if (n.step > 0) climb(n.code)
    const nodes = [...shown].map((c) => plan.get(c)!).filter(Boolean)
    const depth = Math.max(-1, ...nodes.map((n) => n.step)) + 1
    const columns: PlanNode[][] = Array.from({ length: depth }, () => [])
    for (const n of nodes) columns[n.step].push(n)

    // Order each column by where the classes it needs sit, so arrows cross
    // less; then the first column by where the classes it opens sit.
    const row = new Map<string, number>()
    const place = (col: PlanNode[]) => col.forEach((n, i) => row.set(n.code, i))
    const mean = (xs: number[]) =>
      xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : Infinity
    columns[0]?.sort((a, b) => a.code.localeCompare(b.code))
    if (columns[0]) place(columns[0])
    for (let i = 1; i < depth; i++) {
      const at = (n: PlanNode) =>
        mean(n.needs.filter((c) => row.has(c)).map((c) => row.get(c)!))
      columns[i].sort((a, b) => at(a) - at(b) || a.code.localeCompare(b.code))
      place(columns[i])
    }
    if (columns[0] && depth > 1) {
      const opens = (n: PlanNode) =>
        mean(
          nodes
            .filter((x) => x.needs.includes(n.code))
            .map((x) => row.get(x.code)!)
        )
      columns[0].sort(
        (a, b) => opens(a) - opens(b) || a.code.localeCompare(b.code)
      )
    }

    const ready = [...plan.values()]
      .filter((n) => n.step === 0 && n.counts && !shown.has(n.code))
      .map((n) => byCode.get(n.code))
      .filter((m): m is AllModule => !!m)
      .sort(
        (a, b) =>
          Number(b.isCurrentSemester !== false) -
            Number(a.isCurrentSemester !== false) ||
          a.code.localeCompare(b.code)
      )
    return { plan, columns, ready }
  }, [graph, countsFor, taken, byCode])

  const node = selected ? plan.get(selected) : undefined
  const opens = node
    ? [...plan.values()].filter((n) => n.needs.includes(node.code))
    : []
  const nodeModule = node && byCode.get(node.code)

  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <SectionHeading>What can I take next?</SectionHeading>
        <p className="text-muted-foreground max-w-2xl text-sm text-pretty">
          Each column is a term. A class sits in the first term you could take
          it, if you take the classes before it in order. Arrows run from a
          class to what it opens up. Select a class to follow its path.
        </p>
      </div>

      {blocks.length > 1 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Show">
          {[{ id: "all", name: "All programs" }, ...blocks].map((b) => (
            <button
              key={b.id}
              type="button"
              aria-pressed={current === b.id}
              onClick={() => {
                setFocus(b.id)
                setSelected(null)
              }}
              className={cn(
                "rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
                current === b.id
                  ? "bg-primary-subtle text-primary"
                  : "bg-muted hover:bg-accent"
              )}>
              {b.name}
            </button>
          ))}
        </div>
      )}

      {!graph ? (
        <p className="text-muted-foreground text-sm">
          Loading prerequisites...
        </p>
      ) : columns.length ? (
        <div className="bg-muted space-y-4 rounded-2xl p-4">
          <FlowChart
            columns={columns}
            plan={plan}
            titleOf={(c) => byCode.get(c)?.title ?? graph[c]?.title}
            selected={selected}
            onSelect={setSelected}
          />
          <div className="text-muted-foreground flex flex-wrap gap-x-5 gap-y-2 text-xs">
            <span className="flex items-center gap-1.5">
              <span className="bg-primary-subtle size-3 rounded-sm" />
              Counts toward your programs
            </span>
            <span className="flex items-center gap-1.5">
              <span className="bg-background size-3 rounded-sm" />
              Needed first only
            </span>
          </div>
        </div>
      ) : (
        <p className="text-muted-foreground text-sm">
          Nothing here has prerequisites left to take.
        </p>
      )}

      {node && (
        <div className={cn(cardVariants(), "space-y-3 p-4")}>
          <div className="space-y-1.5 text-sm">
            <h3 className="font-semibold">
              {node.code}
              <span className="font-normal">
                {" "}
                {nodeModule?.title ?? graph?.[node.code]?.title}
              </span>
            </h3>
            <p>
              <span className="font-medium">{termsLabel(node.step)}</span>
              {node.step > 0 && ", if you take the classes before it in order"}
            </p>
            {node.needs.length > 0 && (
              <p>
                Take first:{" "}
                {node.needs
                  .map((c) =>
                    node.instead[c]?.length
                      ? `${c} (or ${either(node.instead[c])})`
                      : c
                  )
                  .join(", ")}
              </p>
            )}
            <p>
              {countsFor.get(node.code)
                ? `Counts toward: ${countsFor.get(node.code)!.join(", ")}`
                : "Does not count toward your programs, but is needed first."}
            </p>
            {opens.length > 0 && (
              <p>Opens up: {opens.map((n) => n.code).join(", ")}</p>
            )}
          </div>
          {nodeModule && <ClassList classes={[nodeModule]} />}
        </div>
      )}

      {graph && ready.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold">
            Also ready now, with nothing after them
          </h3>
          <p className="text-muted-foreground text-xs">
            Classes that count toward{" "}
            {current === "all" ? "your programs" : "this program"} and have no
            prerequisites left. The ones offered in {TERM} come first.
          </p>
          <ClassList classes={ready} />
        </div>
      )}

      <p className="text-muted-foreground text-xs text-pretty">
        Prerequisites are read from the Bulletin. Some classes also need a
        placement test, a minimum grade or permission, so check with your
        advisor before you plan around them.
      </p>
    </section>
  )
}
