"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import {
  ClipboardPaste,
  FileUp,
  Lock,
  PencilLine,
  Plus,
  Upload,
  X
} from "lucide-react"

import type { AllModule } from "@/types/mods"
import { courseAttributes } from "@/lib/course-attributes"
import {
  describeNeed,
  isOpenEnded,
  meets,
  parseAudit,
  type Audit,
  type Requirement
} from "@/lib/degreemap"
import { SAMPLE_AUDIT } from "@/lib/degreemap-sample"
import {
  auditBlocks,
  blockClasses,
  likelySchool,
  loadPrograms,
  missingConcentrations,
  overlaps,
  programBlock,
  type Block,
  type Program,
  type ProgramSection
} from "@/lib/programs"
import { cn } from "@/lib/utils"
import { useAllModules } from "@/hooks/use-all-modules"
import { useHydrated } from "@/hooks/use-hydrated"
import { Button } from "@/components/ui/button"
import { cardVariants } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { SectionHeading } from "@/components/header"
import { BlockCard } from "@/components/degreemap/block-card"
import { ClassList, TERM } from "@/components/degreemap/class-list"
import { NextClasses } from "@/components/degreemap/next-classes"
import { OverlapChart } from "@/components/degreemap/overlap-chart"
import {
  ConcentrationPrompt,
  CustomBlockForm,
  ProgramPicker
} from "@/components/degreemap/program-picker"

// Only the parsed requirements and taken class codes are kept, never the
// audit's text, name or ID.
const STORAGE_KEY = "degreemap-audit"

function RequirementCard({
  req,
  classes
}: {
  req: Requirement
  classes: AllModule[]
}) {
  return (
    <section className={cn(cardVariants(), "space-y-3 p-4")}>
      <div className="space-y-1">
        {req.block && (
          <p className="text-muted-foreground text-xs">{req.block}</p>
        )}
        <h3 className="font-semibold">{req.title}</h3>
        <p className="text-sm" title={`DegreeMAP: ${req.needed}`}>
          Still needed:{" "}
          {describeNeed(req, (codes) =>
            courseAttributes(codes).map((a) => a.name)
          )}
        </p>
        {req.attributes.length > 0 && (
          <a
            href={`/classes?requirement=${req.attributes[0]}`}
            className="text-primary inline-block text-sm font-medium hover:underline">
            Search all classes with this requirement
          </a>
        )}
      </div>
      {classes.length ? (
        <ClassList classes={classes} />
      ) : (
        <p className="text-muted-foreground text-sm">
          No matching classes in the schedule
          {isOpenEnded(req) ? "" : " this term"}. Check the Bulletin or ask your
          advisor.
        </p>
      )}
    </section>
  )
}

