"use client"

import { useRef, useState } from "react"
import { ClipboardPaste, Lock, Plus, Upload, X } from "lucide-react"

import {
  AP_EXAMS,
  apCodes,
  isElective,
  parseTranscript,
  type Credits
} from "@/lib/transcript"
import { useHydrated } from "@/hooks/use-hydrated"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { SectionHeading } from "@/components/header"

const spaced = (code: string) => code.replace(/^([A-Z]+)/, "$1 ")

function Chip({
  children,
  label,
  onRemove
}: {
  children: React.ReactNode
  label: string
  onRemove: () => void
}) {
  return (
    <span className="bg-background flex items-center gap-1 rounded-full py-1 pr-1 pl-3 text-sm">
      {children}
      <button
        type="button"
        aria-label={label}
        onClick={onRemove}
        className="text-muted-foreground hover:text-foreground hover:bg-accent flex size-6 items-center justify-center rounded-full">
        <X className="size-3.5" />
      </button>
    </span>
  )
}

/**
 * AP scores and transcript classes, counted as taken. Added by hand or read
 * from a transcript; only codes and exam scores are kept.
 */
export function CreditsCard({
  credits,
  onChange
}: {
  credits: Credits
  onChange: (c: Credits) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const hydrated = useHydrated()
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState("")
  const [pasting, setPasting] = useState(false)
  const [text, setText] = useState("")
  const [exam, setExam] = useState("")
  const [score, setScore] = useState("")

  function addAp(list: Credits["ap"], next: Credits["ap"]) {
    const by = new Map(list.map((a) => [a.exam, a.score]))
    for (const a of next) by.set(a.exam, a.score)
    return [...by].map(([exam, score]) => ({ exam, score }))
  }

  function accept(raw: string) {
    const found = parseTranscript(raw)
    if (!found.codes.length && !found.ap.length) {
      setNote(
        "No classes or AP scores found. Save your unofficial transcript as a PDF, or copy the whole page, and try again."
      )
      return
    }
    const codes = [...new Set([...credits.codes, ...found.codes])]
    onChange({ codes, ap: addAp(credits.ap, found.ap) })
    setNote(
      `Found ${found.codes.length} ${found.codes.length === 1 ? "class" : "classes"} and ${found.ap.length} AP ${found.ap.length === 1 ? "score" : "scores"}.`
    )
    setPasting(false)
    setText("")
  }

  async function read(file: File | undefined) {
    if (!file) return
    setBusy(true)
    setNote("")
    try {
      const { readPdfText } = await import("@/lib/read-pdf-text")
      accept(await readPdfText(file))
    } catch {
      setNote("That file could not be read as a PDF.")
    } finally {
      setBusy(false)
      if (input.current) input.current.value = ""
    }
  }

  return (
    <section className="bg-muted space-y-4 rounded-2xl p-4 sm:p-5">
      <div className="space-y-0.5">
        <SectionHeading>AP and transfer credit</SectionHeading>
        <p className="text-muted-foreground text-sm text-pretty">
          Classes you have credit for count toward your requirements. Add your
          unofficial transcript or your AP scores.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <input
          ref={input}
          type="file"
          accept="application/pdf,.pdf"
          className="hidden"
          onChange={(e) => read(e.target.files?.[0])}
        />
        <Button
          size="sm"
          variant="outline"
          disabled={busy || !hydrated}
          onClick={() => input.current?.click()}>
          <Upload /> {busy ? "Reading..." : "Add transcript PDF"}
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={busy || !hydrated}
          onClick={() => setPasting(!pasting)}>
          <ClipboardPaste /> Paste transcript
        </Button>
      </div>
      {pasting && (
        <div className="space-y-2">
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={5}
            placeholder="Paste your transcript or AP score report here"
            aria-label="Transcript text"
            className="bg-background"
          />
          <Button
            size="sm"
            disabled={!text.trim()}
            onClick={() => accept(text)}>
            Read transcript
          </Button>
        </div>
      )}

      <div className="flex flex-col gap-2 sm:flex-row">
        <Select value={exam} onValueChange={setExam}>
          <SelectTrigger
            className="bg-background w-full sm:w-80"
            aria-label="AP exam">
            <SelectValue placeholder="AP exam" />
          </SelectTrigger>
          <SelectContent>
            {AP_EXAMS.map((e) => (
              <SelectItem key={e} value={e}>
                {e}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="flex gap-2">
          <Select value={score} onValueChange={setScore}>
            <SelectTrigger className="bg-background w-28" aria-label="AP score">
              <SelectValue placeholder="Score" />
            </SelectTrigger>
            <SelectContent>
              {[5, 4, 3, 2, 1].map((s) => (
                <SelectItem key={s} value={String(s)}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            size="sm"
            className="h-9"
            disabled={!exam || !score}
            onClick={() => {
              onChange({
                ...credits,
                ap: addAp(credits.ap, [{ exam, score: Number(score) }])
              })
              setExam("")
              setScore("")
            }}>
            <Plus /> Add score
          </Button>
        </div>
      </div>

      {(credits.ap.length > 0 || credits.codes.length > 0) && (
        <div className="flex flex-wrap gap-2">
          {credits.ap.map((a) => {
            const codes = apCodes(a.exam, a.score)
            const classes = codes.filter((c) => !isElective(c))
            return (
              <Chip
                key={a.exam}
                label={`Remove AP ${a.exam}`}
                onRemove={() =>
                  onChange({
                    ...credits,
                    ap: credits.ap.filter((x) => x.exam !== a.exam)
                  })
                }>
                <span>
                  AP {a.exam}: {a.score}
                  <span className="text-muted-foreground">
                    {" · "}
                    {!codes.length
                      ? "no GW credit"
                      : classes.length
                        ? classes.map(spaced).join(", ")
                        : "elective credit"}
                  </span>
                </span>
              </Chip>
            )
          })}
          {credits.codes.length > 0 && (
            <Chip
              label="Remove the classes from your transcript"
              onRemove={() => onChange({ ...credits, codes: [] })}>
              {credits.codes.length}{" "}
              {credits.codes.length === 1 ? "class" : "classes"} from your
              transcript
            </Chip>
          )}
        </div>
      )}

      {note && <p className="text-sm text-pretty">{note}</p>}
      <p className="text-muted-foreground text-xs text-pretty">
        <Lock className="mr-1.5 inline size-3 align-[-2px]" />
        Read in your browser and never uploaded. Only class codes and AP scores
        are kept on this device. Credit follows the Bulletin&apos;s AP chart;
        your official record decides.
      </p>
    </section>
  )
}
