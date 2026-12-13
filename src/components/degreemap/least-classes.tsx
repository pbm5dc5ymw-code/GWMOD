"use client"

import { useMemo, useState } from "react"
import { Plus } from "lucide-react"

import type { AllModule } from "@/types/mods"
import { extraFor, leastClasses, type Pick } from "@/lib/least-classes"
import type { Block, Program, ProgramKind, ShareRule } from "@/lib/programs"
import { cn } from "@/lib/utils"
import { usePrerequisiteGraph } from "@/hooks/use-prerequisite-graph"
import { Button } from "@/components/ui/button"
import { SectionHeading } from "@/components/header"
import { ClassList } from "@/components/degreemap/class-list"
import { schoolName } from "@/components/degreemap/program-picker"

const termLabel = (step: number) =>
  step === 0
    ? "You can take these now"
    : step === 1
      ? "After one term"
      : `After ${step} terms`

const SHARED: Record<ShareRule, { label: string; tag: string }> = {
  both: { label: "Counts twice", tag: "bg-success-subtle text-success" },
  limited: {
    label: "Counts twice, one of your 5",
    tag: "bg-warning-subtle text-warning"
  },
  ask: {
    label: "Counts twice if your schools allow",
    tag: "bg-background text-muted-foreground"
  },
  one: { label: "", tag: "" }
}

/** "Asian Studies" from "Asian Studies major (BA)" or "Minor in History". */
const field = (name: string) =>
  name
    .replace(/^(major|minor|concentration)\s+in\s+/i, "")
    .replace(/\s+(major|minor|concentration)\b.*$/i, "")
    .trim()
    .toLowerCase()

/**
 * The fewest classes that finish everything in view, by the term each can be
 * taken, and the minors and majors that would take the fewest more.
 */
