// The pages of the developer docs, in nav order. DevDocsLayout renders the
// side tree (and the phone tabs) from this, and the overview page renders its
// cards from it. `group` is the heading the page sits under in the tree.
export const DEV_PAGES = [
  {
    group: "Get started",
    href: "/developers",
    label: "Overview",
    description: "Terms of use, basics and best practices."
  },
  {
    group: "Get started",
    href: "/developers/quickstart",
    label: "Quickstart",
    description: "Make your first request in a minute, with curl or fetch."
  },
  {
    group: "Data",
    href: "/developers/api",
    label: "REST API",
    description:
      "One course as JSON, plus open data files for courses, class sections and exams."
  },
  {
    group: "Community",
    href: "/developers/github",
    label: "GitHub",
    description: "Explore the source code, contribute or star the project."
  }
] as const

/** The pages grouped for the side tree, keeping nav order. */
export const DEV_GROUPS = DEV_PAGES.reduce<
  { name: string; pages: (typeof DEV_PAGES)[number][] }[]
>((groups, page) => {
  const last = groups[groups.length - 1]
  if (last?.name === page.group) last.pages.push(page)
  else groups.push({ name: page.group, pages: [page] })
  return groups
}, [])

// The developer side nav. Pages not in DEV_PAGES (data reference, freshness,
// status) are reached from here.
type NavLink = { href: string; label: string }
type NavItem = NavLink | { subheading: string }

export const DEV_NAV: { title: string; items: NavItem[] }[] = [
  {
    title: "Get started",
    items: [
      { href: "/developers", label: "Overview" },
      { href: "/developers/quickstart", label: "Quickstart" }
    ]
  },
  {
    title: "Community",
    items: [
      { href: "/developers/github", label: "GitHub" },
      {
        href: "/developers/github/first-contribution",
        label: "Your first contribution"
      }
    ]
  },
  {
    title: "Build with the data",
    items: [
      { href: "/developers/api", label: "REST API" },
      { href: "/developers/data", label: "Data reference" },
      { href: "/developers/freshness", label: "Data freshness" },
      { href: "/developers/status", label: "Status and limits" }
    ]
  }
]

/** Every plain link in the side nav, in order, for the phone page pills. */
export const DEV_LINKS = DEV_NAV.flatMap((section) => section.items).filter(
  (item): item is NavLink => "href" in item
)
