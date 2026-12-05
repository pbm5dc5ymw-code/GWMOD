"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { ChevronDown, Heart, LayoutGrid, List } from "lucide-react"

import type { AllModule } from "@/types/mods"
import { track } from "@/lib/analytics"
import { filterModules, groupModules } from "@/lib/filter-modules"
import { formatCount } from "@/lib/format"
import { latestSemester, latestYear } from "@/lib/semesters"
import { cn } from "@/lib/utils"
import { useAllModules } from "@/hooks/use-all-modules"
import { useFavourites } from "@/hooks/use-favourites"
import { useModsSearchParams } from "@/hooks/use-mods-search-params"
import { usePathname } from "@/hooks/use-pathname"
import { pushSearchParams, useSearchParams } from "@/hooks/use-search-params"
import { useSeasonIndexes } from "@/hooks/use-season-indexes"
import { useSettings } from "@/hooks/use-settings"
import { Button } from "@/components/ui/button"
import { cardVariants, controlOnCard } from "@/components/ui/card"
import { ExternalLinkIcon, TextLink } from "@/components/ui/text-link"
import Header, { SectionHeading } from "@/components/header"
import ModsAddToTimetableButton from "@/components/mods/mods-add-to-timetable-button"
import ModsEmptyCard from "@/components/mods/mods-empty-card"
import ModsFavouriteButton from "@/components/mods/mods-favourite-button"
import ModsPrerequisiteButton from "@/components/mods/mods-prerequisite-button"
import { ModsFilterChips } from "@/components/mods/mods-filter-chips"
import {
  ModsFilterButton,
  ModsFilterDrawer,
  ModsFilterPills,
  useFilterDrawer
} from "@/components/mods/mods-filter-mobile"
import {
  FILTER_KEYS,
  type FacetKey
} from "@/components/mods/mods-filter-shared"
import { ModsGroupBySelect } from "@/components/mods/mods-group-by-select"
import ModsSearchInput from "@/components/mods/mods-search-input"
import {
  ModuleCardDetail,
  ModuleCardDetailLoading,
  ModuleListRow,
  ModuleListRowLoading
} from "@/components/module-card"
import { termLabel } from "@/lib/semesters"

const PAGE_SIZE = 100
const GROUP_DEFAULT_VISIBLE = 10
const LOADING_CARD_COUNT = 9
const LOADING_LIST_COUNT = 12