export function LeastClasses({
  blocks,
  modules,
  taken,
  programs,
  onAdd
}: {
  blocks: Block[]
  modules: AllModule[]
  taken: string[]
  programs: Program[]
  onAdd: (p: Program) => void
}) {
  const graph = usePrerequisiteGraph()
  const [kind, setKind] = useState<ProgramKind>("minor")

  const byCode = useMemo(
    () => new Map(modules.map((m) => [m.code, m])),
    [modules]
  )
  const plan = useMemo(
    () => (graph ? leastClasses(blocks, modules, taken, graph) : null),
    [blocks, modules, taken, graph]
  )

  const terms = useMemo(() => {
    const out = new Map<number, Pick[]>()
    for (const p of plan?.picks ?? [])
      out.set(p.step, [...(out.get(p.step) ?? []), p])
    return [...out].sort((a, b) => a[0] - b[0])
  }, [plan])
  const twice = plan?.picks.filter((p) => p.shared).length ?? 0
  const pickOf = new Map(plan?.picks.map((p) => [p.code, p]))

  const ranked = useMemo(() => {
    if (!plan || !graph) return []
    const have = [...taken, ...plan.picks.map((p) => p.code)]
    const mine = new Set(blocks.map((b) => field(b.name)))
    return programs
      .filter((p) => p.kind === kind && !mine.has(field(p.name)))
      .map((p) => ({ p, ...extraFor(p, modules, have, graph) }))
      .sort((a, b) => a.extra - b.extra || b.applied - a.applied)
      .slice(0, 10)
  }, [plan, graph, taken, blocks, programs, kind, modules])

  const extra = (m: AllModule) => {
    const p = pickOf.get(m.code)
    if (!p) return null
    return (
      <span className="flex flex-wrap gap-1.5">
        {p.fills.map((f, i) => (
          <span
            key={i}
            className="bg-muted rounded-full px-2 py-0.5 text-xs font-medium">
            {blocks[f.block].name}: {f.req.title}
          </span>
        ))}
        {p.shared && (
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-xs font-medium",
              SHARED[p.shared].tag
            )}>
            {SHARED[p.shared].label}
          </span>
        )}
        {p.before.length > 0 && (
          <span className="text-muted-foreground text-xs">
            Needed first for {p.before.join(", ")}
          </span>
        )}
      </span>
    )
  }

  return (
    <>
      <section className="space-y-4">
        <div className="space-y-1">
          <SectionHeading>The fewest classes left</SectionHeading>
          <p className="text-muted-foreground max-w-2xl text-sm text-pretty">
            The shortest list of classes that finishes every requirement above.
            It picks classes that count for more than one requirement first, and
            adds any prerequisites they need.
          </p>
        </div>

        {!plan ? (
          <p className="text-muted-foreground text-sm">Working it out...</p>
        ) : (
          <>
            <div className="bg-primary-subtle flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-2xl p-5">
              <span className="text-primary text-4xl font-bold tabular-nums">
                {plan.picks.length}
              </span>
              <span className="text-sm font-medium">
                {plan.picks.length === 1 ? "class" : "classes"} at least
              </span>
              {twice > 0 && (
                <span className="text-muted-foreground w-full text-sm">
                  {twice} of them count toward two programs at once.
                </span>
              )}
            </div>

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
                      {picks.length}
                    </span>
                  </h3>
                  <ClassList classes={known} extra={extra} first={8} />
                  {unknown.length > 0 && (
                    <p className="text-muted-foreground text-xs">
                      Also: {unknown.map((p) => p.code).join(", ")} (not in the
                      schedule now)
                    </p>
                  )}
                </div>
              )
            })}

            {plan.unmet.length > 0 && (
              <div className="bg-muted space-y-1 rounded-xl p-4 text-sm">
                <p className="font-medium">
                  No class in the schedule finishes these yet:
                </p>
                <ul className="text-muted-foreground list-disc pl-5">
                  {plan.unmet.map((n, i) => (
                    <li key={i}>
                      {blocks[n.block].name}: {n.req.title}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <p className="text-muted-foreground text-xs text-pretty">
              An estimate from the Bulletin and your audit, not an official
              plan. Some classes also need a placement test, a minimum grade or
              permission, and your schools decide what may count twice, so go
              over it with your advisor.
            </p>
          </>
        )}
      </section>

      {plan && programs.length > 0 && (
        <section className="bg-muted space-y-4 rounded-2xl p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <SectionHeading>
                {kind === "minor" ? "Minors" : "Majors"} that take the fewest
                extra classes
              </SectionHeading>
              <p className="text-muted-foreground max-w-2xl text-sm text-pretty">
                Ranked by how many classes you would add on top of the ones you
                have taken and the list above.
              </p>
            </div>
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
                      : "bg-background hover:bg-accent"
                  )}>
                  {k === "minor" ? "Minors" : "Majors"}
                </button>
              ))}
            </div>
          </div>
          <ol className="bg-background overflow-hidden rounded-xl">
            {ranked.map(({ p, extra: more, applied, total, stated }, i) => (
              <li
                key={p.name}
                className="border-muted flex items-center gap-3 border-b-2 px-4 py-3 last:border-b-0">
                <span className="text-muted-foreground w-5 shrink-0 text-sm tabular-nums">
                  {i + 1}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-sm font-medium">{p.name}</span>
                  <span className="text-muted-foreground text-xs">
                    {schoolName(p.school)}
                    {applied > 0 &&
                      ` · ${applied} ${applied === 1 ? "class" : "classes"} you have or plan already count`}
                    {` · ${stated ? "" : "about "}${total} classes in all`}
                  </span>
                </span>
                <span className="flex shrink-0 flex-col items-end">
                  <span className="text-lg font-bold tabular-nums">
                    +{more}
                  </span>
                  <span className="text-muted-foreground text-xs">
                    {more === 1 ? "class" : "classes"}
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
              ? "Minors use the total credits the Bulletin gives (18 where it gives none), less classes you have or plan in the minor's subjects."
              : "Majors are often only partly listed in the Bulletin, so where the list is short 12 classes are assumed. The real number is often higher."}{" "}
            Check the Bulletin before you declare.
          </p>
        </section>
      )}
    </>
  )
}
