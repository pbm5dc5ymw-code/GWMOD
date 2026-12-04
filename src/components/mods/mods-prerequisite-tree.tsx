"use client"

import { useState } from "react"
import { ChevronRight } from "lucide-react"

import { track } from "@/lib/analytics"
import { getModuleUrl } from "@/lib/module-url"
import type { TreeNode } from "@/lib/prerequisite-tree"
import { cn } from "@/lib/utils"
import { cardVariants } from "@/components/ui/card"
import { SectionHeading } from "@/components/header"

type Dir = "needs" | "unlocks"

interface Props {
  moduleCode: string
  /** The reachable part of the graph, from `prerequisiteSubgraph`. */
  tree: Record<string, TreeNode>
  /** Just the two trees, for a dialog that has its own title. */
  bare?: boolean
}

/**
 * Unlocks lists can run long (an intro course opens dozens); show this many
 * first.
 */
const FIRST = 12

const LINE: Record<Dir, string> = {
  needs: "border-warning",
  unlocks: "border-success"
}

/** The branch connector into one item: a vertical run and a short arm. */
const Connector = ({ dir, last }: { dir: Dir; last: boolean }) => (
  <>
    <span
      aria-hidden
      className={cn(
        "absolute top-0 left-2 border-l-2",
        last ? "h-4" : "h-full",
        LINE[dir]
      )}
    />
    <span
      aria-hidden
      className={cn("absolute top-4 left-2 w-3 border-t-2", LINE[dir])}
    />
  </>
)

const children = (node: TreeNode | undefined, dir: Dir) =>
  !node ? [] : dir === "needs" ? node.g : node.u.map((c) => [c])

const CourseRow = ({
  code,
  dir,
  tree,
  path
}: {
  code: string
  dir: Dir
  tree: Record<string, TreeNode>
  path: string[]
}) => {
  const [open, setOpen] = useState(false)
  const node = tree[code]
  // A course already on this branch would loop forever.
  const kids = path.includes(code)
    ? []
    : children(node, dir).filter((g) => g.some((c) => tree[c]))
  return (
    <div>
      <div className="flex items-center gap-1">
        <a
          href={getModuleUrl(code)}
          onClick={() => track("prerequisite_clicked")}
          className="bg-background hover:bg-accent flex min-w-0 flex-1 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs transition-colors">
          <span className="font-semibold">{code}</span>
          {node?.t && (
            <span className="text-muted-foreground min-w-0 flex-1 truncate">
              {node.t}
            </span>
          )}
        </a>
        {kids.length > 0 ? (
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-label={`${open ? "Hide" : "Show"} what ${code} ${dir === "needs" ? "needs" : "unlocks"}`}
            className="text-muted-foreground hover:text-foreground flex size-7 shrink-0 items-center justify-center rounded-full">
            <ChevronRight
              className={cn("size-4 transition-transform", open && "rotate-90")}
            />
          </button>
        ) : (
          // Keeps every pill the same width, arrow or not.
          <span aria-hidden className="size-7 shrink-0" />
        )}
      </div>
      {open && (
        <Branches groups={kids} dir={dir} tree={tree} path={[...path, code]} />
      )}
    </div>
  )
}

/** One level of branches: courses, and "one of" forks for either-or groups. */
const Branches = ({
  groups,
  dir,
  tree,
  path
}: {
  groups: string[][]
  dir: Dir
  tree: Record<string, TreeNode>
  path: string[]
}) => {
  const [all, setAll] = useState(false)
  const shown = all ? groups : groups.slice(0, FIRST)
  return (
    <ul className="mt-1">
      {shown.map((g, i) => {
        const last = i === shown.length - 1 && shown.length === groups.length
        return (
          <li key={g.join("|")} className="relative pt-1 pl-6">
            <Connector dir={dir} last={last} />
            {g.length === 1 ? (
              <CourseRow code={g[0]} dir={dir} tree={tree} path={path} />
            ) : (
              <div>
                <p className="text-muted-foreground py-1.5 text-xs font-medium">
                  One of
                </p>
                <ul>
                  {g.map((code, j) => (
                    <li key={code} className="relative pt-1 pl-6">
                      <Connector dir={dir} last={j === g.length - 1} />
                      <CourseRow
                        code={code}
                        dir={dir}
                        tree={tree}
                        path={path}
                      />
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </li>
        )
      })}
      {groups.length > shown.length && (
        <li className="relative pt-1 pl-6">
          <Connector dir={dir} last />
          <button
            type="button"
            onClick={() => setAll(true)}
            className="text-muted-foreground hover:text-foreground py-1.5 text-xs font-medium">
            Show {groups.length - shown.length} more
          </button>
        </li>
      )}
    </ul>
  )
}

const Side = ({
  title,
  empty,
  dir,
  moduleCode,
  tree
}: {
  title: string
  empty: string
  dir: Dir
  moduleCode: string
  tree: Record<string, TreeNode>
}) => {
  const groups = children(tree[moduleCode], dir)
  return (
    <div className="min-w-0">
      <p className="text-muted-foreground mb-2 text-xs font-medium">{title}</p>
      <div
        className={cn(
          cardVariants(),
          "inline-flex rounded-xl px-4 py-2 text-sm font-bold"
        )}>
        {moduleCode}
        {tree[moduleCode]?.t && (
          <span className="text-muted-foreground ml-2 font-normal">
            {tree[moduleCode].t}
          </span>
        )}
      </div>
      {groups.length ? (
        <Branches groups={groups} dir={dir} tree={tree} path={[moduleCode]} />
      ) : (
        <p className="text-muted-foreground mt-2 text-xs">{empty}</p>
      )}
    </div>
  )
}

/**
 * What a course needs and what it unlocks, as two trees of branches. Each
 * course in a tree opens its own branches in place, so a student can follow a
 * path several courses deep without leaving the page.
 */
export default function ModsPrerequisiteTree({
  moduleCode,
  tree,
  bare = false
}: Props) {
  if (!tree[moduleCode]) return null
  const trees = (
    <div className="grid gap-8 sm:grid-cols-2">
      <Side
        title="Required first"
        empty="No prerequisites"
        dir="needs"
        moduleCode={moduleCode}
        tree={tree}
      />
      <Side
        title="Unlocks"
        empty="No courses list this one as a prerequisite"
        dir="unlocks"
        moduleCode={moduleCode}
        tree={tree}
      />
    </div>
  )
  if (bare) return <div className="bg-muted rounded-2xl p-5">{trees}</div>
  return (
    <div className="bg-muted rounded-2xl p-5">
      <SectionHeading className="mb-1">Prerequisite tree</SectionHeading>
      <p className="text-muted-foreground mb-5 text-sm">
        Open the arrow next to a course to see its own branches.
      </p>
      {trees}
    </div>
  )
}
