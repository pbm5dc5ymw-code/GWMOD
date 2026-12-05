"use client"

import { useMemo, useState, type MouseEvent } from "react"
import { useBoundState } from "@/state/bound.state"
import { Eye, EyeOff, Trash2 } from "lucide-react"

import { track } from "@/lib/analytics"
import { getRemarkScope, REMARK_SCOPE_DOT_CLASS } from "@/lib/remark-scope"
import { cn } from "@/lib/utils"
import { siteConfig } from "@/config/site"
import { useAllModules } from "@/hooks/use-all-modules"
import { useTimetable } from "@/hooks/use-timetable"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger
} from "@/components/ui/accordion"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from "@/components/ui/tooltip"

import CourseAttributeTags from "@/components/mods/course-attribute-tags"
import CustomCourseEditor from "./custom-course-editor"
import InfoTip from "./info-tip"
import TimetableGenerationConfig from "./mode-generation/timetable-generation-config"
import { RemarkTooltipContent } from "./remark-tooltip-content"
import TimetableDayRoute from "./timetable-day-route"
import TimetableIndexModifier from "./timetable-index-modifier"
import TimetableModuleColours from "./timetable-module-colours"
import TimetableModulesSelect from "./timetable-modules-select"

interface ModuleRowProps {
  moduleKey: string
  indexKey: string
  isActive: boolean
  /** Hidden from the grid and the map; still registered. */
  hidden: boolean
  /** The class's GW attributes (WID, oral communication, ...). */
  attributes?: readonly string[]
  onOpenChange: (moduleKey: string) => void
  onRemove: (event: MouseEvent<HTMLButtonElement>, moduleKey: string) => void
  onToggleHide: (
    event: MouseEvent<HTMLButtonElement>,
    moduleKey: string
  ) => void
}

const ModuleRow = ({
  moduleKey,
  indexKey,
  isActive,
  hidden,
  attributes,
  onOpenChange,
  onRemove,
  onToggleHide
}: ModuleRowProps) => {
  const moduleRemark = useBoundState((s) => s.moduleRemarks[moduleKey])
  const indexRemark = useBoundState(
    (s) => s.indexRemarks[`${moduleKey}:${indexKey}`]
  )
  const remarkScope = getRemarkScope(moduleRemark, indexRemark)
  const hasRemark = remarkScope !== null

  const rowDiv = (
    <div
      className={cn(
        "hover:bg-accent cursor-pointer pr-3 pl-4 text-sm transition-colors",
        isActive && "bg-muted"
      )}>
      <div className="flex w-full items-center justify-between">
        <div className="flex items-center gap-1">
          <div
            className={cn(
              "font-medium whitespace-nowrap",
              hidden && "text-muted-foreground"
            )}>
            {moduleKey}
          </div>
          {remarkScope && (
            <span
              className={cn(
                "size-1.5 shrink-0 rounded-full",
                REMARK_SCOPE_DOT_CLASS[remarkScope]
              )}
              aria-label={
                remarkScope === "module"
                  ? "Has a note (all sections)"
                  : "Has a note (this section)"
              }
            />
          )}
        </div>

        <div className="flex items-center">
          <TimetableModuleColours moduleKey={moduleKey} indexKey={indexKey} />

          <button
            type="button"
            aria-label={hidden ? `Show ${moduleKey}` : `Hide ${moduleKey}`}
            title={hidden ? `Show ${moduleKey}` : `Hide ${moduleKey}`}
            className="flex size-8 items-center justify-center"
            onClick={(e) => onToggleHide(e, moduleKey)}>
            {hidden ? (
              <EyeOff className="size-4" />
            ) : (
              <Eye className="text-muted-foreground hover:text-foreground size-4 transition-colors" />
            )}
          </button>
          <button
            type="button"
            aria-label={`Remove ${moduleKey}`}
            className="flex size-8 items-center justify-center"
            onClick={(e) => onRemove(e, moduleKey)}>
            <Trash2 className="text-muted-foreground hover:text-foreground size-4 transition-colors" />
          </button>
        </div>
      </div>
      <CourseAttributeTags
        attributes={attributes}
        compact
        tone="muted"
        className="-mt-1 pb-2"
      />
    </div>
  )

  const indexModifier = (
    <TimetableIndexModifier
      moduleKey={moduleKey}
      open={isActive}
      onOpenChange={onOpenChange}>
      {rowDiv}
    </TimetableIndexModifier>
  )

  // Don't show the hover summary while the index picker for this same row
  // is already open — that popover already exposes the note field, so a
  // tooltip on top of it would just be noise.
  if (!hasRemark || isActive) return indexModifier

  // The trigger has to be a plain wrapping element rather than
  // TimetableIndexModifier itself — Radix's asChild clones its hover
  // listeners onto its single child, and TimetableIndexModifier is a plain
  // component that doesn't forward unknown props down to a DOM node, so
  // they'd never attach. A wrapping div works because pointer
  // enter/leave fire on it directly regardless of what's nested inside.
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div>{indexModifier}</div>
      </TooltipTrigger>
      <TooltipContent side="right" className="max-w-56 space-y-1 text-left">
        <RemarkTooltipContent
          moduleRemark={moduleRemark}
          indexRemark={indexRemark}
        />
      </TooltipContent>
    </Tooltip>
  )
}

