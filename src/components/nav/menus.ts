import {
  Bot,
  Braces,
  Github,
  Heart,
  Library,
  MousePointerClick,
  Rocket,
  Smartphone,
  type LucideIcon
} from "lucide-react"

import { siteConfig } from "@/config/site"

/**
 * What each dropdown in the desktop navbar holds. Top-level items without an
 * entry here are plain links. Widths are fixed (in rem) so the navbar can keep
 * a menu inside the window before it opens; keep them in step with the grids in
 * mega-menu.tsx.
 */

export interface MenuLink {
  label: string
  href: string
  desc?: string
  icon?: LucideIcon
  isNew?: boolean
  external?: boolean
  /** A MODULE_CATEGORY key: shows this semester's module count for it. */
  count?: string
  /** A short fact under a card, like how long a tool takes. */
  meta?: string
  /** Replaces `meta` with where the semester is now ("Teaching week 5"). */
  liveWeek?: boolean
  /** A second link on a card, to its how-to article. */
  guide?: { label: string; href: string }
}

export interface MenuAside {
  title: string
  items: MenuLink[]
}

interface MenuBase {
  aside?: MenuAside
  /** A "see all" row under the panel, unless the panel already links there. */
  footer?: { label: string; href: string }
}

/** Icon rows: a name and one line on what is there. */
export interface ListMenu extends MenuBase {
  kind: "list"
  title: string
  items: MenuLink[]
  /** Two columns of rows, for short labels like places. */
  columns?: 2
}

/** Cards in a 2-column grid: a name, what it does, and a fact or guide. */
export interface CardMenu extends MenuBase {
  kind: "cards"
  title: string
  items: MenuLink[]
}

export type Menu = ListMenu | CardMenu

const TOOL_DETAILS: Record<string, { icon: LucideIcon; desc: string }> = {
  "/developers/mcp": {
    icon: Bot,
    desc: "Ask Claude or ChatGPT about courses and exams"
  },
  "/screenshot": {
    icon: Smartphone,
    desc: "Turn your timetable into a lock screen"
  }
}

export const NAV_MENUS: Record<string, Menu> = {
  "/mods": {
    kind: "list",
    title: "Browse courses",
    items: [
      {
        label: "All courses",
        href: "/mods",
        desc: "Search by code, title or school",
        icon: Library
      },
      {
        label: "Favourites",
        href: "/mods?favouritesOnly=true",
        desc: "Courses you have saved",
        icon: Heart
      }
    ]
  },
  "/tools": {
    kind: "cards",
    title: "Tools",
    items: siteConfig.tools.map((tool) => {
      const guide = tool.guide as { label: string; href: string } | null
      return {
        label: tool.name,
        href: tool.href,
        icon: TOOL_DETAILS[tool.href]?.icon,
        desc: TOOL_DETAILS[tool.href]?.desc ?? tool.desc,
        isNew: tool.isNew,
        meta: `${tool.time} · ${tool.facts[0]}`,
        // No guide link when the guide is the tool page itself.
        guide:
          guide && guide.href !== tool.href
            ? { label: "Guide", href: guide.href }
            : undefined
      }
    }),
    footer: { label: "All tools", href: "/tools" }
  },
  "/developers": {
    kind: "list",
    title: "Build with GWMods",
    items: [
      {
        label: "MCP server",
        href: "/developers/mcp",
        desc: "Ask Claude or ChatGPT about courses",
        icon: Bot
      },
      {
        label: "REST API",
        href: "/developers/api",
        desc: "Courses, sections and exams as JSON",
        icon: Braces
      },
      {
        label: "WebMCP",
        href: "/developers/webmcp",
        desc: "Let an assistant edit your saved plans",
        icon: MousePointerClick
      },
      {
        label: "Quickstart",
        href: "/developers/quickstart",
        desc: "Your first request in a minute",
        icon: Rocket
      }
    ],
    aside: {
      title: "Open source",
      items: [
        { label: "GitHub", href: "/developers/github", icon: Github },
        {
          label: "Your first contribution",
          href: "/developers/github/first-contribution"
        },
        { label: "Data freshness", href: "/developers/freshness" },
        { label: "Status and limits", href: "/developers/status" }
      ]
    },
    footer: { label: "Developer docs", href: "/developers" }
  }
}
