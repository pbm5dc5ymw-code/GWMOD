"use client"

import { useEffect, useId, useMemo, useState } from "react"
import { ChevronDown, Shuffle } from "lucide-react"

import type { AllModule } from "@/types/mods"
import {
  familiarSubjects,
  slotOptions,
  subjectOf,
  type LeastPlan,
  type Pick
} from "@/lib/least-classes"
import { getModuleUrl } from "@/lib/module-url"
import type { Graph } from "@/lib/next-classes"
import type { Block } from "@/lib/programs"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { ClassRow, TERM } from "@/components/degreemap/class-list"
import { SHARED, field } from "@/components/degreemap/planner"

const termLabel = (step: number) =>
  step === 0
    ? "Next term or any time"
    : step === 1
      ? "The term after, at the earliest"
      : `In ${step + 1} terms, at the earliest`

/** Alternatives shown before "Show all". */
const FIRST = 8

/** A number from 0 to 1 for a code and a seed, the same every render. */
function rand(code: string, seed: number) {
  let h = Math.floor(seed * 2 ** 31)
  for (const ch of code) h = Math.imul(h ^ ch.charCodeAt(0), 2654435761)
  return ((h ^ (h >>> 15)) >>> 0) / 2 ** 32
}

/** An example from the slot's classes, picked at random, offered ones first. */
function example(
  p: Pick,
  alts: string[],
  byCode: Map<string, AllModule>,
  known: Map<string, number>,
  seed: number
) {
  const all = [p.code, ...alts].filter((c) => byCode.has(c))
  const offered = all.filter((c) => byCode.get(c)!.isCurrentSemester !== false)
  // Within subjects you already study where there are any.
  const near = offered.filter((c) => known.has(subjectOf(c)))
  const from = near.length
    ? near
    : offered.length
      ? offered
      : all.length
        ? all
        : [p.code]
  return from[Math.floor(rand(p.code, seed) * from.length)]
}

function Slot({
  n,
  pick,
  chosen,
  options,
  blocks,
  byCode,
  onChoose
}: {
  n: number
  pick: Pick
  chosen: string
  options: string[]
  blocks: Block[]
  byCode: Map<string, AllModule>
  onChoose: (code: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [all, setAll] = useState(false)
  const listId = useId()
  const m = byCode.get(chosen)
  // Everything that fills the slot except the one shown.
  const others = [pick.code, ...options].filter((c) => c !== chosen)
  const shown = all ? others : others.slice(0, FIRST)
  const why = [
    ...pick.fills.map((f) => `${f.req.title} (${field(blocks[f.block].name)})`),
    ...(pick.before.length
      ? [`needed first for ${pick.before.join(", ")}`]
      : [])
  ].join(" · ")
  const tag = pick.shared && pick.shared !== "one" ? SHARED[pick.shared] : null

  const details = (
    <span className="flex flex-wrap items-center gap-1.5">
      <span className="text-muted-foreground text-xs">{why}</span>
      {tag && (
        <span
          className={cn(
            "rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap",
            tag.tag
          )}>
          {tag.label}
        </span>
      )}
    </span>
  )

  return (
    <li className="bg-background overflow-hidden rounded-xl">
      <div className="flex items-start">
        <span className="text-muted-foreground w-9 shrink-0 pt-3 pl-4 text-sm font-semibold tabular-nums">
          {n}
        </span>
        <div className="min-w-0 flex-1">
          {m ? (
            <ClassRow m={m}>{details}</ClassRow>
          ) : (
            <div className="flex flex-col gap-1 px-4 py-3">
              <span className="text-sm font-medium">
                {chosen}{" "}
                <span className="text-muted-foreground text-xs font-normal">
                  Not in the schedule now
                </span>
              </span>
              {details}
            </div>
          )}
        </div>
      </div>
      {others.length > 0 && (
        <button
          type="button"
          aria-expanded={open}
          aria-controls={listId}
          onClick={() => setOpen(!open)}
          className="text-primary hover:bg-accent border-muted flex w-full items-center gap-1.5 border-t-2 px-4 py-2 text-left text-xs font-medium transition-colors">
          <ChevronDown
            className={cn("size-4 transition-transform", open && "rotate-180")}
          />
          {others.length} other{" "}
          {others.length === 1 ? "class fills" : "classes fill"} this slot
        </button>
      )}
      {open && (
        <ul id={listId} className="border-muted border-t-2">
          {shown.map((code) => {
            const o = byCode.get(code)
            return (
              <li
                key={code}
                className="border-muted flex items-center gap-3 border-b-2 py-2 pr-3 pl-13 last:border-b-0">
                <a
                  href={getModuleUrl(code)}
                  className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2 hover:underline">
                  <span className="text-muted-foreground font-mono text-xs">
                    {code}
                  </span>
                  <span className="text-sm">{o?.title}</span>
                  {o?.isCurrentSemester === false && (
                    <span className="text-muted-foreground text-xs">
                      Not offered in {TERM}
                    </span>
                  )}
                </a>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    onChoose(code)
                    setOpen(false)
                  }}>
                  Use this
                </Button>
              </li>
            )
          })}
          {others.length > shown.length && (
            <li>
              <button
                type="button"
                onClick={() => setAll(true)}
                className="text-muted-foreground hover:text-foreground w-full py-2.5 pr-3 pl-13 text-left text-xs font-medium">
                Show all {others.length}
              </button>
            </li>
          )}
        </ul>
      )}
    </li>
  )
}

