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

import { leastClasses } from "@/lib/least-classes"
import { parseAudit, type Audit, type Requirement } from "@/lib/degreemap"
import { SAMPLE_AUDIT } from "@/lib/degreemap-sample"
import { creditCodes, NO_CREDITS, type Credits } from "@/lib/transcript"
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
import { usePrerequisiteGraph } from "@/hooks/use-prerequisite-graph"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { SectionHeading } from "@/components/header"
import { OverlapCompare } from "@/components/degreemap/overlap-compare"
import { CreditsCard } from "@/components/degreemap/credits"
import { MinimumClasses } from "@/components/degreemap/minimum-classes"
import {
  RequirementsTab,
  Stat,
  SuggestionsTab
} from "@/components/degreemap/planner"
import {
  ConcentrationPrompt,
  CustomBlockForm,
  ProgramPicker
} from "@/components/degreemap/program-picker"

// Only the parsed requirements and taken class codes are kept, never the
// audit's text, name or ID.
const STORAGE_KEY = "degreemap-audit"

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
const CREDITS_KEY = "degreemap-credits"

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
  const [credits, setCredits] = useState<Credits>(NO_CREDITS)
  const [programs, setPrograms] = useState<Program[]>([])
  const [adding, setAdding] = useState<"" | "program" | "custom">("")
  const [tab, setTab] = useState("minimum")
  const { modules, isLoading } = useAllModules()

  useEffect(() => {
    setAudit(stored<Audit | null>(STORAGE_KEY, null))
    setAdded(stored<string[]>(PROGRAMS_KEY, []))
    setCustom(stored<CustomBlock[]>(CUSTOM_KEY, []))
    setCredits(stored<Credits>(CREDITS_KEY, NO_CREDITS))
  }, [])

  // Programs load once there is anything to plan: for concentrations, the
  // fewest-classes ranking and added programs.
  const planning = !!audit || added.length > 0 || custom.length > 0
  useEffect(() => {
    if (planning && !programs.length) loadPrograms().then(setPrograms)
  }, [planning, programs.length])

  function save(a: Audit | null) {
    setAudit(a)
    store(STORAGE_KEY, a)
  }
  function saveAdded(next: string[]) {
    setAdded(next)
    store(PROGRAMS_KEY, next)
  }
  function saveCredits(next: Credits) {
    setCredits(next)
    store(CREDITS_KEY, next.codes.length || next.ap.length ? next : null)
  }
  function saveCustom(next: CustomBlock[]) {
    setCustom(next)
    store(CUSTOM_KEY, next)
  }

  // Classes the audit shows, plus AP and transcript credit.
  const taken = useMemo(
    () => [...new Set([...(audit?.taken ?? []), ...creditCodes(credits)])],
    [audit, credits]
  )
  const pool = useMemo(() => {
    const done = new Set(taken)
    return modules.filter(
      (m) => !done.has(m.code) && m.isCurrentSemester !== false
    )
  }, [modules, taken])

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
  const graph = usePrerequisiteGraph()
  const plan = useMemo(
    () =>
      graph && !isLoading ? leastClasses(blocks, modules, taken, graph) : null,
    [blocks, modules, taken, graph, isLoading]
  )
  const left = plan?.rows.filter((r) => !r.skipped && r.left > 0).length ?? 0
  const twice = plan?.picks.filter((p) => p.shared).length ?? 0

  function remove(b: Block) {
    if (b.source === "program") saveAdded(added.filter((a) => a !== b.name))
    else saveCustom(custom.filter((c, i) => `custom:${i}:${c.name}` !== b.id))
  }

  const addPanel = (
    <div className="bg-background space-y-3 rounded-xl p-4">
      <div className="flex flex-wrap gap-2">
        <Button
          variant={adding === "program" ? "default" : "outline"}
          size="sm"
          onClick={() => setAdding("program")}>
          From the Bulletin
        </Button>
        <Button
          variant={adding === "custom" ? "default" : "outline"}
          size="sm"
          onClick={() => setAdding("custom")}>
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
    </div>
  )

  if (!blocks.length)
    return (
      <div className="space-y-6">
        <AuditInput onAudit={save} />
        <div className="space-y-3">
          <p className="text-muted-foreground text-center text-sm">
            No audit? Add a major or minor to plan with instead.
          </p>
          {addPanel}
        </div>
      </div>
    )

  return (
    <div className="space-y-6">
      <section className="bg-muted space-y-4 rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 space-y-0.5">
            <SectionHeading>Your plan</SectionHeading>
            <p className="text-muted-foreground text-sm">
              {audit
                ? `From your DegreeMAP audit${audit.degree ? `, ${audit.degree}` : ""}`
                : "No DegreeMAP audit added"}
            </p>
          </div>
          {audit ? (
            <Button variant="outline" size="sm" onClick={() => save(null)}>
              <X /> Clear audit
            </Button>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-2">
          {blocks.map((b) => (
            <span
              key={b.id}
              className="bg-background flex items-center gap-1 rounded-full py-1 pr-1 pl-3 text-sm">
              {b.name}
              {b.source !== "audit" ? (
                <button
                  type="button"
                  aria-label={`Remove ${b.name}`}
                  onClick={() => remove(b)}
                  className="text-muted-foreground hover:text-foreground hover:bg-accent flex size-6 items-center justify-center rounded-full">
                  <X className="size-3.5" />
                </button>
              ) : (
                <span className="w-2" />
              )}
            </span>
          ))}
          <Button
            variant={adding ? "default" : "outline"}
            size="sm"
            className="rounded-full"
            onClick={() => setAdding(adding ? "" : "program")}>
            <Plus /> Add a major, minor or concentration
          </Button>
        </div>
        {adding && addPanel}

        {missing.map((m) => (
          <ConcentrationPrompt
            key={m.field}
            field={m.field}
            options={m.options}
            onPick={(p) => saveAdded([...added, p.name])}
          />
        ))}

        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          <Stat value={left} label="requirements left" />
          <Stat
            value={plan?.picks.length ?? 0}
            label="classes left, at least"
          />
          <Stat value={twice} label="of them count twice" />
        </div>
      </section>

      <CreditsCard credits={credits} onChange={saveCredits} />

      {!audit && <AuditInput onAudit={save} />}

      {!plan ? (
        <p className="text-muted-foreground text-sm">
          Working out your plan...
        </p>
      ) : (
        <Tabs value={tab} onValueChange={setTab} className="gap-4">
          <div className="overflow-x-auto">
            <TabsList>
              <TabsTrigger value="minimum">Minimum classes</TabsTrigger>
              <TabsTrigger value="requirements">Requirements</TabsTrigger>
              <TabsTrigger value="suggest">Suggested minors</TabsTrigger>
              {blocks.length > 1 && (
                <TabsTrigger value="overlap">Overlap</TabsTrigger>
              )}
            </TabsList>
          </div>
          <TabsContent value="requirements">
            <RequirementsTab
              blocks={blocks}
              plan={plan}
              modules={modules}
              onRemove={remove}
            />
          </TabsContent>
          <TabsContent value="minimum">
            <MinimumClasses
              blocks={blocks}
              plan={plan}
              modules={modules}
              taken={taken}
              graph={graph}
            />
          </TabsContent>
          <TabsContent value="suggest">
            <SuggestionsTab
              blocks={blocks}
              plan={plan}
              modules={modules}
              taken={taken}
              programs={programs}
              graph={graph}
              onAdd={(p) => saveAdded([...added, p.name])}
            />
          </TabsContent>
          {blocks.length > 1 && (
            <TabsContent value="overlap">
              <OverlapCompare
                blocks={blocks}
                classes={classes}
                pairs={pairs}
                thisTerm
              />
            </TabsContent>
          )}
        </Tabs>
      )}

      <p className="text-muted-foreground text-xs text-pretty">
        An estimate from the 2026–27 Bulletin, your audit and your credit, not
        an official plan. Prerequisites can also need a placement test, a
        minimum grade or permission, and your schools decide what may count
        twice, so go over it with your advisor.
      </p>
    </div>
  )
}