interface ModifierProps {
  /** Sections side by side (panel below the grid) instead of stacked. */
  horizontal?: boolean
}

const ALL_SECTIONS = ["modules", "custom", "generate"]
const HIDDEN_NONE: string[] = []
const triggerClass =
  "items-center px-4 py-3.5 font-semibold hover:no-underline [&>svg]:translate-y-0"
// A header that is only a title: no chevron, no click.
const fixedTrigger = "pointer-events-none [&>svg]:hidden"

const TimetableModifier = ({ horizontal = false }: ModifierProps) => {
  const [open, setOpen] = useState(ALL_SECTIONS)
  const { timetable, removeItemFromTimetable } = useTimetable()
  // Attributes for the registered classes, from the shared class list.
  const { modules } = useAllModules()
  const attributesByCode = useMemo(
    () => new Map(modules.map((m) => [m.code, m.attributes])),
    [modules]
  )
  const [activeKey, setActiveKey] = useState<string | null>(null)
  const toggleModuleHidden = useBoundState((s) => s.toggleModuleHidden)
  const hiddenList = useBoundState(
    (s) => s.hiddenModules?.[s.timetableIndex] ?? HIDDEN_NONE
  )

  const handleRemoveClick = (
    event: MouseEvent<HTMLButtonElement>,
    moduleKey: string
  ) => {
    event.stopPropagation()
    removeItemFromTimetable(moduleKey)
    track("module_removed", {
      module_code: moduleKey,
      source: "timetable_sidebar"
    })
  }

  const handleHideToggle = (
    event: MouseEvent<HTMLButtonElement>,
    moduleKey: string
  ) => {
    event.stopPropagation()
    const hidden = hiddenList.includes(moduleKey)
    toggleModuleHidden(moduleKey)
    track(hidden ? "module_shown" : "module_hidden", {
      module_code: moduleKey,
      source: "timetable_sidebar"
    })
  }

  const count = Object.keys(timetable).length

  return (
    <TooltipProvider delayDuration={200}>
      <div className="flex w-full flex-col">
        {/* Module search: always shown */}
        <div className="relative z-2 mb-3 h-10 w-full shrink-0 rounded-lg">
          <div className="absolute top-0 left-0 w-full">
            <TimetableModulesSelect />
          </div>
        </div>

        {/* No side padding on the card: rows highlight edge to edge. Their text,
          and everything that is not a row, is inset 16px to match the headers. */}
        <div
          className={cn(
            "bg-card panel-border rounded-lg",
            horizontal && "grid grid-cols-4"
          )}>
          <Accordion
            type="multiple"
            // Side by side everything stays open and the headers are plain titles.
            value={horizontal ? ALL_SECTIONS : open}
            onValueChange={(v) => !horizontal && setOpen(v)}
            className={horizontal ? "contents" : undefined}>
            <AccordionItem
              value="modules"
              className={cn(horizontal && "border-b-0")}>
              <AccordionTrigger
                headingAs="h2"
                className={cn(triggerClass, horizontal && fixedTrigger)}
                tabIndex={horizontal ? -1 : undefined}>
                <span className="inline-flex items-center">
                  Registered courses
                  {count > 0 && (
                    <span className="text-muted-foreground ml-1.5 text-xs font-normal tabular-nums">
                      {count}
                    </span>
                  )}
                  <InfoTip title="Registered courses">
                    The courses in this plan. Click one to see its sections and
                    change it. The eye hides a course from the grid and the map
                    without removing it.
                  </InfoTip>
                </span>
              </AccordionTrigger>
              <AccordionContent className="pb-3">
                <TooltipProvider>
                  <div className="max-h-[40vh] overflow-y-auto">
                    {Object.entries(timetable).map(([moduleKey, indexKey]) => (
                      <ModuleRow
                        key={moduleKey}
                        moduleKey={moduleKey}
                        indexKey={indexKey}
                        isActive={activeKey === moduleKey}
                        hidden={hiddenList.includes(moduleKey)}
                        attributes={attributesByCode.get(moduleKey)}
                        onOpenChange={setActiveKey}
                        onRemove={handleRemoveClick}
                        onToggleHide={handleHideToggle}
                      />
                    ))}
                  </div>
                </TooltipProvider>

                {count === 0 && (
                  <p className="text-muted-foreground px-4 py-2 text-center text-sm">
                    Add courses using the search above.
                  </p>
                )}
              </AccordionContent>
            </AccordionItem>

            <AccordionItem
              value="custom"
              className={cn(horizontal && "border-b-0 border-l")}>
              <AccordionTrigger
                headingAs="h2"
                className={cn(triggerClass, horizontal && fixedTrigger)}
                tabIndex={horizontal ? -1 : undefined}>
                <span className="inline-flex items-center">
                  Custom blocks
                  <InfoTip title="Custom blocks">
                    Add your own blocks, like CCA, gym or an outside class. They
                    show on the grid and count towards clashes.
                  </InfoTip>
                </span>
              </AccordionTrigger>
              <AccordionContent className="pb-3">
                <CustomCourseEditor />
              </AccordionContent>
            </AccordionItem>

            <AccordionItem
              value="generate"
              className={cn(
                "last:border-b",
                horizontal && "border-b-0 border-l last:border-b-0"
              )}>
              <AccordionTrigger
                headingAs="h2"
                className={cn(triggerClass, horizontal && fixedTrigger)}
                tabIndex={horizontal ? -1 : undefined}>
                <span className="inline-flex items-center">
                  Generate timetable
                  <InfoTip title="Generate timetable">
                    Set your preferences, then build clash-free combinations
                    from your courses.
                  </InfoTip>
                </span>
              </AccordionTrigger>
              <AccordionContent className="pb-3">
                <div
                  // Nothing to generate from: dimmed and out of reach.
                  inert={count === 0}
                  className={cn(
                    "px-4 transition-opacity",
                    count === 0 && "pointer-events-none opacity-50"
                  )}>
                  <TimetableGenerationConfig />
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>

          {/* The map stays open: same header and divider, no toggle. */}
          {siteConfig.features.campusMap && (
            <div className={cn(horizontal && "border-l")}>
              <h2 className="px-4 py-3.5 text-sm font-semibold">
                Walking between classes
                <InfoTip title="Walking between classes">
                  See your day on the campus map and whether each gap is long
                  enough to walk it.
                </InfoTip>
              </h2>
              <div className="pb-3">
                <div
                  inert={count === 0}
                  className={cn(
                    "px-4 transition-opacity",
                    count === 0 && "pointer-events-none opacity-50"
                  )}>
                  <TimetableDayRoute />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </TooltipProvider>
  )
}

export default TimetableModifier
