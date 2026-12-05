import { formatCredits } from "@/lib/format"
import CourseAttributeTags from "@/components/mods/course-attribute-tags"
import type { AllModule } from "@/types/mods"
import { MODULE_CATEGORY } from "@/lib/module-constants"
import { getModuleUrl, getModuleVersionUrl } from "@/lib/module-url"
import { cn } from "@/lib/utils"
import { cardVariants } from "@/components/ui/card"

import { Skeleton } from "./ui/skeleton"
import { academicYearLabel, termLabel } from "@/lib/semesters"

interface ModuleCardProps {
  module: { code: string; title: string }
  cardClassName?: string
}

export const ModuleCard = ({ module, cardClassName }: ModuleCardProps) => (
  <a key={module.code} href={`/classes/${module.code}`}>
    <div
      className={cn(
        cardVariants({ interactive: true }),
        "text-muted-foreground p-4 text-sm",
        cardClassName
      )}>
      <p className="font-mono text-xs">{module.code}</p>

      <p className="text-foreground mt-1 truncate font-medium">
        {module.title}
      </p>
    </div>
  </a>
)

function highlightText(text: string, query: string) {
  if (!query) return <>{text}</>
  const idx = text.toLowerCase().indexOf(query.toLowerCase())
  if (idx === -1) return <>{text}</>
  return (
    <>
      {text.slice(0, idx)}
      <mark className="text-foreground bg-transparent font-semibold not-italic">
        {text.slice(idx, idx + query.length)}
      </mark>
      {text.slice(idx + query.length)}
    </>
  )
}

// AllModule, not DbModule: these render from the modules.json list payload,
// which now carries only the fields the list view actually reads.
interface ModuleCardDetailProps {
  code: string
  moduleData: AllModule
  searchTerm?: string
  timetableButton?: React.ReactNode
  favouriteButton?: React.ReactNode
  /**
   * Opens the course's prerequisite tree; renders nothing for courses without
   * one.
   */
  prerequisiteButton?: React.ReactNode
}

function getHref(moduleData: AllModule, code: string) {
  const isCurrentSemester = moduleData.isCurrentSemester !== false
  return isCurrentSemester ||
    !moduleData.latestYear ||
    !moduleData.latestSemester
    ? getModuleUrl(code)
    : getModuleVersionUrl(
        code,
        moduleData.latestYear,
        moduleData.latestSemester
      )
}

const lastOffered = (m: AllModule) =>
  m.latestYear
    ? `Last offered ${m.latestSemester ? termLabel(m.latestYear, m.latestSemester) : academicYearLabel(m.latestYear)}`
    : "Not offered"

export const ModuleCardDetail = ({
  code,
  moduleData,
  searchTerm = "",
  timetableButton,
  favouriteButton,
  prerequisiteButton
}: ModuleCardDetailProps) => {
  const isCurrentSemester = moduleData.isCurrentSemester !== false
  const categories = moduleData.categories ?? []
  const faculty = moduleData.faculty ?? ""

  return (
    <div
      className={cn(
        cardVariants({ interactive: true }),
        "group relative flex min-h-32 flex-col p-4"
      )}>
      <a
        href={getHref(moduleData, code)}
        className={cn(
          "flex min-w-0 flex-1 flex-col after:absolute after:inset-0 after:rounded-2xl",
          prerequisiteButton ? "pr-28" : "pr-20"
        )}>
        <div className="text-muted-foreground flex min-w-0 items-center gap-1.5 text-xs">
          <span className="shrink-0 font-mono">
            {highlightText(code, searchTerm)}
          </span>
          {moduleData.au && (
            <span className="shrink-0">· {formatCredits(moduleData.au)}</span>
          )}
          {faculty && <span className="truncate">· {faculty}</span>}
        </div>
        <p className="mt-1 line-clamp-2 text-base leading-snug font-semibold tracking-tight">
          {highlightText(moduleData.title, searchTerm)}
        </p>
        <div className="mt-auto flex flex-wrap gap-1 pt-3 text-xs">
          {!isCurrentSemester && (
            <span className="bg-muted text-foreground rounded-full px-2 py-0.5">
              {lastOffered(moduleData)}
            </span>
          )}
          {categories.map((category, i) => (
            <span
              key={i}
              className={cn(
                "text-muted-foreground rounded-full px-2 py-0.5",
                isCurrentSemester ? "bg-background" : "bg-muted"
              )}>
              {MODULE_CATEGORY[category]}
            </span>
          ))}
          <CourseAttributeTags
            attributes={moduleData.attributes}
            compact
            tone={isCurrentSemester ? "background" : "muted"}
          />
        </div>
      </a>

      {/* Quiet icon actions above the full-card link; labelled via title/aria */}
      <div className="absolute top-3 right-3 z-10 flex gap-1.5">
        {prerequisiteButton}
        {timetableButton}
        {favouriteButton}
      </div>
    </div>
  )
}

