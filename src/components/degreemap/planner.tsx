"use client"

import { useMemo, useState } from "react"
import { Check, ChevronDown, Circle, Plus, X } from "lucide-react"

import type { AllModule } from "@/types/mods"
import { courseAttributes } from "@/lib/course-attributes"
import { describeNeed, meets } from "@/lib/degreemap"
import type { Graph } from "@/lib/next-classes"
import {
  extraFor,
  type LeastPlan,
  type Pick,
  type Row
} from "@/lib/least-classes"
import type { Block, Program, ProgramKind, ShareRule } from "@/lib/programs"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { cardVariants } from "@/components/ui/card"
import { ClassList } from "@/components/degreemap/class-list"
import { schoolName } from "@/components/degreemap/program-picker"

const KIND: Record<ProgramKind, string> = {
  major: "Major",
  minor: "Minor",
  concentration: "Concentration"
}

export const SHARED: Record<ShareRule, { label: string; tag: string }> = {
  both: { label: "Counts twice", tag: "bg-success-subtle text-success" },
  limited: {
    label: "Counts twice (1 of 5)",
    tag: "bg-warning-subtle text-warning"
  },
  ask: {
    label: "Counts twice if allowed",
    tag: "bg-muted text-muted-foreground"
  },
  one: { label: "", tag: "" }
}

const classes = (n: number) => `${n} ${n === 1 ? "class" : "classes"}`

const attrNames = (codes: string[]) =>
  courseAttributes(codes).map((a) => a.name)

/** What a requirement still needs, in a few words. */
function needText(row: Row) {
  const { req, left } = row
  const exact =
    !req.attributes.length &&
    req.courses.length > 0 &&
    req.courses.every((p) => p.subject && /^\d{4}/.test(p.number))
  if (exact && req.courses.length > 3)
    return `${classes(left)} from a list of ${req.courses.length}`
  return describeNeed({ ...req, count: left, unit: "class" }, attrNames)
}

/** "Asian Studies" from "Asian Studies major (BA)" or "Minor in History". */
export const field = (name: string) =>
  name
    .replace(/^(major|minor|concentration)\s+in\s+/i, "")
    .replace(/\s+(major|minor|concentration)\b.*$/i, "")
    .trim()

export function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="bg-background flex min-w-0 flex-col gap-0.5 rounded-xl px-4 py-3">
      <span className="text-2xl font-bold tabular-nums">{value}</span>
      <span className="text-muted-foreground text-xs text-pretty">{label}</span>
    </div>
  )
}

function SharedTag({ rule }: { rule: ShareRule | null | undefined }) {
  if (!rule || rule === "one") return null
  return (
    <span
      className={cn(
        "rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        SHARED[rule].tag
      )}>
      {SHARED[rule].label}
    </span>
  )
}

function RequirementRow({
  row,
  modules,
  byCode,
  pickOf
}: {
  row: Row
  modules: AllModule[]
  byCode: Map<string, AllModule>
  pickOf: Map<string, Pick>
}) {
  const [open, setOpen] = useState(false)
  const done = row.left === 0
  // The strictest rule any suggested class relies on to count twice.
  const shared = (["limited", "ask", "both"] as const).find((rule) =>
    row.picks.some((c) => pickOf.get(c)?.shared === rule)
  )
  const suggested = row.picks
    .map((c) => byCode.get(c))
    .filter((m): m is AllModule => !!m)
  const others = useMemo(() => {
    if (!open || done) return []
    const skip = new Set(row.picks)
    return modules
      .filter((m) => !skip.has(m.code) && meets(row.req, m.code, m.attributes))
      .sort(
        (a, b) =>
          Number(b.isCurrentSemester !== false) -
            Number(a.isCurrentSemester !== false) ||
          a.code.localeCompare(b.code)
      )
  }, [open, done, row, modules])

  return (
    <li>
      <button
        type="button"
        aria-expanded={done ? undefined : open}
        disabled={done}
        onClick={() => setOpen(!open)}
        className="hover:bg-accent flex w-full items-start gap-3 px-4 py-3 text-left transition-colors disabled:hover:bg-transparent">
        {done ? (
          <Check className="text-success mt-0.5 size-4 shrink-0" />
        ) : (
          <Circle className="text-muted-foreground mt-0.5 size-4 shrink-0" />
        )}
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-sm font-medium">{row.req.title}</span>
          <span className="text-muted-foreground text-xs">
            {done
              ? row.taken.length
                ? `Done with ${row.taken.join(", ")}`
                : "Done"
              : needText(row)}
          </span>
          {!done && (
            <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
              {row.picks.length ? (
                <span className="text-sm">
                  Take{" "}
                  <span className="text-primary font-semibold">
                    {row.picks.join(", ")}
                  </span>
                </span>
              ) : (
                <span className="text-muted-foreground text-xs">
                  No class in the schedule yet
                </span>
              )}
              <SharedTag rule={shared} />
            </span>
          )}
        </span>
        {!done && (
          <ChevronDown
            className={cn(
              "text-muted-foreground mt-0.5 size-4 shrink-0 transition-transform",
              open && "rotate-180"
            )}
          />
        )}
      </button>
      {open && !done && (
        <div className="space-y-3 px-4 pb-4">
          {suggested.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-muted-foreground text-xs font-medium">
                Suggested
              </p>
              <ClassList classes={suggested} />
            </div>
          )}
          {others.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-muted-foreground text-xs font-medium">
                {suggested.length ? "Or any of these" : "Classes that count"}
              </p>
              <ClassList classes={others} first={4} />
            </div>
          )}
          {row.req.attributes.length > 0 && (
            <a
              href={`/classes?requirement=${row.req.attributes[0]}`}
              className="text-primary inline-block text-sm font-medium hover:underline">
              Search every class with this requirement
            </a>
          )}
        </div>
      )}
    </li>
  )
}

