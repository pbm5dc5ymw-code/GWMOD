"use client"

import { useEffect, useState } from "react"

import type { DbPrerequisiteNode } from "@/lib/server/db/types"

type Graph = Record<string, DbPrerequisiteNode>

let graphPromise: Promise<Graph | null> | null = null

/** The prerequisite graph (/prerequisites.json), fetched once per page. */
export const loadPrerequisiteGraph = () =>
  (graphPromise ??= fetch("/prerequisites.json")
    .then((r) => (r.ok ? (r.json() as Promise<Graph>) : null))
    .catch(() => null))

export const usePrerequisiteGraph = () => {
  const [graph, setGraph] = useState<Graph | null>(null)
  useEffect(() => {
    let live = true
    loadPrerequisiteGraph().then((g) => live && setGraph(g))
    return () => {
      live = false
    }
  }, [])
  return graph
}
