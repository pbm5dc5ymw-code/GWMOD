"use client"

import { useMemo, useState } from "react"
import { Check, ChevronDown, TriangleAlert } from "lucide-react"

import type { AllModule } from "@/types/mods"
import {
  requirementOverlaps,
  type LeastPlan,
  type ReqOverlap,
  type Row
} from "@/lib/least-classes"
import {
  ESIA_SHARED_LIMIT,
  pairConflict,
  type Block,
  type ShareRule
} from "@/lib/programs"
import { cn } from "@/lib/utils"
import { ClassList } from "@/components/degreemap/class-list"
import { field, reqName } from "@/components/degreemap/planner"

/** Each rule's label and colours. */
const RULES: Record<ShareRule, { label: string; tag: string }> = {
  both: { label: "Counts for both", tag: "bg-success-subtle text-success" },
  limited: {
    label: `Counts for both, up to ${ESIA_SHARED_LIMIT} classes`,
    tag: "bg-warning-subtle text-warning"
  },
  ask: {
    label: "Counts for both if your advisor agrees",
    tag: "bg-muted text-muted-foreground"
  },
  one: {
    label: "Counts for one only",
    tag: "bg-destructive-subtle text-destructive"
  }
}

const code = (c: string) => c.replace(/^([A-Z]+)/, "$1 ")

function ReqTag({ row, blocks }: { row: Row; blocks: Block[] }) {
  return (
    <span className="bg-primary-subtle text-primary rounded-full px-2.5 py-0.5 text-xs">
      <span className="font-semibold">{reqName(row.req.title)}</span>
      {" · "}
      {field(blocks[row.block].name)}
    </span>
  )
}

/** One pair of requirements a single class can cover. */
function OverlapCard({
  o,
  blocks,
  byCode
}: {
  o: ReqOverlap
  blocks: Block[]
  byCode: Map<string, AllModule>
}) {
  const [open, setOpen] = useState(false)
  const rule = RULES[o.rule]
  const examples = o.classes.slice(0, 3).map(code).join(", ")
  const planned = o.inPlan ? byCode.get(o.inPlan) : null
  return (
    <li className="bg-background space-y-2 rounded-xl p-4">
      <div className="flex flex-wrap items-center gap-1.5">
        <ReqTag row={o.a} blocks={blocks} />
        <span className="text-muted-foreground text-xs">and</span>
        <ReqTag row={o.b} blocks={blocks} />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={cn(
            "rounded-full px-2.5 py-0.5 text-xs font-medium",
            rule.tag
          )}>
          {rule.label}
        </span>
        <span className="text-muted-foreground text-xs text-pretty">
          {o.why}
        </span>
      </div>
      {o.inPlan ? (
        <p className="flex items-start gap-1.5 text-sm">
          <Check className="text-success mt-0.5 size-4 shrink-0" />
          <span>
            Your plan uses{" "}
            <span className="font-medium">
              {code(o.inPlan)}
              {planned ? ` ${planned.title}` : ""}
            </span>{" "}
            for both.
            {o.classes.length > 1 &&
              ` ${o.classes.length - 1} other ${o.classes.length === 2 ? "class works" : "classes work"} too.`}
          </span>
        </p>
      ) : (
        <p className="text-sm text-pretty">
          {o.classes.length === 1
            ? `One class covers both: ${examples}.`
            : `${o.classes.length} classes cover both, such as ${examples}.`}{" "}
          <span className="text-muted-foreground">Not used in your plan.</span>
        </p>
      )}
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="text-primary flex items-center gap-1 text-xs font-medium">
        <ChevronDown
          className={cn("size-4 transition-transform", open && "rotate-180")}
        />
        {open ? "Hide the classes" : "See the classes"}
      </button>
      {open && (
        <div className="-mx-4 -mb-4">
          <ClassList
            classes={o.classes.flatMap((c) => byCode.get(c) ?? [])}
            first={6}
          />
        </div>
      )}
    </li>
  )
}

/**
 * Where your programs overlap: each pair of open requirements, from different
 * programs, that one class can cover, whether the Bulletin lets it count for
 * both, and whether your plan already takes such a class.
 */