/** One program, requirement by requirement: what is left first. */
function ProgramCard({
  block,
  rows,
  modules,
  byCode,
  pickOf,
  onRemove
}: {
  block: Block
  rows: Row[]
  modules: AllModule[]
  byCode: Map<string, AllModule>
  pickOf: Map<string, Pick>
  onRemove?: () => void
}) {
  const [showDone, setShowDone] = useState(false)
  const shown = rows.filter((r) => !r.skipped)
  const left = shown.filter((r) => r.left > 0)
  const done = shown.filter((r) => r.left === 0)
  const kind = block.kind
    ? KIND[block.kind]
    : block.source === "custom"
      ? "Your concentration"
      : ""
  return (
    <section className={cn(cardVariants(), "overflow-hidden")}>
      <div className="flex items-start gap-3 px-4 pt-4 pb-2">
        <div className="min-w-0 flex-1 space-y-0.5">
          <h3 className="font-semibold">{block.name}</h3>
          <p className="text-muted-foreground text-xs">
            {[kind, schoolName(block.school)].filter(Boolean).join(" · ")}
          </p>
        </div>
        <span
          className={cn(
            "shrink-0 rounded-full px-2.5 py-1 text-xs font-medium",
            left.length
              ? "bg-primary-subtle text-primary"
              : "bg-success-subtle text-success"
          )}>
          {left.length ? `${left.length} left` : "Done"}
        </span>
        {onRemove && (
          <Button
            variant="ghost"
            size="icon"
            className="-mt-1 -mr-2 size-8"
            aria-label={`Remove ${block.name}`}
            onClick={onRemove}>
            <X />
          </Button>
        )}
      </div>
      <ul className="divide-muted divide-y-2">
        {[...left, ...(showDone ? done : [])].map((row, i) => (
          <RequirementRow
            key={i}
            row={row}
            modules={modules}
            byCode={byCode}
            pickOf={pickOf}
          />
        ))}
      </ul>
      {done.length > 0 && (
        <button
          type="button"
          onClick={() => setShowDone(!showDone)}
          className="text-muted-foreground hover:text-foreground border-muted w-full border-t-2 px-4 py-2.5 text-left text-xs font-medium">
          {showDone ? "Hide" : "Show"} {done.length} done
        </button>
      )}
    </section>
  )
}

export function RequirementsTab({
  blocks,
  plan,
  modules,
  onRemove
}: {
  blocks: Block[]
  plan: LeastPlan
  modules: AllModule[]
  onRemove: (b: Block) => void
}) {
  const byCode = useMemo(
    () => new Map(modules.map((m) => [m.code, m])),
    [modules]
  )
  const pickOf = useMemo(
    () => new Map(plan.picks.map((p) => [p.code, p])),
    [plan]
  )
  return (
    <div className="space-y-3">
      <p className="text-muted-foreground text-sm text-pretty">
        Every requirement you still need, with the class we suggest for it. Open
        one to see every class that counts.
      </p>
      {blocks.map((b, i) => (
        <ProgramCard
          key={b.id}
          block={b}
          rows={plan.rows.filter((r) => r.block === i)}
          modules={modules}
          byCode={byCode}
          pickOf={pickOf}
          onRemove={b.source === "audit" ? undefined : () => onRemove(b)}
        />
      ))}
    </div>
  )
}

const termLabel = (step: number) =>
  step === 0
    ? "Next term"
    : step === 1
      ? "The term after"
      : `In ${step + 1} terms`

