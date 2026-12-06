export const siteConfig = {
  url: "https://gwmod.gwmods.workers.dev",
  name: "GWCourses",
  ogImage: "https://gwmod.gwmods.workers.dev/og-image.png",
  ogImageAlt:
    "GWCourses: build your GW timetable in minutes, shown with a weekly class schedule",
  metatags: {
    default: {
      title: "GW Timetable Planner and Course Finder | GWCourses",
      desc: "Plan GW timetables, compare sections and check final exam times. Free, unofficial, and no login needed. Share and export your schedule.",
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
          name: "GWCourses contributors",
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
      desc: "Open a shared GW timetable, review the courses and class times, then copy it into your own GWCourses planner to edit."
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
      desc: "How GWCourses handles your data: timetables stay in your browser, no analytics or tracking cookies, and short-lived server logs at our host."
    },
    terms: {
      title: "Terms of Use",
      desc: "The terms for using GWCourses: a free, unofficial GW planning tool, with no warranty, and not affiliated with George Washington University."
    },
    calendar: {
      title: "GW Academic Calendar: Teaching Weeks, Recess and Holidays",
      desc: "GW teaching weeks, recess week, revision and exam weeks, public holidays and no-class days, from GW's official academic calendar. Subscribe in your calendar app."
    },
    changelog: {
      title: "Changelog",
      desc: "See recent GWCourses updates, including timetable planning improvements, course browser changes, article guides, data refreshes, and export fixes."
    },
    articles: {
      title: "GW Course Planning Guides",
      desc: "Read GWCourses guides on planning GW courses, choosing BDEs, understanding Common Core courses, balancing workload, and preparing for GWeb."
    },
    developers: {
      title: "GWCourses API for Developers",
      desc: "Free public API and open data for GW courses, class sections and exam timetables. No key needed. Built for student projects."
    },
    developersApi: {
      title: "GWCourses REST API and Open Data",
      desc: "Free public course API and open JSON files for GW courses, class sections and exam timetables. No key needed, with an OpenAPI file."
    },
    degreemap: {
      title: "DegreeMAP Planner",
      desc: "Add your GW DegreeMAP audit to see the requirements you still need, the classes that meet them this term, and the classes that count toward more than one."
    },
    sitemap: {
      title: "Sitemap",
      desc: "Browse every major GWCourses page, planning guide, and GW course detail page from one organized sitemap."
    },
    debug: {
      title: "Reset Data",
      desc: "Inspect and reset local GWCourses timetable data when your planner, settings, or saved courses behave unexpectedly after an update."
    },
    feedback: {
      title: "Feedback",
      desc: "Share feedback, report issues, or suggest improvements for GWCourses. This project is maintained by one person and all input is appreciated."
    },
    studentLinks: {
      title: "GW Student Links",
      desc: "Quick links to the most-used GW student portals: GWeb, NTULearn, Degree Audit, CareerAxis, GEM, library booking, and more."
    },
    exams: {
      title: "GW Exam Schedule",
      desc: "Browse GW's final exam schedule by date, time and course code, with rooms and per-section times.",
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
  // Calendar, Articles and Links are NTU features that are not
  // linked until GW versions exist; their pages are still in the codebase.
  navLinks: [
    { label: "Timetable", route: "/timetable" },
    { label: "Courses", route: "/classes" },
    { label: "DegreeMAP", route: "/degreemap" },
    { label: "Exams", route: "/exams" },
    { label: "Map", route: "/maps" }
  ],
  features: {
    /** Foggy Bottom campus map and walking times between classes. */
    campusMap: true
  },
  links: {
    github: "https://github.com/pbm5dc5ymw-code",
    repo: "https://github.com/pbm5dc5ymw-code/GWMOD",
    // The project this site is based on (MIT), credited in the footer.
    upstream: "https://github.com/Dallas-Ng/ntu-mods"
  }
} as const
