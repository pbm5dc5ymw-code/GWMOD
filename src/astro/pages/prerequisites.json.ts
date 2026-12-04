import type { APIRoute } from "astro"

import { getPrerequisiteGraph } from "@/lib/server/db/repo"

export const prerender = true

/**
 * The whole prerequisite graph, for the trees opened from course search. A
 * static file, fetched only when a search result's prerequisite button first
 * shows.
 */
export const GET: APIRoute = async () =>
  new Response(JSON.stringify(await getPrerequisiteGraph()), {
    headers: { "Content-Type": "application/json; charset=utf-8" }
  })
