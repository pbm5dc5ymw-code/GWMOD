// The developer docs: an overview and the API reference. DevDocsLayout renders
// the side nav (and the phone tabs) from this.
type NavLink = { href: string; label: string }
type NavItem = NavLink | { subheading: string }

export const DEV_NAV: { title: string; items: NavItem[] }[] = [
  {
    title: "Developers",
    items: [
      { href: "/developers", label: "Overview" },
      { href: "/developers/api", label: "REST API" }
    ]
  }
]

/** Every plain link in the side nav, in order, for the phone page pills. */
export const DEV_LINKS = DEV_NAV.flatMap((section) => section.items).filter(
  (item): item is NavLink => "href" in item
)