const ModsPage = ({ initialModules }: { initialModules?: AllModule[] }) => {
  const searchParams = useSearchParams()
  const pathname = usePathname()
  const searchTerm = searchParams.get("searchTerm") ?? ""
  const requirement = searchParams.get("requirement") ?? "all"
  const moduleFaculty = searchParams.get("moduleFaculty") ?? "all"
  const moduleLevel = searchParams.get("moduleLevel") ?? "all"
  const currentOnly = searchParams.get("currentOnly") ?? "true"
  const favouritesOnly = searchParams.get("favouritesOnly") ?? "false"
  const moduleDay = searchParams.get("moduleDay") ?? "all"
  const moduleTimeStart = searchParams.get("moduleTimeStart") ?? "all"
  const moduleTimeEnd = searchParams.get("moduleTimeEnd") ?? "all"

  const year = latestYear
  const semester = latestSemester
  const { modules: allModules, isLoading } = useAllModules()
  const { modsViewMode, modsGroupBy, updateSettings } = useSettings()
  const { favouriteModules } = useFavourites()
  const { setValue: setFavouritesOnly } = useModsSearchParams(
    favouritesOnly,
    "favouritesOnly"
  )
  const [displayCount, setDisplayCount] = useState(PAGE_SIZE)
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set())

  const allowedDays =
    moduleDay !== "all"
      ? moduleDay
          .split(",")
          .map(Number)
          .filter((d) => d >= 1 && d <= 7)
      : undefined
  const timeStart =
    moduleTimeStart !== "all" ? parseInt(moduleTimeStart) : undefined
  const timeEnd = moduleTimeEnd !== "all" ? parseInt(moduleTimeEnd) : undefined

  // Day/time filters are the only thing here that reads the (1 MB+) season
  // index file, so only fetch it once one is set.
  const { indexes } = useSeasonIndexes(
    year,
    semester,
    allowedDays !== undefined ||
      timeStart !== undefined ||
      timeEnd !== undefined
  )

  const hasActiveFilters =
    searchTerm !== "" ||
    favouritesOnly === "true" ||
    requirement !== "all" ||
    moduleFaculty !== "all" ||
    moduleLevel !== "all" ||
    currentOnly === "false" ||
    moduleDay !== "all" ||
    moduleTimeStart !== "all" ||
    moduleTimeEnd !== "all"

  const clearAllFilters = () => {
    const params = new URLSearchParams(searchParams.toString())
    FILTER_KEYS.forEach((k) => params.delete(k))
    pushSearchParams(pathname, params.toString())
    track("mods_filter_cleared", { filter_type: "all" })
  }

  const setViewMode = useCallback(
    (mode: "cards" | "list") => {
      updateSettings({ modsViewMode: mode })
      track("mods_view_changed", { view: mode })
    },
    [updateSettings]
  )

  const filterOpts = useMemo(
    () => ({
      searchTerm,
      requirement,
      moduleFaculty,
      moduleLevel,
      currentOnly: currentOnly === "true",
      favouritesOnly: favouritesOnly === "true",
      favouriteModules,
      allowedDays,
      timeStart,
      timeEnd,
      indexes
    }),
    [
      searchTerm,
      requirement,
      moduleFaculty,
      moduleLevel,
      currentOnly,
      favouritesOnly,
      favouriteModules,
      allowedDays,
      timeStart,
      timeEnd,
      indexes
    ]
  )

  const filteredModules = useMemo(
    () => filterModules(allModules, filterOpts),
    [allModules, filterOpts]
  )

  const countOption = (key: FacetKey, value: string) =>
    filterModules(allModules, { ...filterOpts, [key]: value }).length

  const filterDrawer = useFilterDrawer()
  const filterProps = {
    requirement,
    moduleFaculty,
    moduleLevel,
    moduleDay,
    moduleTimeStart,
    moduleTimeEnd,
    currentOnly,
    countOption,
    resultCount: filteredModules.length,
    onClearAll: hasActiveFilters ? clearAllFilters : undefined
  }

  const displayedModules = useMemo(
    () => filteredModules.slice(0, displayCount),
    [filteredModules, displayCount]
  )

  const groupedModules = useMemo(
    () =>
      modsGroupBy !== "none"
        ? groupModules(filteredModules, modsGroupBy)
        : null,
    [filteredModules, modsGroupBy]
  )

  const hasMore = displayCount < filteredModules.length
  const moduleCountLabel = `${formatCount(filteredModules.length)} ${
    filteredModules.length === 1 ? "course" : "courses"
  }`

  useEffect(() => {
    setDisplayCount(PAGE_SIZE)
    setExpandedGroups(new Set())
  }, [
    searchTerm,
    requirement,
    moduleFaculty,
    moduleLevel,
    currentOnly,
    favouritesOnly,
    modsGroupBy,
    moduleDay,
    moduleTimeStart,
    moduleTimeEnd
  ])

  return (
    <div className="relative space-y-3">
      <Header title="GW courses" subtitle={termLabel(year, semester)} />

      <div className="flex w-full flex-col gap-2">
        <div className="flex gap-2">
          <ModsSearchInput paramsValue={searchTerm} />
          <Button
            variant="outline"
            size="sm"
            className={cn(
              "h-9 w-9 shrink-0 gap-1.5 sm:w-auto",
              favouritesOnly === "true" && "bg-secondary"
            )}
            onClick={() =>
              setFavouritesOnly(favouritesOnly === "true" ? "false" : "true")
            }
            aria-pressed={favouritesOnly === "true"}
            aria-label="Favourites only">
            <Heart
              className={`size-4 ${favouritesOnly === "true" ? "fill-rose-500 text-rose-500" : ""}`}
            />
            <span className="hidden sm:inline">Favourites</span>
          </Button>
          <ModsFilterButton drawer={filterDrawer} {...filterProps} />
        </div>

        <ModsFilterChips {...filterProps} />
        <ModsFilterPills drawer={filterDrawer} {...filterProps} />
        <ModsFilterDrawer drawer={filterDrawer} {...filterProps} />
      </div>

      {!isLoading && filteredModules.length === 0 && (
        <ModsEmptyCard searchTerm={searchTerm} onReset={clearAllFilters} />
      )}

      {/* Always mounted so screen readers announce each change of the count. */}
      <p role="status" className="sr-only">
        {!isLoading && moduleCountLabel}
      </p>

      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1 pt-1 pb-1 sm:flex sm:justify-between">
        <div className="min-w-0 sm:flex sm:items-center sm:gap-3">
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground text-sm whitespace-nowrap">
              Group by
            </span>
            <ModsGroupBySelect />
          </div>

          {!isLoading && filteredModules.length > 0 && (
            <p
              aria-hidden
              className="text-muted-foreground hidden text-sm whitespace-nowrap tabular-nums sm:block">
              {moduleCountLabel}
            </p>
          )}
        </div>
        <div className="flex shrink-0 gap-1">
          <Button
            variant={modsViewMode === "cards" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setViewMode("cards")}
            aria-pressed={modsViewMode === "cards"}
            aria-label="Card view">
            <LayoutGrid className="size-4" />
          </Button>
          <Button
            variant={modsViewMode === "list" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setViewMode("list")}
            aria-pressed={modsViewMode === "list"}
            aria-label="List view">
            <List className="size-4" />
          </Button>
        </div>
        {!isLoading && filteredModules.length > 0 && (
          <p
            aria-hidden
            className="text-muted-foreground col-start-1 text-sm whitespace-nowrap tabular-nums sm:hidden">
            {moduleCountLabel}
          </p>
        )}
      </div>

      {/* translate="no": in-page translation wraps text nodes, so React fails
          with removeChild NotFoundError when search swaps results (issue #334) */}
      <div translate="no">
        <ModuleResults
          isLoading={isLoading}
          // Prerendered first cards of the default view, shown instead of
          // skeletons until the full list arrives. Only valid for the default
          // view: any URL filter makes them the wrong results.
          initialModules={
            hasActiveFilters ||
            favouritesOnly === "true" ||
            modsGroupBy !== "none"
              ? undefined
              : initialModules
          }
          viewMode={modsViewMode}
          groupedModules={groupedModules}
          displayedModules={displayedModules}
          expandedGroups={expandedGroups}
          onToggleGroup={(key) =>
            setExpandedGroups((prev) => {
              const next = new Set(prev)
              if (!next.delete(key)) next.add(key)
              return next
            })
          }
          searchTerm={searchTerm}
          year={year}
          semester={semester}
        />
      </div>

      {!isLoading && hasMore && modsGroupBy === "none" && (
        <div className="flex flex-col items-center gap-2">
          <p className="text-muted-foreground text-xs tabular-nums">
            Showing {formatCount(displayedModules.length)} of{" "}
            {formatCount(filteredModules.length)}
          </p>
          <Button
            variant="outline"
            onClick={() => setDisplayCount((c) => c + PAGE_SIZE)}>
            Show more
          </Button>
        </div>
      )}

      {!isLoading && (
        <p className="text-muted-foreground text-center text-sm">
          <TextLink
            variant="muted"
            href="https://my.gwu.edu/mod/pws/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1">
            Course data from GW&apos;s Schedule of Classes,{" "}
            {termLabel(year, semester)}
            <ExternalLinkIcon />
          </TextLink>
        </p>
      )}
    </div>
  )
}

