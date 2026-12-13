"use client"

import { useMemo, useState } from "react"
import { TriangleAlert } from "lucide-react"

import type { AllModule } from "@/types/mods"
import {
  ESIA_SHARED_LIMIT,
  pairConflict,
  sharing,
  type Block,
  type Overlap,
  type ShareRule
} from "@/lib/programs"
import { cn } from "@/lib/utils"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { SectionHeading } from "@/components/header"
import { ClassList, TERM } from "@/components/degreemap/class-list"
import { schoolName } from "@/components/degreemap/program-picker"

/** The rules in the order they are shown, with their label and colours. */
const RULES: {
  rule: ShareRule
  label: string
  tag: string
}[] = [
  {
    rule: "both",
    label: "Count for both",
    tag: "bg-success-subtle text-success"
  },
  {
    rule: "limited",
    label: `Up to ${ESIA_SHARED_LIMIT} count for both`,
    tag: "bg-warning-subtle text-warning"
  },
  {
    rule: "one",
    label: "Count for one program only",
    tag: "bg-destructive-subtle text-destructive"
  },
  {
    rule: "ask",
    label: "Ask your advisor",
    tag: "bg-background text-muted-foreground"
  }
]

function Tile({
  label,
  count,
  strong
}: {
  label: string
  count: number
  strong?: boolean
}) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-col gap-1 rounded-xl p-3 sm:p-4",
        strong ? "bg-primary-subtle" : "bg-background"
      )}>
      <span
        className={cn(
          "text-2xl font-bold tabular-nums",
          strong && "text-primary"
        )}>
        {count}
      </span>
      <span className="text-muted-foreground text-xs text-pretty">{label}</span>
    </div>
  )
}

/** One group of shared classes: the rule, why, and the classes. */
function RuleGroup({
  rule,
  label,
  tag,
  why,
  classes
}: {
  rule: ShareRule
  label: string
  tag: string
  why: string[]
  classes: AllModule[]
}) {
  return (
    <div className="space-y-2" data-rule={rule}>
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium", tag)}>
          {label}
        </span>
        <span className="text-sm font-semibold tabular-nums">
          {classes.length} {classes.length === 1 ? "class" : "classes"}
        </span>
      </div>
      {why.map((w) => (
        <p key={w} className="text-muted-foreground text-xs text-pretty">
          {w}
        </p>
      ))}
      <ClassList classes={classes} first={3} />
    </div>
  )
}

/**
 * Two programs side by side: what only each needs, what they share, and whether
 * each shared class may count toward both.
 */
export function OverlapCompare({
  blocks,
  classes,
  pairs,
  thisTerm
}: {
  blocks: Block[]
  classes: AllModule[][]
  pairs: Overlap[]
  thisTerm: boolean
}) {
  const [chosen, setChosen] = useState<[number, number] | null>(null)
  const [acrossOnly, setAcrossOnly] = useState(false)

  const valid = (p: [number, number] | null) =>
    p && p[0] !== p[1] && blocks[p[0]] && blocks[p[1]] ? p : null
  const best = pairs.find((p) => p.shared.length > 0) ?? pairs[0]
  const [a, b] = valid(chosen) ?? (best ? [best.a, best.b] : [0, 1])
  const A = blocks[a]
  const B = blocks[b]

  const shared = useMemo(() => {
    const inB = new Set(classes[b]?.map((m) => m.code))
    return (classes[a] ?? []).filter((m) => inB.has(m.code))
  }, [a, b, classes])

  const groups = useMemo(
    () =>
      RULES.map((r) => {
        const why = new Set<string>()
        const list: AllModule[] = []
        for (const m of shared) {
          const s = sharing(A, B, m.code)
          if (s.rule !== r.rule) continue
          why.add(s.why)
          list.push(m)
        }
        return { ...r, why: [...why], classes: list }
      }).filter((g) => g.classes.length),
    [A, B, shared]
  )

  const cross = (x: number, y: number) =>
    !!blocks[x]?.school &&
    !!blocks[y]?.school &&
    blocks[x].school !== blocks[y].school
  const list = pairs.filter(
    (p) => p.shared.length > 0 && (!acrossOnly || cross(p.a, p.b))
  )
  const conflict = A && B ? pairConflict(A, B) : null

  if (!A || !B) return null

  const picker = (value: number, other: number, set: (i: number) => void) => (
    <Select value={String(value)} onValueChange={(v) => set(Number(v))}>
      <SelectTrigger className="bg-background w-full sm:w-72">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {blocks.map((x, i) => (
          <SelectItem key={x.id} value={String(i)} disabled={i === other}>
            {x.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )

  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <SectionHeading>How your programs overlap</SectionHeading>
        <p className="text-muted-foreground max-w-2xl text-sm text-pretty">
          Pick two programs to see the classes
          {thisTerm ? ` offered in ${TERM}` : ""} that count toward both, and
          whether the Bulletin lets a class count twice.
        </p>
      </div>

      <div className="bg-muted space-y-4 rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          {picker(a, b, (i) => setChosen([i, b]))}
          <span className="text-muted-foreground text-sm">and</span>
          {picker(b, a, (i) => setChosen([a, i]))}
        </div>

        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          <Tile
            label={`Only ${A.name}`}
            count={(classes[a]?.length ?? 0) - shared.length}
          />
          <Tile label="In both programs" count={shared.length} strong />
          <Tile
            label={`Only ${B.name}`}
            count={(classes[b]?.length ?? 0) - shared.length}
          />
        </div>
        {cross(a, b) && (
          <p className="text-muted-foreground text-xs">
            Different schools: {schoolName(A.school)} and {schoolName(B.school)}
            .
          </p>
        )}

        {conflict && (
          <p className="bg-destructive-subtle text-destructive flex gap-2 rounded-xl p-3 text-sm">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" />
            {conflict}
          </p>
        )}

        {groups.length ? (
          <div className="space-y-5">
            {groups.map((g) => (
              <RuleGroup key={g.rule} {...g} />
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground text-sm">
            These two share no classes{thisTerm ? ` in ${TERM}` : ""}.
          </p>
        )}
      </div>

      {list.length > 0 && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-semibold">
              Every pair, most shared first
            </h3>
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={acrossOnly} onCheckedChange={setAcrossOnly} />
              Across schools only
            </label>
          </div>
          <ol className="bg-muted overflow-hidden rounded-xl">
            {list.slice(0, 10).map((p) => {
              const on = p.a === a && p.b === b
              return (
                <li
                  key={`${p.a}-${p.b}`}
                  className="border-background border-b-2 last:border-b-0">
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => setChosen([p.a, p.b])}
                    className={cn(
                      "hover:bg-accent flex w-full flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 text-left text-sm transition-colors",
                      on && "bg-accent"
                    )}>
                    <span className="min-w-0 flex-1">
                      {blocks[p.a].name}{" "}
                      <span className="text-muted-foreground">and</span>{" "}
                      {blocks[p.b].name}
                    </span>
                    {cross(p.a, p.b) && (
                      <span className="bg-primary-subtle text-primary rounded-full px-2 py-0.5 text-xs font-medium">
                        {blocks[p.a].school} and {blocks[p.b].school}
                      </span>
                    )}
                    <span className="font-semibold tabular-nums">
                      {p.shared.length}
                    </span>
                  </button>
                </li>
              )
            })}
          </ol>
        </div>
      )}
    </section>
  )
}
