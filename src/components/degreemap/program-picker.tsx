"use client"

import { useEffect, useMemo, useState } from "react"
import { Plus, Search } from "lucide-react"

import { MODULE_FACULTY } from "@/lib/module-constants"
import { parseNeeded, type Requirement } from "@/lib/degreemap"
import {
  concentrationName,
  loadPrograms,
  type Program,
  type ProgramKind
} from "@/lib/programs"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select"

const KINDS: { value: ProgramKind | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "major", label: "Majors" },
  { value: "minor", label: "Minors" },
  { value: "concentration", label: "Concentrations" }
]

export const schoolName = (code?: string) =>
  (code && MODULE_FACULTY[code as keyof typeof MODULE_FACULTY]) || ""

/** Search the Bulletin's majors, minors and concentrations and add one. */
export function ProgramPicker({
  added,
  onAdd
}: {
  added: string[]
  onAdd: (p: Program) => void
}) {
  const [programs, setPrograms] = useState<Program[]>([])
  const [query, setQuery] = useState("")
  const [kind, setKind] = useState<ProgramKind | "all">("all")

  useEffect(() => {
    loadPrograms().then(setPrograms)
  }, [])

  const results = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean)
    return programs
      .filter((p) => kind === "all" || p.kind === kind)
      .filter((p) => !added.includes(p.name))
      .filter((p) => {
        const text =
          `${p.name} ${p.school} ${schoolName(p.school)}`.toLowerCase()
        return words.every((w) => text.includes(w))
      })
      .slice(0, 8)
  }, [programs, query, kind, added])

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {KINDS.map((k) => (
          <button
            key={k.value}
            type="button"
            aria-pressed={kind === k.value}
            onClick={() => setKind(k.value)}
            className={cn(
              "hover:bg-accent rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
              kind === k.value
                ? "bg-primary-subtle text-primary"
                : "bg-background"
            )}>
            {k.label}
          </button>
        ))}
      </div>
      <div className="relative">
        <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search programs, e.g. economics minor"
          aria-label="Search majors, minors and concentrations"
          className="bg-background pl-9"
        />
      </div>
      {programs.length > 0 && (
        <ul className="bg-background overflow-hidden rounded-xl">
          {results.map((p) => (
            <li
              key={p.name}
              className="border-muted border-b-2 last:border-b-0">
              <button
                type="button"
                onClick={() => onAdd(p)}
                className="hover:bg-accent flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors">
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{p.name}</span>
                  <span className="text-muted-foreground block text-xs">
                    {schoolName(p.school)}
                  </span>
                </span>
                <Plus className="text-muted-foreground size-4 shrink-0" />
              </button>
            </li>
          ))}
          {results.length === 0 && (
            <li className="text-muted-foreground px-4 py-3 text-sm">
              No program matches. Try another word, or add your own below.
            </li>
          )}
        </ul>
      )}
    </div>
  )
}

interface Row {
  title: string
  courses: string
  count: string
}

const EMPTY: Row = { title: "", courses: "", count: "1" }

/**
 * Your own block of requirements, for a concentration (or anything else)
 * DegreeMAP leaves blank: a name, then lines of "N classes from <courses>",
 * written the way DegreeMAP writes them ("IAFF 3@ or PSC 2449").
 */
export function CustomBlockForm({
  onAdd
}: {
  onAdd: (name: string, requirements: Requirement[]) => void
}) {
  const [name, setName] = useState("")
  const [rows, setRows] = useState<Row[]>([{ ...EMPTY }])
  const [error, setError] = useState("")

  const set = (i: number, patch: Partial<Row>) =>
    setRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)))

  function submit() {
    const reqs: Requirement[] = []
    for (const r of rows) {
      if (!r.courses.trim()) continue
      const n = Math.max(1, parseInt(r.count, 10) || 1)
      const parsed = parseNeeded(`${n} Classes in ${r.courses}`)
      if (!parsed?.courses.length) {
        setError(
          `“${r.courses}” isn't a list of courses. Write them like IAFF 2190 or PSC 2449, or IAFF 3@ for any 3000-level IAFF class.`
        )
        return
      }
      reqs.push({
        title: r.title.trim() || r.courses.trim(),
        block: name.trim() || "My concentration",
        needed: `${n} Classes in ${r.courses.trim()}`,
        ...parsed
      })
    }
    if (!reqs.length) {
      setError("Add at least one line of courses.")
      return
    }
    setError("")
    onAdd(name.trim() || "My concentration", reqs)
    setName("")
    setRows([{ ...EMPTY }])
  }

  return (
    <div className="space-y-3">
      <Input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Name, e.g. Security Policy concentration"
        aria-label="Name of the concentration"
        className="bg-background"
      />
      {rows.map((r, i) => (
        <div key={i} className="grid gap-2 sm:grid-cols-[5rem_1fr_1.4fr]">
          <Input
            type="number"
            min={1}
            value={r.count}
            onChange={(e) => set(i, { count: e.target.value })}
            aria-label="How many classes"
            className="bg-background"
          />
          <Input
            value={r.title}
            onChange={(e) => set(i, { title: e.target.value })}
            placeholder="Requirement, e.g. Supporting courses"
            aria-label="Requirement name"
            className="bg-background"
          />
          <Input
            value={r.courses}
            onChange={(e) => set(i, { courses: e.target.value })}
            placeholder="Courses, e.g. IAFF 3@ or PSC 2449"
            aria-label="Courses that count"
            className="bg-background"
          />
        </div>
      ))}
      <p className="text-muted-foreground text-xs">
        How many classes, a name, and the courses that count. Use @ for any
        number: HIST 3@ is any 3000-level history class.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setRows([...rows, { ...EMPTY }])}>
          <Plus /> Another requirement
        </Button>
        <Button size="sm" onClick={submit}>
          Add concentration
        </Button>
      </div>
      {error && <p className="text-destructive text-sm">{error}</p>}
    </div>
  )
}

/**
 * For a major with no concentration yet (DegreeMAP leaves it blank until you
 * declare one): pick one from the Bulletin to plan with.
 */
export function ConcentrationPrompt({
  field,
  options,
  onPick
}: {
  field: string
  options: Program[]
  onPick: (p: Program) => void
}) {
  return (
    <div className="bg-primary-subtle flex flex-col gap-3 rounded-xl p-4 sm:flex-row sm:items-center">
      <p className="flex-1 text-sm text-pretty">
        <span className="font-semibold">No {field} concentration yet.</span>{" "}
        Pick the one you are thinking about to plan with it.
      </p>
      <Select
        onValueChange={(name) => {
          const p = options.find((o) => o.name === name)
          if (p) onPick(p)
        }}>
        <SelectTrigger
          className="bg-background w-full sm:w-64"
          aria-label={`Choose a ${field} concentration`}>
          <SelectValue placeholder="Choose a concentration" />
        </SelectTrigger>
        <SelectContent>
          {options.map((p) => (
            <SelectItem key={p.name} value={p.name}>
              {concentrationName(p)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
