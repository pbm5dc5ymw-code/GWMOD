import { execSync } from "node:child_process"
import { fileURLToPath } from "node:url"
import cloudflare from "@astrojs/cloudflare"
import { satteri } from "@astrojs/markdown-satteri"
import react from "@astrojs/react"
import tailwindcss from "@tailwindcss/vite"
import { defineConfig, fontProviders, sessionDrivers } from "astro/config"

import { fontVariants } from "./src/config/fonts.mjs"
import hastFigure from "./src/lib/hast-figure.mjs"

// Vite serves pre-bundled deps with a one-year `immutable` cache header. After
// the dep cache is wiped the `?v=` hashes change, and the browser keeps old
// chunks next to new ones: two copies of React, "Invalid hook call". Dev only:
// make the browser revalidate them instead.
const revalidateDevDeps = () => ({
  name: "revalidate-dev-deps",
  apply: "serve",
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      if (req.url?.includes("/.vite-cache/deps/")) {
        const set = res.setHeader.bind(res)
        res.setHeader = (name, value) =>
          set(name, name.toLowerCase() === "cache-control" ? "no-cache" : value)
      }
      next()
    })
  }
})

// Claude Code worktrees (.claude/worktrees/*) symlink node_modules back to the
// main checkout instead of a duplicate install — Vite's dev server otherwise
// refuses to serve files outside its project root, which the symlink target
// resolves to. Widening fs.allow to every worktree root (main included) fixes
// dev in any of them without hardcoding a path.
const WORKTREE_ROOTS = (() => {
  try {
    return execSync("git worktree list")
      .toString()
      .trim()
      .split("\n")
      .map((line) => line.split(" ")[0])
  } catch {
    return []
  }
})()

// Distinguish Cloudflare CI builds from local builds.
const BUILD_ENV =
  process.env.WORKERS_CI === "1" || process.env.CF_PAGES === "1"
    ? "ci"
    : "local"