interface ModuleResultsProps {
  isLoading: boolean
  initialModules?: AllModule[]
  viewMode: "cards" | "list"
  groupedModules: ReturnType<typeof groupModules> | null
  displayedModules: AllModule[]
  expandedGroups: Set<string>
  onToggleGroup: (key: string) => void
  searchTerm: string
  year: string
  semester: string
}

function ModuleResults({
  isLoading,
  initialModules,
  viewMode,
  groupedModules,
  displayedModules,
  expandedGroups,
  onToggleGroup,
  searchTerm,
  year,
  semester
}: ModuleResultsProps) {
  function timetableBtn(m: AllModule) {
    if (m.isCurrentSemester === false) return undefined
    return (
      <ModsAddToTimetableButton
        moduleKey={m.code}
        year={year}
        semester={semester}
        showText={false}
        triggerClassName={cn(
          controlOnCard,
          "text-muted-foreground size-8 rounded-full p-0 motion-safe:enabled:active:scale-[0.96]"
        )}
        triggerVariant="ghost"
      />
    )
  }

  function favouriteBtn(m: AllModule) {
    return (
      <ModsFavouriteButton
        moduleKey={m.code}
        className={cn(
          controlOnCard,
          "size-8 rounded-full motion-safe:enabled:active:scale-[0.96]"
        )}
      />
    )
  }

  function prerequisiteBtn(m: AllModule) {
    return (
      <ModsPrerequisiteButton
        moduleKey={m.code}
        title={m.title}
        className={cn(
          controlOnCard,
          "size-8 rounded-full motion-safe:enabled:active:scale-[0.96]"
        )}
      />
    )
  }

  function renderModules(modules: AllModule[], footer?: React.ReactNode) {
    return viewMode === "cards" ? (
      <div className="space-y-3">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {modules.map((m, i) => (
            <ModuleCardDetail
              key={i}
              code={m.code}
              moduleData={m}
              searchTerm={searchTerm}
              timetableButton={timetableBtn(m)}
              favouriteButton={favouriteBtn(m)}
              prerequisiteButton={prerequisiteBtn(m)}
            />
          ))}
        </div>
        {footer}
      </div>
    ) : (
      <div className={cn(cardVariants(), "overflow-hidden")}>
        {modules.map((m, i) => (
          <div key={i} className="border-background border-b-2 last:border-b-0">
            <ModuleListRow
              code={m.code}
              moduleData={m}
              searchTerm={searchTerm}
              timetableButton={timetableBtn(m)}
              favouriteButton={favouriteBtn(m)}
              prerequisiteButton={prerequisiteBtn(m)}
            />
          </div>
        ))}
        {footer && <div className="p-2">{footer}</div>}
      </div>
    )
  }

  if (isLoading && initialModules) return renderModules(initialModules)

  if (isLoading) {
    return viewMode === "cards" ? (
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: LOADING_CARD_COUNT }).map((_, i) => (
          <ModuleCardDetailLoading key={i} />
        ))}
      </div>
    ) : (
      <div className={cn(cardVariants(), "overflow-hidden")}>
        {Array.from({ length: LOADING_LIST_COUNT }).map((_, i) => (
          <div
            key={i}
            className={
              i !== LOADING_LIST_COUNT - 1 ? "border-background border-b-2" : ""
            }>
            <ModuleListRowLoading />
          </div>
        ))}
      </div>
    )
  }

  if (groupedModules) {
    return (
      <div className="space-y-6">
        {groupedModules.map(({ key, label, modules }) => {
          const isExpanded = expandedGroups.has(key)
          const visible = isExpanded
            ? modules
            : modules.slice(0, GROUP_DEFAULT_VISIBLE)
          const hidden = modules.length - GROUP_DEFAULT_VISIBLE
          // Stays mounted after expanding (as "Show fewer") so focus is kept.
          const footer =
            hidden > 0 ? (
              <Button
                variant="outline"
                size="sm"
                className="w-full"
                aria-expanded={isExpanded}
                onClick={() => onToggleGroup(key)}>
                <ChevronDown
                  className={cn("size-4", isExpanded && "rotate-180")}
                />
                {isExpanded ? "Show fewer" : `See ${formatCount(hidden)} more`}
              </Button>
            ) : undefined

          return (
            <div key={key} className="space-y-2">
              <SectionHeading as="h3">
                {label}{" "}
                <span className="text-muted-foreground">
                  ({modules.length})
                </span>
              </SectionHeading>
              {renderModules(visible, footer)}
            </div>
          )
        })}
      </div>
    )
  }

  return renderModules(displayedModules)
}

export default ModsPage
