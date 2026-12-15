"use client"

import { Fragment, useEffect, useId, useMemo, useState } from "react"
import { ArrowDown, ChevronDown, ListOrdered, Shuffle } from "lucide-react"

import type { AllModule } from "@/types/mods"
import {
  familiarSubjects,
  groupPicks,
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
import { SHARED, field, reqName } from "@/components/degreemap/planner"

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
  unlocks,
  onChoose
}: {
  n: number
  pick: Pick
  chosen: string
  options: string[]
  blocks: Block[]
  byCode: Map<string, AllModule>
  /** The classes, as shown, that this one is needed for. */
  unlocks: string[]
  onChoose: (code: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [all, setAll] = useState(false)
  const listId = useId()
  const m = byCode.get(chosen)
  // Everything that fills the slot except the one shown.
  const others = [pick.code, ...options].filter((c) => c !== chosen)
  const shown = all ? others : others.slice(0, FIRST)
  const tag = pick.shared && pick.shared !== "one" ? SHARED[pick.shared] : null

  return (
    <li className="bg-background overflow-hidden rounded-xl">
      {/* What it covers comes first: the requirement, then the class. */}
      <div className="flex flex-wrap items-center gap-1.5 px-4 pt-3">
        <span className="bg-muted flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums">
          {n}
        </span>
        {pick.fills.map((f) => (
          <span
            key={`${f.block}:${f.req.title}`}
            className="bg-primary-subtle text-primary rounded-full px-2.5 py-0.5 text-xs">
            <span className="font-semibold">{reqName(f.req.title)}</span>
            {" · "}
            {field(blocks[f.block].name)}
          </span>
        ))}
        {!pick.fills.length && (
          <span className="bg-muted text-muted-foreground rounded-full px-2.5 py-0.5 text-xs font-semibold">
            Prerequisite only
          </span>
        )}
        {tag && (
          <span
            className={cn(
              "rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
              tag.tag
            )}>
            {tag.label}
          </span>
        )}
      </div>
      {m ? (
        <ClassRow m={m}>
          {unlocks.length > 0 && (
            <span className="text-muted-foreground text-xs">
              Needed before {unlocks.join(", ")}
            </span>
          )}
        </ClassRow>
      ) : (
        <div className="flex flex-col gap-1 px-4 py-3">
          <span className="text-sm font-medium">
            {chosen}{" "}
            <span className="text-muted-foreground text-xs font-normal">
              Not in the schedule now
            </span>
          </span>
        </div>
      )}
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
          Or one of {others.length} other{" "}
          {others.length === 1 ? "class" : "classes"}
        </button>
      )}
      {open && (
        <ul id={listId} className="border-muted border-t-2">
          {shown.map((code) => {
            const o = byCode.get(code)
            return (
              <li
                key={code}
                className="border-muted flex items-center gap-3 border-b-2 py-2 pr-3 pl-4 last:border-b-0">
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
                className="text-muted-foreground hover:text-foreground w-full py-2.5 pr-3 pl-4 text-left text-xs font-medium">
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
 * The fewest classes that finish everything. Each slot leads with the
 * requirement it covers, shows one example class chosen at random from those
 * that fill it, and lists the others to swap in. Classes that must come in
 * order are grouped.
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
  // A class that needs another in the plan keeps the planner's choice as its
  // example, so the order shown holds; you can still swap it.
  const after = new Set(plan.picks.flatMap((p) => p.before))
  const chosenOf = (p: Pick) =>
    picked[p.code] ??
    (seed && !after.has(p.code)
      ? example(p, options.get(p.code) ?? [], byCode, known, seed)
      : p.code)
  const byPick = new Map(plan.picks.map((p) => [p.code, p]))
  // Whether a class still has to come before a later one, as both are shown.
  const needed = (p: Pick, later: string) => {
    const l = byPick.get(later)
    const code = l ? chosenOf(l) : later
    if (code === later) return true
    const n = graph?.[code]
    const groups = n ? (n.groups ?? n.requires.map((c) => [c])) : []
    return groups.some((g) => g.includes(chosenOf(p)) || g.includes(p.code))
  }
  const shownAs = (code: string) => {
    const p = byPick.get(code)
    return (p ? chosenOf(p) : code).replace(/^([A-Z]+)/, "$1 ")
  }

  const groups = groupPicks(plan.picks, needed)
  const twice = plan.picks.filter((p) => p.fills.length > 1).length
  const chains = groups.filter((g) => g.length > 1).length
  const total = plan.picks.length
  let n = 0

  const slot = (p: Pick) => (
    <Slot
      key={p.code}
      n={++n}
      pick={p}
      chosen={chosenOf(p)}
      options={options.get(p.code) ?? []}
      blocks={blocks}
      byCode={byCode}
      unlocks={p.before.filter((b) => needed(p, b)).map(shownAs)}
      onChoose={(code) => setPicked({ ...picked, [p.code]: code })}
    />
  )

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <p className="text-2xl font-bold tracking-tight">
            {total} {total === 1 ? "class" : "classes"} left
          </p>
          <p className="text-muted-foreground max-w-xl text-sm text-pretty">
            {twice > 0 &&
              `${twice} of them ${twice === 1 ? "covers" : "cover"} two requirements at once. `}
            {chains > 0 &&
              `${chains === 1 ? "One group has" : `${chains} groups have`} to be taken in order. `}
            Each shows one example class; open it to see the others that work.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={shuffle}>
          <Shuffle /> Shuffle examples
        </Button>
      </div>
      <ol className="bg-muted max-h-[70vh] space-y-2 overflow-y-auto rounded-2xl p-3">
        {groups.map((g) =>
          g.length === 1 ? (
            slot(g[0])
          ) : (
            <li key={g[0].code} className="space-y-1">
              <p className="flex items-center gap-1.5 px-1 pt-1 text-sm font-semibold">
                <ListOrdered className="size-4" /> Take these in order
              </p>
              <ol>
                {g.map((p, i) => (
                  <Fragment key={p.code}>
                    {i > 0 && (
                      <li
                        aria-hidden
                        className="text-muted-foreground flex justify-center py-1">
                        <ArrowDown className="size-4" />
                      </li>
                    )}
                    {slot(p)}
                  </Fragment>
                ))}
              </ol>
            </li>
          )
        )}
      </ol>
      {plan.unmet.length > 0 && (
        <p className="text-muted-foreground text-sm text-pretty">
          No class in the schedule covers{" "}
          {plan.unmet
            .map(
              (u) => `${reqName(u.req.title)} (${field(blocks[u.block].name)})`
            )
            .join(", ")}{" "}
          yet.
        </p>
      )}
    </div>
  )
}
