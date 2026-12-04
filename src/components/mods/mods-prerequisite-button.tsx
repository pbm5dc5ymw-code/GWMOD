"use client"

import { useMemo, useState } from "react"
import { Network } from "lucide-react"

import { track } from "@/lib/analytics"
import { getModuleUrl } from "@/lib/module-url"
import { prerequisiteSubgraph } from "@/lib/prerequisite-tree"
import { cn } from "@/lib/utils"
import { usePrerequisiteGraph } from "@/hooks/use-prerequisite-graph"
import { ResponsiveModal } from "@/components/ui/responsive-modal"
import { TextLink } from "@/components/ui/text-link"
import ModsPrerequisiteTree from "@/components/mods/mods-prerequisite-tree"

interface Props {
  moduleKey: string
  title: string
  className?: string
}

/**
 * Opens a course's prerequisite tree from a search result, without leaving the
 * search. Hidden for courses with no prerequisites and nothing they unlock.
 */
const ModsPrerequisiteButton = ({ moduleKey, title, className }: Props) => {
  const graph = usePrerequisiteGraph()
  const [open, setOpen] = useState(false)
  const tree = useMemo(
    () => (open && graph ? prerequisiteSubgraph(moduleKey, graph) : null),
    [open, graph, moduleKey]
  )
  if (!graph?.[moduleKey]) return null

  const label = `Prerequisite tree for ${moduleKey}`
  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault()
          e.stopPropagation()
          setOpen(true)
          track("prerequisite_tree_opened", { module_code: moduleKey })
        }}
        aria-label={label}
        title={label}
        className={cn(
          "text-muted-foreground hover:text-foreground flex items-center justify-center",
          className
        )}>
        <Network className="size-4" />
      </button>
      <ResponsiveModal
        open={open}
        onOpenChange={setOpen}
        nested={false}
        title={`${moduleKey} ${title}`}
        description="What this course needs first and what it unlocks. Open the arrow next to a course to see its own branches."
        showDescription
        className="max-h-[90svh] max-w-4xl gap-4 overflow-y-auto p-6">
        {tree && (
          <ModsPrerequisiteTree moduleCode={moduleKey} tree={tree} bare />
        )}
        <p className="text-sm">
          <TextLink href={getModuleUrl(moduleKey)}>
            Open the {moduleKey} course page
          </TextLink>
        </p>
      </ResponsiveModal>
    </>
  )
}

export default ModsPrerequisiteButton
