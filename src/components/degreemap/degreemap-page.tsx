"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { ClipboardPaste, FileUp, Lock, Upload, X } from "lucide-react"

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
import { formatCount, formatCredits } from "@/lib/format"
import { getModuleUrl } from "@/lib/module-url"
import { latestSemester, latestYear, termLabel } from "@/lib/semesters"
import { cn } from "@/lib/utils"
import { useAllModules } from "@/hooks/use-all-modules"
import { useHydrated } from "@/hooks/use-hydrated"
import { Button } from "@/components/ui/button"
import { cardVariants, controlOnCard } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { SectionHeading } from "@/components/header"
import ModsAddToTimetableButton from "@/components/mods/mods-add-to-timetable-button"
import ModsFavouriteButton from "@/components/mods/mods-favourite-button"
import ModsPrerequisiteButton from "@/components/mods/mods-prerequisite-button"

// Only the parsed requirements and taken class codes are kept, never the
// audit's text, name or ID.
const STORAGE_KEY = "degreemap-audit"
const FIRST = 5
const TERM = termLabel(latestYear, latestSemester)

const button = cn(
  controlOnCard,
  "size-8 rounded-full motion-safe:enabled:active:scale-[0.96]"
)

/** A class: code, full title and credits, with the usual buttons. */
function ClassRow({
  m,
  children
}: {
  m: AllModule
  children?: React.ReactNode
}) {
  return (
    <div className="flex items-start gap-2 pr-3">
      <a
        href={getModuleUrl(m.code)}
        className="hover:bg-accent flex min-w-0 flex-1 flex-col gap-1 px-4 py-3 transition-colors">
        <span className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
          <span className="text-muted-foreground font-mono text-xs">
            {m.code}
          </span>
          <span className="text-sm font-medium">{m.title}</span>
          {m.au && (
            <span className="text-muted-foreground text-xs">
              {formatCredits(m.au)}
            </span>
          )}
          {m.isCurrentSemester === false && (
            <span className="text-muted-foreground text-xs">
              Not offered in {TERM}
            </span>
          )}
        </span>
        {children}
      </a>
      <div className="flex shrink-0 items-center gap-1.5 pt-2">
        <ModsPrerequisiteButton
          moduleKey={m.code}
          title={m.title}
          className={button}
        />
        {m.isCurrentSemester !== false && (
          <ModsAddToTimetableButton
            moduleKey={m.code}
            year={latestYear}
            semester={latestSemester}
            showText={false}
            triggerClassName={cn(button, "text-muted-foreground p-0")}
            triggerVariant="ghost"
          />
        )}
        <ModsFavouriteButton moduleKey={m.code} className={button} />
      </div>
    </div>
  )
}

function ClassList({
  classes,
  extra
}: {
  classes: AllModule[]
  /** Shown under each row, e.g. the requirements a class counts toward. */
  extra?: (m: AllModule) => React.ReactNode
}) {
  const [all, setAll] = useState(false)
  const shown = all ? classes : classes.slice(0, FIRST)
  return (
    <div className="bg-background overflow-hidden rounded-xl">
      {shown.map((m) => (
        <div key={m.code} className="border-muted border-b-2 last:border-b-0">
          <ClassRow m={m}>{extra?.(m)}</ClassRow>
        </div>
      ))}
      {classes.length > shown.length && (
        <button
          type="button"
          onClick={() => setAll(true)}
          className="text-muted-foreground hover:text-foreground w-full px-4 py-2.5 text-left text-sm font-medium">
          Show {formatCount(classes.length - shown.length)} more
        </button>
      )}
    </div>
  )
}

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

export default function DegreemapPage() {
  const [audit, setAudit] = useState<Audit | null>(null)
  const [thisTerm, setThisTerm] = useState(true)
  const { modules, isLoading } = useAllModules()

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) setAudit(JSON.parse(saved))
    } catch {
      localStorage.removeItem(STORAGE_KEY)
    }
  }, [])

  function save(a: Audit | null) {
    setAudit(a)
    if (a) localStorage.setItem(STORAGE_KEY, JSON.stringify(a))
    else localStorage.removeItem(STORAGE_KEY)
  }

  const { perReq, doubles } = useMemo(() => {
    if (!audit) return { perReq: [], doubles: [] }
    const taken = new Set(audit.taken)
    const pool = modules.filter(
      (m) => !taken.has(m.code) && (!thisTerm || m.isCurrentSemester !== false)
    )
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
  }, [audit, modules, thisTerm])

  if (!audit) return <AuditInput onAudit={save} />

  const reqsOf = new Map(doubles.map((d) => [d.m.code, d.reqs]))
  const n = audit.requirements.length

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm">
          {audit.degree && (
            <span className="font-semibold">{audit.degree} · </span>
          )}
          {n} {n === 1 ? "requirement" : "requirements"} still needed
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={thisTerm} onCheckedChange={setThisTerm} />
            Only classes offered in {TERM}
          </label>
          <Button variant="outline" size="sm" onClick={() => save(null)}>
            <X /> Clear audit
          </Button>
        </div>
      </div>

      {!isLoading && (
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

      <section className="space-y-3">
        <SectionHeading>Still needed</SectionHeading>
        <div className="grid gap-3">
          {audit.requirements.map((req, i) => (
            <RequirementCard key={i} req={req} classes={perReq[i] ?? []} />
          ))}
        </div>
      </section>
    </div>
  )
}
