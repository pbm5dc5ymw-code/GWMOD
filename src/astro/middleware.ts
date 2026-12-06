import type { MiddlewareHandler } from "astro"

import { trailingSlashRedirect } from "@/lib/trailing-slash"

// Module pages are prerendered under their canonical uppercase code only, so a
// lowercase URL would otherwise hard-404. Next used to normalise these with a
// 308 inside the route itself; that isn't possible on a prerendered route, so
// it happens here instead — the request only reaches the worker when no static
// asset matched, which is exactly the lowercase case.
//
// Covers both /classes/:code and /classes/:code/:year/:semester.
//
// Segments are strictly alphanumeric. Module codes and term identifiers always
// are, and the narrow pattern also keeps this off paths that only look like
// module URLs — in particular the build-time pass, where prerendering a page
// under `build.format: "file"` presents its own output path (/classes/SC1003.html)
// to middleware and a looser pattern would "normalise" the file extension.
const MODULE_PATH = /^\/classes\/([A-Za-z0-9]+)((?:\/[A-Za-z0-9]+)*)$/

// The old home of class pages: /mods, /mods/:code, /mods/:code.md and so on.
const LEGACY_PATH = /^\/mods(\/.*)?$/

// Developer pages folded into /developers.
const OLD_DEV_PAGE =
  /^\/developers\/(quickstart|data|freshness|status|github)(\/.*)?$/

export const SNAPSHOT_HEADER = "x-module-snapshot"

export const onRequest: MiddlewareHandler = async (context, next) => {
  const slashless = trailingSlashRedirect(
    context.url.pathname,
    context.url.search
  )
  if (slashless) {
    return context.redirect(
      slashless,
      context.request.method === "GET" ? 301 : 308
    )
  }

  // Class pages moved from /mods to /classes; keep old and shared links working.
  const legacy = LEGACY_PATH.exec(context.url.pathname)
  if (legacy) {
    return context.redirect(
      `/classes${legacy[1] ?? ""}${context.url.search}`,
      301
    )
  }

  if (OLD_DEV_PAGE.test(context.url.pathname)) {
    return context.redirect("/developers", 301)
  }

  const match = MODULE_PATH.exec(context.url.pathname)

  if (match) {
    const [, code, rest] = match
    if (code !== code.toUpperCase()) {
      return context.redirect(
        `/classes/${code.toUpperCase()}${rest}${context.url.search}`,
        301
      )
    }
  }

  const response = await next()

  // 404.astro renders real module pages on demand, but Astro forces a 404
  // status on that route no matter what the page sets. It flags those
  // responses with this header so the status can be corrected here.
  if (response.status === 404 && response.headers.has(SNAPSHOT_HEADER)) {
    const headers = new Headers(response.headers)
    headers.delete(SNAPSHOT_HEADER)
    return new Response(response.body, { status: 200, headers })
  }

  return response
}
