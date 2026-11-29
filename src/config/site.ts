export const siteConfig = {
  url: "https://gwmods.com",
  name: "GWMods",
  ogImage: "https://gwmods.com/og-image.png",
  ogImageAlt:
    "GWMods: build your GW timetable in minutes, shown with a weekly class schedule",
  metatags: {
    default: {
      title: "GW Timetable Planner and Module Finder | GWMods",
      desc: "Plan GW timetables, compare indexes, check exams, and use free tools like the FGO optimiser and CGPA planner. Share and export your schedule.",
      keywords: [
        "GW",
        "George Washington University",
        "stars",
        "STARS",
        "gwmods",
        "gw mods",
        "ntu stars",
        "ntu courses",
        "ntu timetable",
        "ntu modules",
        "ntu course planner"
      ],
      authors: [
        {
          name: "Dallas Ng",
          url: "https://github.com/Dallas-Ng"
        }
      ]
    },
    timetable: {
      title: "GW Timetable Planner: Build Your STARS Schedule",
      desc: "Plan your GW timetable for STARS registration. Compare indexes, check clashes, see the walk between classes on the campus map, and share or export to calendar. No login."
    },
    share: {
      title: "Shared GW Timetable",
      desc: "Open a shared GW timetable, review the modules and class times, then copy it into your own GWMods planner to edit."
    },
    mods: {
      title: "GW Modules, Courses & Indexes",
      desc: "Browse all GW courses and modules. Search by code or title, compare indexes, check exam dates, view class times, venues, and prerequisites. Updated each semester."
    },
    faq: {
      title: "FAQ: Frequently Asked Questions",
      desc: "Find quick answers for planning GW timetables, browsing modules, choosing indexes, exporting schedules, sharing links, and understanding how your data is stored."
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
      desc: "See recent GWMods updates, including timetable planning improvements, module browser changes, article guides, data refreshes, and export fixes."
    },
    articles: {
      title: "GW Module Planning Guides",
      desc: "Read GWMods guides on planning GW modules, choosing BDEs, understanding Common Core modules, balancing workload, and preparing for STARS."
    },
    developers: {
      title: "GWMods API for Developers",
      desc: "Free public API and open data for GW modules, class indexes and exam timetables. No key needed. Built for student projects and AI tools."
    },
    developersApi: {
      title: "GWMods REST API and Open Data",
      desc: "Free public module API and open JSON files for GW modules, class indexes and exam timetables. No key needed, with an OpenAPI file."
    },
    developersMcp: {
      title: "GWMods MCP Server for Claude and ChatGPT",
      desc: "Add the GWMods MCP server to Claude, ChatGPT, Claude Code or Cursor to look up GW modules, class indexes and exams. Free, read-only, no sign-in."
    },
    developersWebmcp: {
      title: "GWMods WebMCP and AI Discovery Files",
      desc: "WebMCP browser tools for your own GW timetable plans, plus llms.txt, the AI catalog and the tool list for crawlers and agents."
    },
    sitemap: {
      title: "Sitemap",
      desc: "Browse every major GWMods page, planning guide, and GW module detail page from one organized sitemap."
    },
    debug: {
      title: "Reset Data",
      desc: "Inspect and reset local GWMods timetable data when your planner, settings, or saved modules behave unexpectedly after an update."
    },
    feedback: {
      title: "Feedback",
      desc: "Share feedback, report issues, or suggest improvements for GWMods. This project is maintained by one person and all input is appreciated."
    },
    studentLinks: {
      title: "GW Student Links",
      desc: "Quick links to the most-used GW student portals: STARS, NTULearn, Degree Audit, CareerAxis, GEM, library booking, and more."
    },
    tools: {
      title: "GW Student Tools",
      desc: "Free tools for GW students: the FGO Optimiser for choosing which modules to Flexible-Grade, a CGPA planner for honours classes, a timetable wallpaper maker, and more."
    },
    cgpa: {
      title: "GW CGPA Calculator: What Grades Do You Need for Honours?",
      desc: "Free GW CGPA planner. Enter your CGPA and remaining AU, or upload your transcript, to see the average grade needed for Merit, Distinction or Highest Distinction. Runs in your browser."
    },
    fgo: {
      title: "GW FGO Optimiser: Which Modules Should You FGO?",
      desc: "Upload your GW transcript and find the modules to Flexible-Grade (FGO) for the highest CGPA. Handles earlier FGO and S/U use. Runs in your browser, nothing is uploaded."
    },
    exams: {
      title: "GW Exam Schedule",
      desc: "Browse the GW exam schedule by date, time, and module code. Find exam durations and search by module for the current semester.",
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
  navLinks: [
    { label: "Timetable", route: "/timetable" },
    { label: "Mods", route: "/mods" },
    { label: "Maps", route: "/maps" },
    { label: "Exams", route: "/exams" },
    { label: "Calendar", route: "/calendar" },
    { label: "Tools", route: "/tools" },
    { label: "Articles", route: "/articles" },
    { label: "Links", route: "/links" },
    { label: "Developers", route: "/developers" }
  ],
  tools: [
    {
      name: "AI Assistant Connector",
      href: "/developers/mcp",
      isNew: true,
      desc: "Add GWMods to Claude or ChatGPT and ask about modules, class indexes and exams",
      facts: ["No sign-in", "Read-only course data"],
      time: "1 min",
      guide: {
        label: "Read about it",
        href: "/developers/mcp"
      }
    },
    {
      name: "FGO Optimiser",
      href: "/tools/fgo-optimiser",
      isNew: false,
      desc: "Upload your transcript and find the modules to Flexible-Grade for the highest CGPA",
      facts: ["Reads your transcript PDF", "24 or 21 AU quota"],
      time: "5 min",
      guide: {
        label: "Step-by-step guide",
        href: "/articles/ntu-fgo-optimiser-guide"
      }
    },
    {
      name: "CGPA Planner",
      href: "/tools/cgpa-planner",
      isNew: false,
      desc: "See the average grade you need over your remaining AU to reach Merit, Distinction or Highest Distinction",
      facts: ["Type your CGPA or upload", "Grade needed per class"],
      time: "2 min",
      guide: {
        label: "Step-by-step guide",
        href: "/articles/ntu-cgpa-planner-guide"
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
    github: "https://github.com/Dallas-Ng",
    linkedIn: "https://www.linkedin.com/in/dallas-ng/",
    repo: "https://github.com/Dallas-Ng/ntu-mods",
    telegram: "https://t.me/dallas_ng",
    coffee: "https://buymeacoffee.com/dallasng",
    sponsor: "https://github.com/sponsors/Dallas-Ng",
    // Official directory listings of the MCP server.
    claudeDirectory: "https://claude.ai/directory/gwmods",
    openaiDirectory:
      "https://chatgpt.com/plugins/plugin_asdk_app_6adb29ef41c88191a71fe55fc2d0aa6a"
  }
} as const
