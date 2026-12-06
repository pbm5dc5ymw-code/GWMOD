"use client"

import { useState } from "react"
import { Check, ChevronRight, X } from "lucide-react"

import type { AllModule } from "@/types/mods"
import { describeNeed, meets, type Requirement } from "@/lib/degreemap"
import { sectionSize, type Block, type ProgramSection } from "@/lib/programs"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { cardVariants } from "@/components/ui/card"
import { ClassList, TERM } from "@/components/degreemap/class-list"
import { schoolName } from "@/components/degreemap/program-picker"

const KIND_LABEL = {
  major: "Major",
  minor: "Minor",
  concentration: "Concentration"
}

function RequirementRow({
  req,
  section,
  pool,
  taken
}: {
  req: Requirement
  section?: ProgramSection
  pool: AllModule[]
  taken: string[]
}) {
  const [open, setOpen] = useState(false)
  const done = taken.filter((code) => meets(req, code))
  const classes = pool.filter((m) => meets(req, m.code, m.attributes))
  const met = section?.count !== undefined && done.length >= req.count
  return (
    <li className="space-y-2 py-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p className="text-sm font-medium">
          {met && (
            <Check className="text-success mr-1 inline size-4 align-[-3px]" />
          )}
          {req.title}
        </p>
        <p className="text-muted-foreground text-xs">
          {section ? sectionSize(section) : describeNeed(req)}
        </p>
      </div>
      {done.length > 0 && (
        <p className="text-muted-foreground text-xs">
          Taken: {done.join(", ")}
        </p>
      )}
      {classes.length > 0 ? (
        <>
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
            className="text-primary inline-flex items-center gap-1 text-sm font-medium hover:underline">
            <ChevronRight
              className={cn("size-4 transition-transform", open && "rotate-90")}
            />
            {classes.length} {classes.length === 1 ? "class" : "classes"}
          </button>
          {open && <ClassList classes={classes} />}
        </>
      ) : (
        <p className="text-muted-foreground text-xs">
          None in the schedule{pool.length ? "" : ` for ${TERM}`}.
        </p>
      )}
    </li>
  )
}

/** A program or your own concentration, requirement by requirement. */
export function BlockCard({
  block,
  sections,
  pool,
  taken,
  onRemove
}: {
  block: Block
  /** The Bulletin sections behind a program's requirements, in order. */
  sections?: ProgramSection[]
  pool: AllModule[]
  taken: string[]
  onRemove: () => void
}) {
  return (
    <section className={cn(cardVariants(), "p-4")}>
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-0.5">
          <p className="text-muted-foreground text-xs">
            {[
              block.kind ? KIND_LABEL[block.kind] : "Your concentration",
              schoolName(block.school)
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <h3 className="font-semibold">{block.name}</h3>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={onRemove}
          aria-label={`Remove ${block.name}`}>
          <X /> Remove
        </Button>
      </div>
      <ul className="divide-background divide-y-2">
        {block.requirements.map((req, i) => (
          <RequirementRow
            key={i}
            req={req}
            section={sections?.[i]}
            pool={pool}
            taken={taken}
          />
        ))}
      </ul>
    </section>
  )
}
