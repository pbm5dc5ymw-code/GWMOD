import {
  Braces,
  Github,
  Heart,
  Library,
  Rocket,
  type LucideIcon
} from "lucide-react"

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

export const NAV_MENUS: Record<string, Menu> = {
  "/classes": {
    kind: "list",
    title: "Browse courses",
    items: [
      {
        label: "All courses",
        href: "/classes",
        desc: "Search by code, title or school",
        icon: Library
      },
      {
        label: "Favourites",
        href: "/classes?favouritesOnly=true",
        desc: "Courses you have saved",
        icon: Heart
      }
    ]
  },
  "/developers": {
    kind: "list",
    title: "Build with GWCourses",
    items: [
      {
        label: "REST API",
        href: "/developers/api",
        desc: "Courses, sections and exams as JSON",
        icon: Braces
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