export function PlanTab({
  blocks,
  plan,
  modules
}: {
  blocks: Block[]
  plan: LeastPlan
  modules: AllModule[]
}) {
  const byCode = useMemo(
    () => new Map(modules.map((m) => [m.code, m])),
    [modules]
  )
  const terms = useMemo(() => {
    const out = new Map<number, Pick[]>()
    for (const p of plan.picks) out.set(p.step, [...(out.get(p.step) ?? []), p])
    return [...out].sort((a, b) => a[0] - b[0])
  }, [plan])
  const pickOf = new Map(plan.picks.map((p) => [p.code, p]))
  const why = (m: AllModule) => {
    const p = pickOf.get(m.code)
    if (!p) return null
    const parts = [
      ...p.fills.map((f) => `${f.req.title} (${field(blocks[f.block].name)})`),
      ...(p.before.length ? [`needed first for ${p.before.join(", ")}`] : [])
    ]
    return (
      <span className="flex flex-wrap items-center gap-1.5">
        <span className="text-muted-foreground text-xs">
          {parts.join(" · ")}
        </span>
        <SharedTag rule={p.shared} />
      </span>
    )
  }
  return (
    <div className="space-y-5">
      <p className="text-muted-foreground text-sm text-pretty">
        The shortest set of classes that finishes everything, in the order
        prerequisites allow. Classes that count twice are picked first.
      </p>
      {terms.map(([step, picks]) => {
        const known = picks
          .map((p) => byCode.get(p.code))
          .filter((m): m is AllModule => !!m)
        const unknown = picks.filter((p) => !byCode.has(p.code))
        return (
          <div key={step} className="space-y-2">
            <h3 className="text-sm font-semibold">
              {termLabel(step)}{" "}
              <span className="text-muted-foreground font-normal">
                {step === 0 ? "or any time" : "at the earliest"} ·{" "}
                {classes(picks.length)}
              </span>
            </h3>
            <ClassList classes={known} extra={why} first={10} />
            {unknown.length > 0 && (
              <p className="text-muted-foreground text-xs">
                Also {unknown.map((p) => p.code).join(", ")}, not in the
                schedule now.
              </p>
            )}
          </div>
        )
      })}
      {plan.unmet.length > 0 && (
        <p className="text-muted-foreground text-sm text-pretty">
          No class in the schedule finishes{" "}
          {plan.unmet
            .map((n) => `${n.req.title} (${field(blocks[n.block].name)})`)
            .join(", ")}{" "}
          yet.
        </p>
      )}
    </div>
  )
}

export function SuggestionsTab({
  blocks,
  plan,
  modules,
  taken,
  programs,
  graph,
  onAdd
}: {
  blocks: Block[]
  plan: LeastPlan
  modules: AllModule[]
  taken: string[]
  programs: Program[]
  graph: Graph | null
  onAdd: (p: Program) => void
}) {
  const [kind, setKind] = useState<ProgramKind>("minor")
  const ranked = useMemo(() => {
    const have = [...taken, ...plan.picks.map((p) => p.code)]
    const mine = new Set(blocks.map((b) => field(b.name).toLowerCase()))
    return programs
      .filter((p) => p.kind === kind && !mine.has(field(p.name).toLowerCase()))
      .map((p) => ({ p, ...extraFor(p, modules, have, graph) }))
      .sort((a, b) => a.extra - b.extra || b.applied - a.applied)
      .slice(0, 10)
  }, [plan, graph, taken, blocks, programs, kind, modules])

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted-foreground max-w-xl text-sm text-pretty">
          The {kind === "minor" ? "minors" : "majors"} you are closest to,
          counting the classes you have taken and the ones in your plan.
        </p>
        <div className="flex gap-1.5" role="group" aria-label="Show">
          {(["minor", "major"] as const).map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={kind === k}
              onClick={() => setKind(k)}
              className={cn(
                "rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
                kind === k
                  ? "bg-primary-subtle text-primary"
                  : "bg-muted hover:bg-accent"
              )}>
              {k === "minor" ? "Minors" : "Majors"}
            </button>
          ))}
        </div>
      </div>
      <ol className="bg-muted overflow-hidden rounded-xl">
        {ranked.map(({ p, extra, applied, total, stated }) => (
          <li
            key={p.name}
            className="border-background flex items-center gap-3 border-b-2 px-4 py-3 last:border-b-0">
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-sm font-medium">{p.name}</span>
              <span className="text-muted-foreground text-xs">
                {schoolName(p.school)}
                {applied > 0 &&
                  ` · ${applied} of ${stated ? "" : "about "}${total} done or planned`}
              </span>
            </span>
            <span className="shrink-0 text-right">
              <span className="block text-lg font-bold tabular-nums">
                +{extra}
              </span>
              <span className="text-muted-foreground block text-xs">
                {extra === 1 ? "class" : "classes"}
              </span>
            </span>
            <Button
              variant="outline"
              size="icon"
              aria-label={`Add ${p.name}`}
              onClick={() => onAdd(p)}>
              <Plus />
            </Button>
          </li>
        ))}
      </ol>
      <p className="text-muted-foreground text-xs text-pretty">
        {kind === "minor"
          ? "Uses each minor's total credits from the Bulletin (18 where none is given)."
          : "Majors are often only partly listed in the Bulletin, so 12 classes are assumed where the list is shorter. The real number is often higher."}{" "}
        Check the Bulletin before you declare.
      </p>
    </div>
  )
}