export function OverlapCompare({
  blocks,
  plan,
  modules,
  taken
}: {
  blocks: Block[]
  plan: LeastPlan
  modules: AllModule[]
  taken: string[]
}) {
  const [pair, setPair] = useState("all")
  const [showOne, setShowOne] = useState(false)
  const byCode = useMemo(
    () => new Map(modules.map((m) => [m.code, m])),
    [modules]
  )
  const all = useMemo(
    () => requirementOverlaps(blocks, plan, modules, taken),
    [blocks, plan, modules, taken]
  )

  const key = (o: ReqOverlap) =>
    [o.a.block, o.b.block].sort((x, y) => x - y).join("-")
  const pairs = useMemo(() => {
    const out = new Map<string, number>()
    for (const o of all)
      if (o.rule !== "one") out.set(key(o), (out.get(key(o)) ?? 0) + 1)
    return [...out]
  }, [all])
  const shown = all.filter((o) => pair === "all" || key(o) === pair)
  const usable = shown.filter((o) => o.rule !== "one")
  const blocked = shown.filter((o) => o.rule === "one")

  const saved = plan.picks.reduce(
    (s, p) => s + Math.max(0, p.fills.length - 1),
    0
  )
  const conflicts = blocks.flatMap((a, i) =>
    blocks.slice(i + 1).flatMap((b) => pairConflict(a, b) ?? [])
  )
  const pairName = (k: string) =>
    k
      .split("-")
      .map((i) => field(blocks[Number(i)].name))
      .join(" and ")

  return (
    <section className="space-y-4">
      <div className="bg-muted space-y-1 rounded-2xl p-4 sm:p-5">
        <p className="text-2xl font-bold tracking-tight">
          {saved > 0
            ? `${saved} ${saved === 1 ? "class" : "classes"} saved by double counting`
            : "Nothing counts twice yet"}
        </p>
        <p className="text-muted-foreground text-sm text-pretty">
          {saved > 0
            ? `Classes that cover two requirements bring your plan to ${plan.picks.length} classes instead of ${plan.picks.length + saved}. `
            : ""}
          Below is every place one class could cover requirements in two of your
          programs, and whether the Bulletin lets it count for both.
        </p>
      </div>

      {conflicts.map((c) => (
        <p
          key={c}
          className="bg-destructive-subtle text-destructive flex gap-2 rounded-xl p-3 text-sm">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          {c}
        </p>
      ))}

      {pairs.length > 1 && (
        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label="Programs">
          {[
            ["all", all.filter((o) => o.rule !== "one").length] as const,
            ...pairs
          ].map(([k, n]) => (
            <button
              key={k}
              type="button"
              aria-pressed={pair === k}
              onClick={() => setPair(k)}
              className={cn(
                "rounded-full px-3 py-1 text-sm transition-colors",
                pair === k
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted hover:bg-accent"
              )}>
              {k === "all" ? "All programs" : pairName(k)}{" "}
              <span className="tabular-nums">{n}</span>
            </button>
          ))}
        </div>
      )}

      {usable.length ? (
        <ol className="bg-muted space-y-2 rounded-2xl p-3">
          {usable.map((o) => (
            <OverlapCard
              key={`${o.a.block}:${o.a.req.title}|${o.b.block}:${o.b.req.title}`}
              o={o}
              blocks={blocks}
              byCode={byCode}
            />
          ))}
        </ol>
      ) : (
        <p className="text-muted-foreground text-sm">
          No class covers open requirements in two of your programs.
        </p>
      )}

      {blocked.length > 0 && (
        <div className="space-y-2">
          <button
            type="button"
            aria-expanded={showOne}
            onClick={() => setShowOne(!showOne)}
            className="text-muted-foreground hover:text-foreground flex items-center gap-1 text-sm font-medium">
            <ChevronDown
              className={cn(
                "size-4 transition-transform",
                showOne && "rotate-180"
              )}
            />
            {blocked.length} more{" "}
            {blocked.length === 1 ? "overlap" : "overlaps"} where a class may
            count for only one
          </button>
          {showOne && (
            <ul className="space-y-1.5">
              {blocked.map((o) => (
                <li
                  key={`${o.a.block}:${o.a.req.title}|${o.b.block}:${o.b.req.title}`}
                  className="flex flex-wrap items-center gap-1.5">
                  <ReqTag row={o.a} blocks={blocks} />
                  <span className="text-muted-foreground text-xs">and</span>
                  <ReqTag row={o.b} blocks={blocks} />
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  )
}