function AuditInput({ onAudit }: { onAudit: (a: Audit) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const hydrated = useHydrated()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [dragging, setDragging] = useState(false)
  const [pasting, setPasting] = useState(false)
  const [text, setText] = useState("")

  function accept(raw: string) {
    const audit = parseAudit(raw)
    if (!audit.requirements.length) {
      setError(
        "No “Still needed” requirements found. Save the audit from DegreeMAP as a PDF, or copy the whole page, and try again."
      )
      return
    }
    setError("")
    onAudit(audit)
  }

  async function read(file: File | undefined) {
    if (!file) return
    setBusy(true)
    setError("")
    try {
      const { readPdfText } = await import("@/lib/read-pdf-text")
      accept(await readPdfText(file))
    } catch {
      setError("That file could not be read as a PDF.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault()
        setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault()
        setDragging(false)
        read(e.dataTransfer.files[0])
      }}
      className={cn(
        "flex flex-col items-center gap-5 rounded-2xl border-2 border-dashed px-5 py-10 text-center transition-colors sm:py-14",
        dragging && "border-primary bg-primary-subtle"
      )}>
      <span className="bg-muted flex size-14 items-center justify-center rounded-full">
        <FileUp className="text-muted-foreground size-6" />
      </span>
      <div className="space-y-2">
        <h2 className="text-2xl font-bold tracking-tighter">
          {busy ? "Reading your audit..." : "Add your DegreeMAP audit"}
        </h2>
        <p className="text-muted-foreground mx-auto max-w-md text-sm leading-relaxed text-pretty">
          In DegreeMAP, open your audit and save it as a PDF (Print, then Save
          as PDF). Drop it here, or copy the whole page and paste it.
        </p>
      </div>
      <input
        ref={input}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={(e) => read(e.target.files?.[0])}
      />
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button
          disabled={busy || !hydrated}
          onClick={() => input.current?.click()}>
          <Upload /> Choose PDF
        </Button>
        <Button
          variant="outline"
          disabled={busy || !hydrated}
          onClick={() => setPasting(!pasting)}>
          <ClipboardPaste /> Paste text
        </Button>
        <Button
          variant="ghost"
          disabled={busy || !hydrated}
          onClick={() => accept(SAMPLE_AUDIT)}>
          Try an example
        </Button>
      </div>
      {pasting && (
        <div className="w-full max-w-xl space-y-2">
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={6}
            placeholder="Paste your DegreeMAP audit here"
            aria-label="DegreeMAP audit text"
          />
          <Button disabled={!text.trim()} onClick={() => accept(text)}>
            Read audit
          </Button>
        </div>
      )}
      <p className="text-muted-foreground max-w-md text-xs text-pretty">
        <Lock className="mr-1.5 inline size-3 align-[-2px]" />
        Your audit is read in your browser and never uploaded. Only the
        requirements are kept on this device, not your name or ID.
      </p>
      {error && <p className="text-destructive text-sm">{error}</p>}
    </div>
  )
}

const PROGRAMS_KEY = "degreemap-programs"
const CUSTOM_KEY = "degreemap-custom"

interface CustomBlock {
  name: string
  requirements: Requirement[]
}

function stored<T>(key: string, fallback: T): T {
  try {
    const saved = localStorage.getItem(key)
    return saved ? (JSON.parse(saved) as T) : fallback
  } catch {
    localStorage.removeItem(key)
    return fallback
  }
}

function store(key: string, value: unknown) {
  if (value === null || (Array.isArray(value) && !value.length))
    localStorage.removeItem(key)
  else localStorage.setItem(key, JSON.stringify(value))
}

export default function DegreemapPage() {
  const [audit, setAudit] = useState<Audit | null>(null)
  const [added, setAdded] = useState<string[]>([])
  const [custom, setCustom] = useState<CustomBlock[]>([])
  const [programs, setPrograms] = useState<Program[]>([])
  const [adding, setAdding] = useState<"" | "program" | "custom">("")
  const [selected, setSelected] = useState<[number, number] | null>(null)
  const [thisTerm, setThisTerm] = useState(true)
  const [acrossOnly, setAcrossOnly] = useState(false)
  const { modules, isLoading } = useAllModules()

  useEffect(() => {
    setAudit(stored<Audit | null>(STORAGE_KEY, null))
    setAdded(stored<string[]>(PROGRAMS_KEY, []))
    setCustom(stored<CustomBlock[]>(CUSTOM_KEY, []))
  }, [])

  // Programs load when one is added, or to offer a concentration for the
  // audit's major.
  const hasMajor = !!audit?.requirements.some((r) => /^major\b/i.test(r.block))
  useEffect(() => {
    if ((added.length || hasMajor) && !programs.length)
      loadPrograms().then(setPrograms)
  }, [added, hasMajor, programs.length])

  function save(a: Audit | null) {
    setAudit(a)
    store(STORAGE_KEY, a)
    setSelected(null)
  }
  function saveAdded(next: string[]) {
    setAdded(next)
    store(PROGRAMS_KEY, next)
    setSelected(null)
  }
  function saveCustom(next: CustomBlock[]) {
    setCustom(next)
    store(CUSTOM_KEY, next)
    setSelected(null)
  }

  const taken = useMemo(() => audit?.taken ?? [], [audit])
  const pool = useMemo(() => {
    const done = new Set(taken)
    return modules.filter(
      (m) => !done.has(m.code) && (!thisTerm || m.isCurrentSemester !== false)
    )
  }, [modules, taken, thisTerm])

  const { perReq, doubles } = useMemo(() => {
    if (!audit) return { perReq: [], doubles: [] }
    const perReq = audit.requirements.map((req) =>
      pool.filter((m) => meets(req, m.code, m.attributes))
    )
    const counts = new Map<string, { m: AllModule; reqs: Requirement[] }>()
    perReq.forEach((classes, i) => {
      for (const m of classes) {
        const entry = counts.get(m.code) ?? { m, reqs: [] }
        entry.reqs.push(audit.requirements[i])
        counts.set(m.code, entry)
      }
    })
    const doubles = [...counts.values()]
      .filter((e) => e.reqs.length > 1)
      .sort(
        (a, b) =>
          b.reqs.length - a.reqs.length || a.m.code.localeCompare(b.m.code)
      )
    return { perReq, doubles }
  }, [audit, pool])

  // Everything to compare: the audit's blocks, then added programs, then
  // your own concentrations.
  const programByName = useMemo(
    () => new Map(programs.map((p) => [p.name, p])),
    [programs]
  )
  const extra = useMemo(() => {
    const list: { block: Block; sections?: ProgramSection[] }[] = []
    for (const name of added) {
      const p = programByName.get(name)
      if (p) list.push({ block: programBlock(p), sections: p.sections })
    }
    custom.forEach((c, i) =>
      list.push({
        block: {
          id: `custom:${i}:${c.name}`,
          name: c.name,
          source: "custom",
          requirements: c.requirements
        }
      })
    )
    return list
  }, [added, custom, programByName])

  const { blocks, classes } = useMemo(() => {
    const all = [
      ...(audit ? auditBlocks(audit.requirements) : []),
      ...extra.map((e) => e.block)
    ]
    const classes = all.map((b) => blockClasses(b, pool))
    const blocks = all.map((b) => ({
      ...b,
      // University-wide requirements (general education) have no school.
      school:
        b.school ??
        (b.source === "audit" && !b.kind
          ? undefined
          : likelySchool(blockClasses(b, modules.length ? modules : pool)))
    }))
    return { blocks, classes }
  }, [audit, extra, pool, modules])

  const pairs = useMemo(() => overlaps(classes), [classes])
  const missing = useMemo(
    () => missingConcentrations(blocks, programs),
    [blocks, programs]
  )
  const cross = (a: number, b: number) =>
    !!blocks[a]?.school &&
    !!blocks[b]?.school &&
    blocks[a].school !== blocks[b].school
  const top = pairs
    .filter((p) => p.shared.length > 0 && (!acrossOnly || cross(p.a, p.b)))
    .slice(0, 8)
  const current =
    selected && pairs.find((p) => p.a === selected[0] && p.b === selected[1])

  const reqsOf = new Map(doubles.map((d) => [d.m.code, d.reqs]))
  const n = audit?.requirements.length ?? 0

  return (
    <div className="space-y-8">
      {audit ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm">
            {audit.degree && (
              <span className="font-semibold">{audit.degree} · </span>
            )}
            {n} {n === 1 ? "requirement" : "requirements"} still needed
          </p>
          <Button variant="outline" size="sm" onClick={() => save(null)}>
            <X /> Clear audit
          </Button>
        </div>
      ) : (
        <AuditInput onAudit={save} />
      )}

      <section className="bg-muted space-y-4 rounded-2xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <SectionHeading>Add a major, minor or concentration</SectionHeading>
            <p className="text-muted-foreground max-w-2xl text-sm text-pretty">
              Compare another program with your audit, or fill in a
              concentration DegreeMAP leaves blank. Programs come from the
              2026–27 Bulletin, read automatically, so check the Bulletin for
              the exact rules.
            </p>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={thisTerm} onCheckedChange={setThisTerm} />
            Only classes offered in {TERM}
          </label>
        </div>
        {missing.map((m) => (
          <ConcentrationPrompt
            key={m.field}
            field={m.field}
            options={m.options}
            onPick={(p) => saveAdded([...added, p.name])}
          />
        ))}
        <div className="flex flex-wrap gap-2">
          <Button
            variant={adding === "program" ? "default" : "outline"}
            size="sm"
            onClick={() => setAdding(adding === "program" ? "" : "program")}>
            <Plus /> From the Bulletin
          </Button>
          <Button
            variant={adding === "custom" ? "default" : "outline"}
            size="sm"
            onClick={() => setAdding(adding === "custom" ? "" : "custom")}>
            <PencilLine /> Enter your own concentration
          </Button>
        </div>
        {adding === "program" && (
          <ProgramPicker
            added={added}
            onAdd={(p) => {
              loadPrograms().then(setPrograms)
              saveAdded([...added, p.name])
            }}
          />
        )}
        {adding === "custom" && (
          <CustomBlockForm
            onAdd={(name, requirements) => {
              saveCustom([...custom, { name, requirements }])
              setAdding("")
            }}
          />
        )}
        {extra.length > 0 && (
          <div className="grid gap-3">
            {extra.map(({ block, sections }) => (
              <BlockCard
                key={block.id}
                block={{
                  ...block,
                  school: blocks.find((b) => b.id === block.id)?.school
                }}
                sections={sections}
                pool={pool}
                taken={taken}
                onRemove={() =>
                  block.source === "program"
                    ? saveAdded(added.filter((a) => a !== block.name))
                    : saveCustom(
                        custom.filter(
                          (_, i) => `custom:${i}:${custom[i].name}` !== block.id
                        )
                      )
                }
              />
            ))}
          </div>
        )}
      </section>

      {blocks.length > 1 && !isLoading && (
        <section className="space-y-4">
          <div className="space-y-1">
            <SectionHeading>How your programs overlap</SectionHeading>
            <p className="text-muted-foreground max-w-2xl text-sm text-pretty">
              Each square is the number of classes
              {thisTerm ? ` offered in ${TERM}` : ""} that count toward both
              programs; the stronger the blue, the more they share. Select a
              square to see the classes.
            </p>
          </div>
          <div className={cn(cardVariants(), "p-4")}>
            <OverlapChart
              blocks={blocks}
              classes={classes}
              selected={selected}
              onSelect={setSelected}
            />
          </div>
          {pairs.some((p) => p.shared.length > 0) && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-sm font-semibold">Biggest overlaps</h3>
                <label className="flex items-center gap-2 text-sm">
                  <Switch
                    checked={acrossOnly}
                    onCheckedChange={setAcrossOnly}
                  />
                  Across schools only
                </label>
              </div>
              {top.length === 0 && (
                <p className="text-muted-foreground text-sm">
                  None of your programs from different schools share a class
                  {thisTerm ? ` in ${TERM}` : ""}.
                </p>
              )}
              <ol className="bg-muted overflow-hidden rounded-xl">
                {top.map((p) => (
                  <li
                    key={`${p.a}-${p.b}`}
                    className="border-background border-b-2 last:border-b-0">
                    <button
                      type="button"
                      aria-pressed={
                        !!current && current.a === p.a && current.b === p.b
                      }
                      onClick={() => setSelected([p.a, p.b])}
                      className={cn(
                        "hover:bg-accent flex w-full flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 text-left text-sm transition-colors",
                        current &&
                          current.a === p.a &&
                          current.b === p.b &&
                          "bg-accent"
                      )}>
                      <span className="min-w-0 flex-1">
                        {blocks[p.a].name}{" "}
                        <span className="text-muted-foreground">+</span>{" "}
                        {blocks[p.b].name}
                      </span>
                      {cross(p.a, p.b) && (
                        <span className="bg-primary-subtle text-primary rounded-full px-2 py-0.5 text-xs font-medium">
                          {blocks[p.a].school} + {blocks[p.b].school}
                        </span>
                      )}
                      <span className="font-semibold tabular-nums">
                        {p.shared.length}
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          )}
          {current && (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold">
                {current.shared.length} classes for both{" "}
                {blocks[current.a].name} and {blocks[current.b].name}
              </h3>
              <p className="text-muted-foreground text-xs">
                Whether a class may count toward both is up to your schools;
                check with your advisor.
              </p>
              <ClassList classes={current.shared} />
            </div>
          )}
        </section>
      )}

      {blocks.length > 0 && !isLoading && (
        <NextClasses blocks={blocks} modules={modules} taken={taken} />
      )}

      {audit && !isLoading && (
        <section className="bg-muted space-y-3 rounded-2xl p-5">
          <SectionHeading>Classes that count twice</SectionHeading>
          <p className="text-muted-foreground text-sm text-pretty">
            Each of these meets more than one requirement you still need. Your
            school decides whether a class may count twice, so check your
            DegreeMAP or ask your advisor.
          </p>
          {doubles.length ? (
            <ClassList
              classes={doubles.map((d) => d.m)}
              extra={(m) => (
                <span className="flex flex-wrap gap-1.5">
                  {reqsOf.get(m.code)?.map((r, i) => (
                    <span
                      key={i}
                      className="bg-primary-subtle text-primary rounded-full px-2 py-0.5 text-xs font-medium">
                      {r.title}
                    </span>
                  ))}
                </span>
              )}
            />
          ) : (
            <p className="text-muted-foreground text-sm">
              No class meets more than one of your remaining requirements
              {thisTerm ? ` in ${TERM}` : ""}.
            </p>
          )}
        </section>
      )}

      {audit && (
        <section className="space-y-3">
          <SectionHeading>Still needed</SectionHeading>
          <div className="grid gap-3">
            {audit.requirements.map((req, i) => (
              <RequirementCard key={i} req={req} classes={perReq[i] ?? []} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