/**
 * The fewest classes that finish everything, one numbered slot each. Each slot
 * shows one example class, chosen at random from those that fill it, and lists
 * the others to swap in.
 */
export function MinimumClasses({
  blocks,
  plan,
  modules,
  taken,
  graph
}: {
  blocks: Block[]
  plan: LeastPlan
  modules: AllModule[]
  taken: string[]
  graph: Graph | null
}) {
  const byCode = useMemo(
    () => new Map(modules.map((m) => [m.code, m])),
    [modules]
  )
  const options = useMemo(
    () => slotOptions(blocks, plan, modules, taken, graph),
    [blocks, plan, modules, taken, graph]
  )
  const known = useMemo(() => familiarSubjects(blocks, taken), [blocks, taken])
  // Seed 0 shows the planner's own picks until mount; then a random seed,
  // so the server and first render agree. Shuffle draws a new one.
  const [seed, setSeed] = useState(0)
  const [picked, setPicked] = useState<Record<string, string>>({})
  useEffect(() => setSeed(Math.random()), [])
  const shuffle = () => {
    setSeed(Math.random())
    setPicked({})
  }
  const chosenOf = (p: Pick) =>
    picked[p.code] ??
    (seed ? example(p, options.get(p.code) ?? [], byCode, known, seed) : p.code)

  const terms = useMemo(() => {
    const out = new Map<number, Pick[]>()
    for (const p of plan.picks) out.set(p.step, [...(out.get(p.step) ?? []), p])
    return [...out].sort((a, b) => a[0] - b[0])
  }, [plan])
  const slots = plan.picks.filter(
    (p) => (options.get(p.code)?.length ?? 0) > 0
  ).length

  const number = new Map(plan.picks.map((p, i) => [p.code, i + 1]))
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="text-muted-foreground max-w-xl text-sm text-pretty">
          The fewest classes that finish everything: {plan.picks.length}, in the
          order prerequisites allow. Each shows one example; {slots} of them can
          be filled by other classes too, listed under each.
        </p>
        <Button variant="outline" size="sm" onClick={shuffle}>
          <Shuffle /> Shuffle examples
        </Button>
      </div>
      <div className="bg-muted max-h-[70vh] overflow-y-auto rounded-2xl px-3 pb-3">
        {terms.map(([step, picks]) => (
          <section key={step}>
            <h3 className="bg-muted sticky top-0 z-10 px-1 pt-3 pb-2 text-sm font-semibold">
              {termLabel(step)}{" "}
              <span className="text-muted-foreground font-normal">
                · {picks.length} {picks.length === 1 ? "class" : "classes"}
              </span>
            </h3>
            <ol className="space-y-2">
              {picks.map((p) => (
                <Slot
                  key={p.code}
                  n={number.get(p.code)!}
                  pick={p}
                  chosen={chosenOf(p)}
                  options={options.get(p.code) ?? []}
                  blocks={blocks}
                  byCode={byCode}
                  onChoose={(code) => setPicked({ ...picked, [p.code]: code })}
                />
              ))}
            </ol>
          </section>
        ))}
      </div>
      {plan.unmet.length > 0 && (
        <p className="text-muted-foreground text-sm text-pretty">
          No class in the schedule finishes{" "}
          {plan.unmet
            .map((u) => `${u.req.title} (${field(blocks[u.block].name)})`)
            .join(", ")}{" "}
          yet.
        </p>
      )}
    </div>
  )
}