export const ModuleCardDetailLoading = () => (
  <div className={cn(cardVariants(), "flex h-32 flex-col p-4")}>
    <Skeleton className="mb-2 h-4 w-16" />
    <Skeleton className="mb-1 h-5 w-full" />
    <Skeleton className="h-5 w-3/4" />
    <Skeleton className="mt-auto h-5 w-24" />
  </div>
)

export const ModuleListRow = ({
  code,
  moduleData,
  searchTerm = "",
  timetableButton,
  favouriteButton,
  prerequisiteButton
}: ModuleCardDetailProps) => {
  const isCurrentSemester = moduleData.isCurrentSemester !== false
  const categories = moduleData.categories ?? []
  const faculty = moduleData.faculty ?? ""

  return (
    <div className={cn("flex overflow-hidden transition-colors")}>
      {/* Left: navigable link area */}
      <a
        href={getHref(moduleData, code)}
        className="hover:bg-accent flex min-w-0 flex-1 flex-col gap-0.5 px-4 py-3 transition-colors sm:flex-row sm:items-center sm:gap-3">
        <span className="text-muted-foreground shrink-0 font-mono text-xs sm:w-20 sm:text-sm">
          {highlightText(code, searchTerm)}
        </span>

        <span className="w-full min-w-0 flex-1 truncate text-sm">
          {highlightText(moduleData.title, searchTerm)}
        </span>

        {!isCurrentSemester && (
          <span className="bg-muted text-foreground w-fit shrink-0 rounded-full px-2 py-0.5 text-xs sm:hidden">
            {lastOffered(moduleData)}
          </span>
        )}

        <div className="text-muted-foreground hidden shrink-0 items-center gap-1 text-xs sm:flex">
          {!isCurrentSemester && (
            <span className="bg-muted text-foreground rounded-full px-2 py-0.5">
              {lastOffered(moduleData)}
            </span>
          )}
          {categories.map((category, i) => (
            <span key={i} className="bg-background rounded-full px-2 py-0.5">
              {MODULE_CATEGORY[category]}
            </span>
          ))}
          <CourseAttributeTags attributes={moduleData.attributes} compact />
        </div>

        <span className="text-muted-foreground hidden shrink-0 text-xs sm:block">
          {moduleData.au && formatCredits(moduleData.au)}
        </span>

        <span className="text-muted-foreground hidden w-10 shrink-0 text-right text-xs sm:block">
          {faculty}
        </span>
      </a>

      {/* Right: separate icon buttons */}
      {(timetableButton || favouriteButton || prerequisiteButton) && (
        <div className="flex shrink-0 items-center gap-1.5 pr-3">
          {prerequisiteButton}
          {timetableButton}
          {favouriteButton}
        </div>
      )}
    </div>
  )
}

export const ModuleListRowLoading = () => (
  <div className="flex h-11 items-center gap-3 px-4">
    <Skeleton className="h-4 w-20 shrink-0" />
    <Skeleton className="h-4 flex-1" />
    <Skeleton className="hidden h-4 w-16 sm:block" />
    <Skeleton className="h-4 w-10 shrink-0" />
  </div>
)

export default ModuleCard