export default defineConfig({
  srcDir: "./src/astro",
  output: "server",
  // Cloudflare Workers have no runtime filesystem, so every route must be
  // prerender = true except /api/feedback and /ingest/* (fetch()/posthog-node
  // only, no fs). prerenderEnvironment: "node" keeps *build-time* static
  // generation running in plain Node (where all the fs-based data readers in
  // src/lib/server/*.ts still work) instead of Cloudflare's workerd runtime,
  // which has no fs at all — even at build time, by default.
  //
  // remoteBindings: false keeps `astro dev` off wrangler's remote proxy
  // session. wrangler.jsonc marks the D1 binding remote:true, but that session
  // is a preview-hostname worker, which Cloudflare Access (enabled on Preview
  // URLs) bounces in a redirect loop: "Too many redirects. http://d1/query".
  // Dev reads a local D1 instead — seed it with `pnpm db:seed-local`.
  adapter: cloudflare({
    imageService: "passthrough",
    prerenderEnvironment: "node",
    remoteBindings: false
  }),
  // Nothing in this app calls Astro.session — without an explicit driver,
  // the Cloudflare adapter auto-provisions a "SESSION" KV binding with no
  // id, which Cloudflare deploys reject once that dashboard-linked
  // namespace is gone (deploy error 10210). memory() satisfies the
  // adapter's session requirement without needing any KV namespace at all.
  session: { driver: sessionDrivers.memory() },
  integrations: [react()],
  // Replaces next/font's Inter. Same deal: self-hosted, so there's no
  // render-blocking request to fonts.googleapis.com and no third-party origin in
  // the critical path. Wired to Tailwind's --font-sans in src/styles/globals.css.
  //
  // Each family is two files: a small core that the layouts preload, and an
  // extended one behind unicode-range that only downloads when a page needs one
  // of its characters. Both are the same family and the same weights, so Astro's
  // generated fallback faces and `display` are unchanged. The files are made by
  // scripts/fonts/subset-fonts.py (docs/fonts.md); don't edit them by hand.
  fonts: [
    {
      provider: fontProviders.local(),
      name: "Inter",
      cssVariable: "--font-inter",
      options: { variants: fontVariants("inter", [400, 500, 600, 700]) },
      fallbacks: ["ui-sans-serif", "system-ui", "sans-serif"]
    },
    // Handwriting for the article thumbnails (src/components/articles/article-thumb.tsx).
    {
      provider: fontProviders.local(),
      name: "Patrick Hand",
      cssVariable: "--font-hand",
      options: { variants: fontVariants("patrick-hand", [400]) },
      // Preloaded on article pages; hide text for the instant it takes rather than swap and shift.
      display: "block",
      fallbacks: ["cursive"]
    }
  ],
  // Article images get a <figure>/<figcaption> and a dark-mode twin
  // (src/lib/hast-figure.mjs). Sätteri is Astro's default Markdown processor;
  // it is named here only to attach the plugin.
  markdown: { processor: satteri({ hastPlugins: [hastFigure] }) },
  // Astro's built-in prefetch is off: its <link rel="prefetch"> requests get a
  // 503 from Cloudflare. src/astro/lib/hover-prefetch.ts does it with fetch().
  prefetch: false,
  // "ignore", not "never": with "never" Astro 308-redirects every request that
  // ends in "/", including PostHog's POSTs to /ingest/e/, so each analytics
  // event cost two Worker invocations. src/astro/middleware.ts now redirects
  // trailing slashes itself and leaves /ingest alone.
  trailingSlash: "ignore",
  // "file" emits /faq.html, not /faq/index.html. Cloudflare's asset server
  // serves a directory-style build at /faq/ and 307s /faq to it — so with the
  // default format every canonical, sitemap and internal URL (all slashless)
  // would cost a redirect hop before rendering. "file" serves them directly.
  build: { format: "file", inlineStylesheets: "always" },
  // 301, not Astro's shorthand default of 302 — these were `permanent: true`
  // redirects under Next, and demoting them would drop the accumulated link
  // equity on /stars in particular.
  redirects: {
    "/stars": { status: 301, destination: "/timetable" },
    "/mod": { status: 301, destination: "/classes" },
    "/help": { status: 301, destination: "/faq" },
    "/settings": { status: 301, destination: "/feedback" },
    // Old AI assistant guides; the AI features are gone.
    "/articles/ntu-mods-mcp-server-guide": {
      status: 301,
      destination: "/developers"
    },
    "/articles/ntu-ai-agents-webmcp-guide": {
      status: 301,
      destination: "/developers"
    },
    "/developers/mcp": { status: 301, destination: "/developers" },
    "/developers/webmcp": { status: 301, destination: "/developers" },
    "/tools": { status: 301, destination: "/timetable" }
  },
  vite: {
    // Worktrees symlink the main checkout's node_modules, so the default
    // node_modules/.vite is one cache shared by every running dev server. One
    // re-optimizing deletes files another still points at ("file does not
    // exist ... deps_ssr"). Keep the cache inside each worktree instead.
    cacheDir: fileURLToPath(new URL("./.vite-cache", import.meta.url)),
    server: { fs: { allow: [".", ...WORKTREE_ROOTS] } },
    envPrefix: ["PUBLIC_"],
    define: {
      "import.meta.env.PUBLIC_BUILD_ENV": JSON.stringify(BUILD_ENV)
    },
    plugins: [tailwindcss(), revalidateDevDeps()],
    resolve: {
      alias: {
        "@": fileURLToPath(new URL("./src", import.meta.url))
      }
    },
    // client:only islands are hydrated via Astro's own runtime import calls,
    // which esbuild's dependency scanner can't see statically. Without this,
    // vite discovers these deps lazily on first mount and re-optimizes mid-
    // session — the reload can leave two live React module instances in the
    // page (mismatched hook contexts -> "Invalid hook call").
    optimizeDeps: {
      include: [
        "react",
        "react-dom",
        "react-dom/client",
        "react/jsx-runtime",
        "react/jsx-dev-runtime",
        "posthog-js",
        "class-variance-authority",
        "cmdk",
        "lucide-react",
        "pdfjs-dist",
        "radix-ui",
        "shiki/core",
        "shiki/engine/javascript",
        "shiki/themes/github-light.mjs",
        "shiki/themes/github-dark.mjs",
        "shiki/langs/shellscript.mjs",
        "shiki/langs/javascript.mjs",
        "shiki/langs/json.mjs",
        "shiki/langs/markdown.mjs",
        "shiki/langs/toml.mjs",
        "sonner",
        "tailwind-merge",
        "vaul",
        "zustand",
        "zustand/middleware"
      ]
    },
    // Source maps for the browser bundles only, so PostHog can show real stack
    // traces. "hidden" leaves out the sourceMappingURL comment, and
    // scripts/upload-sourcemaps.mjs deletes the .map files after uploading
    // them, so they are never served from gwmod.gwmods.workers.dev.
    environments: {
      client: { build: { sourcemap: "hidden" } }
    }
  }
})
