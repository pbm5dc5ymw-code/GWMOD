export const siteConfig = {
  url: "https://gw-mods.gwmods.workers.dev",
  name: "GWMods",
  ogImage: "https://gw-mods.gwmods.workers.dev/og-image.png",
  ogImageAlt:
    "GWMods: build your GW timetable in minutes, shown with a weekly class schedule",
  metatags: {
    default: {
      title: "GW Timetable Planner and Course Finder | GWMods",
      desc: "Plan GW timetables, compare sections, check exams, and use free tools like the FGO optimiser and CGPA planner. Share and export your schedule.",
      keywords: [
        "GW",
        "George Washington University",
        "stars",
        "STARS",
        "gwmods",
        "gw courses",
        "ntu stars",
        "ntu courses",
        "ntu timetable",
        "ntu courses",
        "ntu course planner"
      ],
      authors: [
        {
          name: "GWMods contributors",
          url: "https://github.com/pbm5dc5ymw-code/GWMOD"
        }
      ]
    },
    timetable: {
      title: "GW Timetable Planner: Build Your GWeb Schedule",
      desc: "Plan your GW timetable for GW registration. Compare sections, check clashes, see the walk between classes on the campus map, and share or export to calendar. No login."
    },
    share: {
      title: "Shared GW Timetable",
      desc: "Open a shared GW timetable, review the courses and class times, then copy it into your own GWMods planner to edit."
    },
    mods: {
      title: "GW Courses, Courses & Sections",
      desc: "Browse all GW courses and courses. Search by code or title, compare sections, check exam dates, view class times, venues, and prerequisites. Updated each semester."
    },
    faq: {
      title: "FAQ: Frequently Asked Questions",
      desc: "Find quick answers for planning GW timetables, browsing courses, choosing sections, exporting schedules, sharing links, and understanding how your data is stored."
    },
    privacy: {
      title: "Privacy Policy",
      desc: "Learn what GWMods stores locally, what analytics may collect, how feedback submissions are handled, and how your timetable data stays on your device."
    },
    terms: {
      title: "Terms of Use",
      desc: "The terms for using GWMods: a free, unofficial GW planning tool, with no warranty, and not affiliated with George Washington University."
    },
    screenshot: {
      title: "GW Timetable Wallpaper Maker",
      desc: "Compose your GW timetable as a clean lockscreen wallpaper or shareable image, with presets for phone screens and simple positioning controls."
    },
    calendar: {
      title: "GW Academic Calendar: Teaching Weeks, Recess and Holidays",
      desc: "GW teaching weeks, recess week, revision and exam weeks, public holidays and no-class days, from GW's official academic calendar. Subscribe in your calendar app."
    },
    changelog: {
      title: "Changelog",
      desc: "See recent GWMods updates, including timetable planning improvements, course browser changes, article guides, data refreshes, and export fixes."
    },
    articles: {
      title: "GW Course Planning Guides",
      desc: "Read GWMods guides on planning GW courses, choosing BDEs, understanding Common Core courses, balancing workload, and preparing for GWeb."
    },
    developers: {
      title: "GWMods API for Developers",
      desc: "Free public API and open data for GW courses, class sections and exam timetables. No key needed. Built for student projects and AI tools."
    },
    developersApi: {
      title: "GWMods REST API and Open Data",
      desc: "Free public course API and open JSON files for GW courses, class sections and exam timetables. No key needed, with an OpenAPI file."
    },
    developersMcp: {
      title: "GWMods MCP Server for Claude and ChatGPT",
      desc: "Add the GWMods MCP server to Claude, ChatGPT, Claude Code or Cursor to look up GW courses, class sections and exams. Free, read-only, no sign-in."
    },
    developersWebmcp: {
      title: "GWMods WebMCP and AI Discovery Files",
      desc: "WebMCP browser tools for your own GW timetable plans, plus llms.txt, the AI catalog and the tool list for crawlers and agents."
    },
    sitemap: {
      title: "Sitemap",
      desc: "Browse every major GWMods page, planning guide, and GW course detail page from one organized sitemap."
    },
    debug: {
      title: "Reset Data",
      desc: "Inspect and reset local GWMods timetable data when your planner, settings, or saved courses behave unexpectedly after an update."
    },
    feedback: {
      title: "Feedback",
      desc: "Share feedback, report issues, or suggest improvements for GWMods. This project is maintained by one person and all input is appreciated."
    },
    studentLinks: {
      title: "GW Student Links",
      desc: "Quick links to the most-used GW student portals: GWeb, NTULearn, Degree Audit, CareerAxis, GEM, library booking, and more."
    },
    tools: {
      title: "GW Student Tools",
      desc: "Free tools for GW students: the FGO Optimiser for choosing which courses to Flexible-Grade, a CGPA planner for honours classes, a timetable wallpaper maker, and more."
    },
    cgpa: {
      title: "GW CGPA Calculator: What Grades Do You Need for Honours?",
      desc: "Free GW CGPA planner. Enter your CGPA and remaining credits, or upload your transcript, to see the average grade needed for Merit, Distinction or Highest Distinction. Runs in your browser."
    },
    fgo: {
      title: "GW FGO Optimiser: Which Courses Should You FGO?",
      desc: "Upload your GW transcript and find the courses to Flexible-Grade (FGO) for the highest CGPA. Handles earlier FGO and S/U use. Runs in your browser, nothing is uploaded."
    },
    exams: {
      title: "GW Exam Schedule",
      desc: "Browse the GW exam schedule by date, time, and course code. Find exam durations and search by course for the current semester.",
      keywords: [
        "GW exam schedule",
        "GW exam timetable",
        "GW exam dates",
        "GW final exams",
        "George Washington University exam schedule",
        "GW exam times"
      ]
    }
  },
  // Maps, Calendar, Articles and Links are NTU features that are not
  // linked until GW versions exist; their pages are still in the codebase.
  navLinks: [
    { label: "Timetable", route: "/timetable" },
    { label: "Courses", route: "/mods" },
    { label: "Exams", route: "/exams" },
    { label: "Tools", route: "/tools" },
    { label: "Developers", route: "/developers" }
  ],
  features: {
    /** NTU's MazeMap campus map and walking times. No GW map yet. */
    campusMap: false
  },
  tools: [
    {
      name: "AI Assistant Connector",
      href: "/developers/mcp",
      isNew: true,
      desc: "Add GWMods to Claude or ChatGPT and ask about courses, class sections and exams",
      facts: ["No sign-in", "Read-only course data"],
      time: "1 min",
      guide: {
        label: "Read about it",
        href: "/developers/mcp"
      }
    },
    {
      name: "Wallpaper Maker",
      href: "/screenshot",
      isNew: false,
      desc: "Export your timetable as a phone wallpaper or shareable image",
      facts: ["Phone sized", "Uses your timetable"],
      time: "1 min",
      guide: null
    }
  ],
  links: {
    github: "https://github.com/pbm5dc5ymw-code",
    repo: "https://github.com/pbm5dc5ymw-code/GWMOD",
    // The project this site is based on (MIT), credited in the footer.
    upstream: "https://github.com/Dallas-Ng/ntu-mods",
    // Official directory listings of the MCP server. null until GWMods is
    // listed; the docs show "Coming soon" instead of a link.
    claudeDirectory: null as string | null,
    openaiDirectory: null as string | null
  }
} as const
