"use client"

import { useState } from "react"

import type { AllModule } from "@/types/mods"
import { formatCount, formatCredits } from "@/lib/format"
import { getModuleUrl } from "@/lib/module-url"
import { latestSemester, latestYear, termLabel } from "@/lib/semesters"
import { cn } from "@/lib/utils"
import { controlOnCard } from "@/components/ui/card"
import ModsAddToTimetableButton from "@/components/mods/mods-add-to-timetable-button"
import ModsFavouriteButton from "@/components/mods/mods-favourite-button"
import ModsPrerequisiteButton from "@/components/mods/mods-prerequisite-button"

export const TERM = termLabel(latestYear, latestSemester)
const FIRST = 5

const button = cn(
  controlOnCard,
  "size-8 rounded-full motion-safe:enabled:active:scale-[0.96]"
)

/** A class: code, full title and credits, with the usual buttons. */
export function ClassRow({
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

export function ClassList({
  classes,
  extra,
  first = FIRST
}: {
  classes: AllModule[]
  /** Shown under each row, e.g. the requirements a class counts toward. */
  extra?: (m: AllModule) => React.ReactNode
  /** Rows shown before "Show more". */
  first?: number
}) {
  const [all, setAll] = useState(false)
  const shown = all ? classes : classes.slice(0, first)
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
