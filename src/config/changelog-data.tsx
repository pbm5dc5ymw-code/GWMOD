import type React from "react"

import { TextLink } from "@/components/ui/text-link"

export type ChangelogCategory =
  "New Feature" | "Improvement" | "Bug Fix" | "Content" | "Data" | "Performance"

export interface ChangelogItem {
  category: ChangelogCategory
  content: React.ReactNode
}

export interface ChangelogRelease {
  id: string
  title: string
  date: string
  note?: string
  items: ChangelogItem[]
}

const hashRelease = ({
  title,
  date
}: Pick<ChangelogRelease, "title" | "date">): string => {
  const str = `${title}::${date}`
  let hash = 5381
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 33) ^ str.charCodeAt(i)
  }
  return (hash >>> 0).toString(36)
}

export const ChangelogLink = ({
  href,
  children
}: {
  href: string
  children: React.ReactNode
}) => <TextLink href={href}>{children}</TextLink>

export const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec"
]

// "Landing page redesign" + "17 Oct 2026" -> "landing-page-redesign-2026-10-17"
export const getReleaseSlug = ({ title, date }: ChangelogRelease) => {
  const [day, month, year] = date.split(" ")
  const monthNumber = String(MONTHS.indexOf(month.slice(0, 3)) + 1).padStart(
    2,
    "0"
  )
  const titleSlug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")

  return `${titleSlug}-${year}-${monthNumber}-${day.padStart(2, "0")}`
}

const CHANGELOG_BASE: Omit<ChangelogRelease, "id">[] = [
  {
    title: "Navigation, academic calendar and student guides",
    date: "26 Nov 2026",
    items: [
      {
        category: "Improvement",
        content: (
          <>
            The redesigned navigation groups related pages into menus on desktop
            and expandable sections on phones. Calendar links directly to the
            academic calendar, and Developers has its own menu. The semester
            indicator shows the current teaching week, course, section and exam
            counts, and when the data was last updated.
          </>
        )
      },
      {
        category: "New Feature",
        content: (
          <>
            New{" "}
            <ChangelogLink href="/calendar">academic calendar</ChangelogLink>{" "}
            page: this week&apos;s teaching week, the dates of every week,
            recess, the revision and exam weeks, public holidays and what each
            one means for classes. Subscribe to it in Google Calendar, Apple
            Calendar or Outlook, and your calendar app updates it when GW
            changes a date.
          </>
        )
      },
      {
        category: "Improvement",
        content: (
          <>
            Calendar export now reads its dates from the official{" "}
            <ChangelogLink href="https://www.ntu.edu.sg/admissions/matriculation/academic-calendars">
              GW academic calendar
            </ChangelogLink>
            . Classes on public holidays and replacement holidays are left out,
            and so are classes after 2.30pm on the eves of New Year&apos;s Day,
            Chinese New Year, Hari Raya Puasa and Deepavali.
          </>
        )
      },
      {
        category: "New Feature",
        content: (
          <>
            The exported calendar now marks recess week, the revision and exam
            weeks, each public holiday, and the no-class window on
            Students&apos; Union Day. Events keep their IDs, so importing again
            updates them in place.
          </>
        )
      },
      {
        category: "Improvement",
        content: (
          <>
            Search engines and other tools get clearer information about the
            campus map, courses, exams, articles and planning tools. The{" "}
            <ChangelogLink href="/developers/data">
              open data catalogue
            </ChangelogLink>{" "}
            lists downloadable GWMods datasets.
          </>
        )
      },
      {
        category: "Content",
        content: (
          <>
            Refreshed student guides with AY2026/27 Semester 2 dates, more
            registration guidance, sports BDEs and updated GW sign-in links.
            Added a{" "}
            <ChangelogLink href="/articles/ntu-academic-calendar-ay2027">
              provisional AY2027/28 academic calendar guide
            </ChangelogLink>
            .
          </>
        )
      }
    ]
  },
  {
    title: "Degree Audit PDF support for CGPA and FGO tools",
    date: "24 Nov 2026",
    items: [
      {
        category: "New Feature",
        content: (
          <>
            The{" "}
            <ChangelogLink href="/tools/fgo-optimiser">
              FGO Optimiser
            </ChangelogLink>{" "}
            and{" "}
            <ChangelogLink href="/tools/cgpa-planner">
              CGPA Planner
            </ChangelogLink>{" "}
            now accept GW Degree Audit PDFs printed from a browser, in addition
            to official transcripts from the Self-Help Transcript System. In the
            FGO Optimiser, BDE courses, programme FGO quota and earlier FGO
            usage are filled in automatically from the Degree Audit.
          </>
        )
      },
      {
        category: "Bug Fix",
        content: (
          <>
            Fixed upload failures when uploading a Degree Audit PDF (including
            wrapped multi-line course titles) or a PDF with no letter-graded
            courses yet. PDFs that only contain exempted, in-progress or
            pass/fail courses now show a clear message instead of a generic
            unreadable-file error.
          </>
        )
      }
    ]
  },
  {
    title: "Semester 2 exam date year fix",
    date: "23 Nov 2026",
    items: [
      {
        category: "Data",
        content: (
          <>
            Fixed three AY 2026/2027 Semester 2 exams (AB1211, HP3805 and
            HS2019) whose dates appeared as May 2026 instead of May 2027 on the{" "}
            <ChangelogLink href="/timetable">timetable</ChangelogLink> and{" "}
            <ChangelogLink href="/exams">exam schedule</ChangelogLink>.
          </>
        )
      }
    ]
  },
  {
    title: "Campus map lab locations and split-week walking routes",
    date: "22 Nov 2026",
    note: "Fixes in this release are based on bug reports from an anonymous student. Thank you!",
    items: [
      {
        category: "Bug Fix",
        content: (
          <>
            The <ChangelogLink href="/maps">campus map</ChangelogLink> now pins
            HPL to the Hardware Project Lab (N4-01C-09A, Level 1) and SPL to the
            Software Projects Lab (N4-B1B-11, Basement 1) in Block N4, instead
            of matching HPL to the HPLC room at NIE7.
          </>
        )
      },
      {
        category: "Bug Fix",
        content: (
          <>
            Walking between classes on the{" "}
            <ChangelogLink href="/timetable">timetable</ChangelogLink> now folds
            split-week entries (such as e-Learning Week online slots or one-week
            room changes) into a single stop with its alternate weeks noted,
            instead of showing false overlap warnings or dropping walking legs.
            Classes on disjoint teaching weeks no longer report clashes.
          </>
        )
      }
    ]
  },
  {
    title: "Hide courses, colour control and exam periods",
    date: "18 Nov 2026",
    note: "All features and improvements in this release are based on feedback from an anonymous student. Thank you!",
    items: [
      {
        category: "New Feature",
        content: (
          <>
            Hide a course without removing it. Each course in the{" "}
            <ChangelogLink href="/timetable">timetable</ChangelogLink> sidebar
            has an eye button. A hidden course leaves the grid, the screenshot,
            the map, walk times and clash counts, but stays registered with its
            chosen section. Hidden courses are saved per plan. Docs:{" "}
            <ChangelogLink href="/articles/ntu-timetable-planner-guide">
              GW Timetable Planner Guide
            </ChangelogLink>
            .
          </>
        )
      },
      {
        category: "New Feature",
        content: (
          <>
            Set the colour and opacity of your classes. Turn on Granular control
            in Appearance, then tap a class type (LEC, LAB, SEM, TUT, DES, PRJ)
            to change every block of that type. Use the palette button on a
            course to change that course only. A course setting wins over a
            class type setting. The (i) beside Granular control has a short
            guide.
          </>
        )
      },
      {
        category: "New Feature",
        content: (
          <>
            The <ChangelogLink href="/exams">Exam Schedule</ChangelogLink> now
            lists Semester 1 and Semester 2 exams of the newest academic year
            together, with a semester filter, so Semester 1 exams stay visible
            after Semester 2 is released. Exam rows link to a course page only
            when that course has one.
          </>
        )
      },
      {
        category: "Improvement",
        content: (
          <>
            The semester-only filter in the{" "}
            <ChangelogLink href="/mods">course browser</ChangelogLink> now names
            the current semester, and the{" "}
            <ChangelogLink href="/faq">FAQ</ChangelogLink> shows which semester
            each dataset covers, with its count of courses, class sections and
            exams.
          </>
        )
      },
      {
        category: "Data",
        content: (
          <>
            AY 2026/2027 Semester 1 and Semester 2 course data, class sections
            and the Semester 2 exam timetable (26 April to 6 May 2027) are
            refreshed.
          </>
        )
      }
    ]
  },
  {
    title: "A more consistent site",
    date: "24 Oct 2026",
    items: [
      {
        category: "Improvement",
        content: (
          <>
            Every page now shares the same cards, links, buttons, headings and
            icons. Text is easier to read in light mode, cards stand out from
            the page, and hovering anything clickable gives the same feedback
            everywhere.
          </>
        )
      },
      {
        category: "Improvement",
        content: (
          <>
            The <ChangelogLink href="/developers">developer docs</ChangelogLink>{" "}
            have an On this page list again, and the page sits centred between
            its two side navs. On phones, both navs open as drawers from a bar
            under the menu.
          </>
        )
      },
      {
        category: "Content",
        content: (
          <>
            <ChangelogLink href="/links">Student links</ChangelogLink> adds the
            official campus map, One Stop @ SAC, a Student life section with
            clubs, the Students&apos; Union and health care, and every GWMods
            page.
          </>
        )
      },
      {
        category: "Bug Fix",
        content: (
          <>
            On phones, tapping the dimmed area beside an open drawer now closes
            it, and the copy button on code no longer shows above the menu.
          </>
        )
      }
    ]
  },
  {
    title: "MCP server",
    date: "23 Oct 2026",
    items: [
      {
        category: "New Feature",
        content: (
          <>
            A public, read-only{" "}
            <ChangelogLink href="/developers/mcp">MCP server</ChangelogLink>{" "}
            lets AI assistants such as Claude and ChatGPT search courses and
            read class sections and exams. No account or key is needed.
          </>
        )
      },
      {
        category: "Content",
        content: (
          <>
            The <ChangelogLink href="/privacy">privacy policy</ChangelogLink>{" "}
            now covers what the MCP server logs, and the{" "}
            <ChangelogLink href="/terms">terms of use</ChangelogLink> name it
            alongside the public API.
          </>
        )
      }
    ]
  },
  {
    title: "Timetable redesign",
    date: "22 Oct 2026",
    items: [
      {
        category: "New Feature",
        content: (
          <>
            The <ChangelogLink href="/timetable">timetable</ChangelogLink> page
            has been redesigned. A single toolbar holds every tool, plans can be
            named, the side panel can sit beside or below the grid, and the new
            Appearance dialog changes the radius, density, contrast and colour
            palette. Walking between classes now opens as a map dialog, and the
            shared timetable page uses the same layout with a clearer copy
            dialog. Everything that changed:{" "}
            <ChangelogLink href="/articles/ntu-timetable-planner-redesign">
              GW Timetable Planner Redesign
            </ChangelogLink>
            .
          </>
        )
      },
      {
        category: "Improvement",
        content: (
          <>
            Standardised scale is a new table setting that gives every half hour
            the same height. Save to calendar shows a preview before the
            download, and actions that would overwrite a plan now ask first.
          </>
        )
      },
      {
        category: "Improvement",
        content: (
          <>
            Dialogs become drawers on phones with consistent spacing and
            scrolling, and the page no longer jumps while it loads.
          </>
        )
      }
    ]
  },
  {
    title: "Walking between classes",
    date: "21 Oct 2026",
    items: [
      {
        category: "New Feature",
        content: (
          <>
            The <ChangelogLink href="/timetable">timetable</ChangelogLink> page
            now has a Walking between classes button under Generate Timetable.
            Pick a day to see your classes in order on the campus map, the
            walking time between each pair of venues, and a warning when the gap
            is too short. Walks are looked up only when you open it, for one day
            at a time. The Calendar, Generate and AI tabs are gone: generate
            options now show by default. Docs:{" "}
            <ChangelogLink href="/articles/ntu-timetable-planner-guide">
              GW Timetable Planner Guide
            </ChangelogLink>
            .
          </>
        )
      }
    ]
  },
  {
    title: "Campus map",
    date: "20 Oct 2026",
    items: [
      {
        category: "New Feature",
        content: (
          <>
            New <ChangelogLink href="/maps">campus map</ChangelogLink>. Search
            any lecture theatre, tutorial room, hall or canteen, see which level
            it is on with indoor floor plans from Basement 7 to Level 9, and get
            walking directions with times between classes. Switch between
            standard, hybrid and satellite views, browse halls, food, bus stops,
            car parks and toilets, and share a link that opens the exact view.
            Docs:{" "}
            <ChangelogLink href="/articles/ntu-campus-map-guide">
              GW Campus Map: Find Any Lecture Theatre, Room and Walking Route
            </ChangelogLink>
            .
          </>
        )
      },
      {
        category: "Data",
        content: (
          <>
            Venues from the last two semesters are matched to rooms using the
            official facilities list and room codes. A few are matched by name
            only and are marked as approximate on the map.
          </>
        )
      }
    ]
  },
  {
    title: "Developers page",
    date: "19 Oct 2026",
    items: [
      {
        category: "New Feature",
        content: (
          <>
            New{" "}
            <ChangelogLink href="/developers">developers page</ChangelogLink>{" "}
            documents the free course API and the open course, section and exam
            data, with a try-it box and an OpenAPI file for student projects.
          </>
        )
      },
      {
        category: "Content",
        content: (
          <>
            The <ChangelogLink href="/privacy">privacy policy</ChangelogLink>{" "}
            now covers the public API and AI assistants that use WebMCP.
          </>
        )
      }
    ]
  },
  {
    title: "AI agent support",
    date: "18 Oct 2026",
    items: [
      {
        category: "New Feature",
        content: (
          <>
            [Dev preview] GWMods now offers its tools to AI agents through
            WebMCP, a new browser standard that is still in early testing and
            depends mostly on the Chrome team. In a supporting browser, an
            assistant can search courses, check which sections fit your plan,
            generate timetables and plan your CGPA, all on your own saved plans.
            Nothing is sent to our servers. Most students will not see a change
            yet. Docs:{" "}
            <ChangelogLink href="/developers/webmcp">
              Read the WebMCP docs
            </ChangelogLink>
            .
          </>
        )
      },
      {
        category: "New Feature",
        content: (
          <>
            A public{" "}
            <ChangelogLink href="/.well-known/ai-catalog.json">
              AI catalog
            </ChangelogLink>{" "}
            and a{" "}
            <ChangelogLink href="/api/modules/SC1003">course API</ChangelogLink>{" "}
            help assistants that cannot run the site find the{" "}
            <ChangelogLink href="/llms.txt">llms.txt</ChangelogLink> summary and
            the open course, section and exam data.
          </>
        )
      }
    ]
  },
  {
    title: "Privacy policy updated",
    date: "17 Oct 2026",
    items: [
      {
        category: "Content",
        content: (
          <>
            The <ChangelogLink href="/privacy">privacy policy</ChangelogLink>{" "}
            now matches how the site works today: feedback is emailed to us
            rather than stored in a database, and the site is hosted on
            Cloudflare.
          </>
        )
      }
    ]
  },
  {
    title: "Landing page redesign",
    date: "17 Oct 2026",
    items: [
      {
        category: "Improvement",
        content: (
          <>
            A new design for the{" "}
            <ChangelogLink href="/">home page</ChangelogLink>! See example
            timetables for different courses, check this semester at a glance
            and find features and guides faster.
          </>
        )
      },
      {
        category: "Improvement",
        content: (
          <>
            Several other pages have been updated with the new design:{" "}
            <ChangelogLink href="/faq">FAQ</ChangelogLink>,{" "}
            <ChangelogLink href="/feedback">feedback</ChangelogLink>,{" "}
            <ChangelogLink href="/changelog">changelog</ChangelogLink>,{" "}
            <ChangelogLink href="/links">links</ChangelogLink>,{" "}
            <ChangelogLink href="/sitemap">sitemap</ChangelogLink>,{" "}
            <ChangelogLink href="/privacy">privacy</ChangelogLink> and{" "}
            <ChangelogLink href="/articles">articles</ChangelogLink>.
          </>
        )
      }
    ]
  },
  {
    title: "AY 2026 Semester 2 now available",
    date: "15 Oct 2026",
    items: [
      {
        category: "Data",
        content: (
          <>
            AY 2026 Semester 2 course data is now live: 1,092 courses and 4,306
            sections available in the{" "}
            <ChangelogLink href="/timetable">timetable</ChangelogLink> and{" "}
            <ChangelogLink href="/mods">course browser</ChangelogLink>. See{" "}
            <ChangelogLink href="/articles/ntu-ay2026-semester-2-whats-new">
              what is new in Semester 2
            </ChangelogLink>
            .
          </>
        )
      },
      {
        category: "Improvement",
        content:
          "Calendar export now uses the Semester 2 start date (11 January 2027) and recess week."
      },
      {
        category: "Content",
        content: (
          <>
            Updated the{" "}
            <ChangelogLink href="/articles/ntu-course-catalogue">
              GW course catalogue
            </ChangelogLink>{" "}
            with Semester 2 course counts. The exam schedule still shows
            Semester 1 until GW releases the Semester 2 timetable.
          </>
        )
      }
    ]
  },
  {
    title: "CGPA Planner",
    date: "8 Oct 2026",
    items: [
      {
        category: "New Feature",
        content: (
          <>
            <ChangelogLink href="/tools/cgpa-planner">
              CGPA Planner
            </ChangelogLink>
            : enter your CGPA and remaining credits, or upload your transcript,
            to see the average grade you need for Merit, Distinction or Highest
            Distinction. Your transcript is read in your browser and never
            uploaded. Docs:{" "}
            <ChangelogLink href="/articles/ntu-honours-classification-cgpa-guide">
              GW honours and CGPA guide
            </ChangelogLink>
            .
          </>
        )
      },
      {
        category: "Content",
        content: (
          <>
            Two new step-by-step guides with screenshots:{" "}
            <ChangelogLink href="/articles/ntu-cgpa-planner-guide">
              How to use the CGPA Planner
            </ChangelogLink>{" "}
            and{" "}
            <ChangelogLink href="/articles/ntu-fgo-optimiser-guide">
              How to use the FGO Optimiser
            </ChangelogLink>
            .
          </>
        )
      }
    ]
  },
  {
    title: "New Tools section and the FGO Optimiser",
    date: "8 Oct 2026",
    items: [
      {
        category: "New Feature",
        content: (
          <>
            New <ChangelogLink href="/tools">Tools</ChangelogLink> page, with a
            link in the navbar and footer, showing every GWMods tool as a card.
            It starts with the FGO Optimiser and the existing{" "}
            <ChangelogLink href="/screenshot">Wallpaper Maker</ChangelogLink>.
          </>
        )
      },
      {
        category: "New Feature",
        content: (
          <>
            <ChangelogLink href="/tools/fgo-optimiser">
              FGO Optimiser
            </ChangelogLink>
            : upload your transcript PDF and see which courses to Flexible-Grade
            for the highest CGPA within your quota and the 12 credits Core, ICC
            and MPE cap. Your transcript is read in your browser and never
            uploaded. Docs:{" "}
            <ChangelogLink href="/articles/ntu-fgo-su-option-guide">
              GW FGO guide
            </ChangelogLink>
            .
          </>
        )
      },
      {
        category: "Improvement",
        content:
          "The optimiser counts FGO you have already used. Courses graded Pass are detected from the transcript, and credits from No Record courses, which no longer appear on a transcript, can be added by hand."
      },
      {
        category: "Improvement",
        content:
          "The optimiser shows how much each course would change your CGPA if you Flexible-Graded it, keeps your CGPA and quota visible while you scroll, and has a Try with sample data button."
      },
      {
        category: "Content",
        content: (
          <>
            The{" "}
            <ChangelogLink href="/articles/ntu-fgo-su-option-guide">
              GW FGO guide
            </ChangelogLink>{" "}
            now opens with a plain definition, adds a Pass vs No Record table
            and new FAQ entries, and links to the optimiser. The{" "}
            <ChangelogLink href="/links">Links</ChangelogLink> page, AI
            instructions, llms.txt and sitemap list the new section too.
          </>
        )
      }
    ]
  },
  {
    title: "Articles, nav, footer and links polish",
    date: "6 Oct 2026",
    items: [
      {
        category: "New Feature",
        content: (
          <>
            <ChangelogLink href="/articles">Articles</ChangelogLink> now show
            unique view counts and can be sorted by date or by views.
          </>
        )
      },
      {
        category: "Improvement",
        content:
          "The More articles section at the bottom of each article now uses richer cards with a thumbnail, category, reading time and description, plus a View all articles link."
      },
      {
        category: "Improvement",
        content:
          "Tables in articles, this changelog and course info now share one consistent design."
      },
      {
        category: "Improvement",
        content:
          "The desktop navigation bar is easier to use, with settings moved into a compact actions area."
      },
      {
        category: "Improvement",
        content:
          "The footer has been redesigned to look cleaner and more modern."
      },
      {
        category: "Improvement",
        content:
          "Scrollbars now follow the dark theme instead of showing light system styling."
      },
      {
        category: "Content",
        content: (
          <>
            The <ChangelogLink href="/links">Links</ChangelogLink> page now
            includes Course Content, Student Email, GW Library, Campus Shuttle,
            Housing, Student Wellbeing, Fee Payment, and the IT Helpdesk. All
            links point to official GW pages.
          </>
        )
      }
    ]
  },
  {
    title: "Mobile timetable rebuilt",
    date: "13 Aug 2026",
    items: [
      {
        category: "Bug Fix",
        content: (
          <>
            The mobile <em>Add courses</em> drawer wasn&apos;t reliably opening,
            and tapping a course to change its section could conflict with it.
            Rebuilt so it opens and closes the way every other drawer in the app
            does, with section picking working correctly inside it.
          </>
        )
      },
      {
        category: "Bug Fix",
        content:
          "Search and note fields on mobile no longer trigger iOS's automatic zoom when tapped."
      },
      {
        category: "Improvement",
        content: (
          <>
            <em>Pick sections</em> moved from a permanent button on the toolbar
            into the ••• menu, so it no longer competes for space with the rest
            of the toolbar on small screens.
          </>
        )
      },
      {
        category: "Improvement",
        content: (
          <>
            Timetable cells are more compact on mobile by default, regardless of
            your chosen density in{" "}
            <ChangelogLink href="/timetable">Settings</ChangelogLink> — which
            still applies from tablet width up.
          </>
        )
      },
      {
        category: "Bug Fix",
        content:
          "Custom block fields (type, day, venue, timing) no longer squeeze into cramped two-column rows on narrow screens."
      }
    ]
  },
  {
    title: "Standardised scale and notes",
    date: "10 Aug 2026",
    items: [
      {
        category: "Bug Fix",
        content: (
          <>
            <ChangelogLink href="/timetable">Timetable</ChangelogLink> blocks
            now reliably colour their whole 30-minute slot, even when the text
            is short — some blocks were only colouring the height of their own
            text, leaving a half-coloured gap next to fully coloured blocks of
            the same length.
          </>
        )
      },
      {
        category: "New Feature",
        content: (
          <>
            A new <em>Standardised scale</em> table setting locks every
            30-minute row to the same height, so lesson length and break length
            stay visually comparable across the whole grid instead of stretching
            to fit whichever block has the most text.
          </>
        )
      },
      {
        category: "New Feature",
        content: (
          <>
            Registered courses can now carry a personal note — click a course in
            the sidebar to add one, scoped to just that section (e.g. &quot;seat
            near the door&quot; for one tutorial group) or to every section of
            that course. A coloured dot marks which courses have a note, and
            hovering shows it — both in the sidebar and on the block itself.
          </>
        )
      }
    ]
  },
  {
    title: "Generate mode shows every distinct timetable",
    date: "30 Jul 2026",
    items: [
      {
        category: "Bug Fix",
        content: (
          <>
            <ChangelogLink href="/timetable">Generate mode</ChangelogLink> no
            longer wastes its results on look-alikes. It used to stop after 30
            combinations and then hide the duplicates, so if 25 of those 30 put
            your classes in the exact same slots you were left cycling through 5
            timetables — even when far more genuinely different ones existed.
            Uniqueness is now decided while generating, so you get up to 60
            distinct layouts.
          </>
        )
      },
      {
        category: "Improvement",
        content: (
          <>
            A <em>Unique layouts only</em> switch sits above the Generate
            button, on by default. Turn it off to cycle through every section
            number combination, including ones that share the same timeslots —
            useful when your first-choice section is full and you need a
            fallback that keeps the same schedule.
          </>
        )
      },
      {
        category: "New Feature",
        content: (
          <>
            Generation Settings has a <strong>Reset</strong> button. One click
            restores the defaults — day hours, breaks, blocked slots, relaxed
            class types and any section locks — instead of undoing each setting
            by hand.
          </>
        )
      },
      {
        category: "Improvement",
        content:
          "The colour legend and the hidden-information notice now sit directly under the timetable overview rather than in a separate row further down, and the exam disclaimer links to the exams page."
      }
    ]
  },
  {
    title: "GWMods runs on Astro now",
    date: "28 Jul 2026",
    items: [
      {
        category: "Performance",
        content: (
          <>
            GWMods is now rebuilt on{" "}
            <TextLink
              href="https://astro.build"
              target="_blank"
              rel="noreferrer">
              Astro
            </TextLink>{" "}
            and now hosted on{" "}
            <TextLink
              href="https://www.cloudflare.com/"
              target="_blank"
              rel="noreferrer">
              Cloudflare
            </TextLink>
            &apos;s global network — pages should feel snappier no matter where
            in the world you&apos;re loading from.
          </>
        )
      },
      {
        category: "Improvement",
        content:
          "No visible changes to how you use GWMods — same features, same layout, just a faster foundation underneath."
      }
    ]
  },
  {
    title: "Custom blocks in generation and sharing",
    date: "27 Jul 2026",
    items: [
      {
        category: "Bug Fix",
        content: (
          <>
            Generate mode no longer ignores custom blocks — it treats them as
            real obstacles and won&apos;t schedule a class on top of your gym,
            CCA or work slot. Your own blocks stay exempt from the day-hours,
            lunch-break and spacing settings, so an early or late block can
            never make generation impossible.
          </>
        )
      },
      {
        category: "New Feature",
        content: (
          <>
            Custom blocks can hold multiple <strong>options</strong> — different
            sets of days and times for the same commitment. Generation picks
            whichever option fits best, just like it picks course sections.
            Switch options by hand from the sidebar or by clicking the block in
            Pick sections mode.
          </>
        )
      },
      {
        category: "New Feature",
        content: (
          <>
            Share links can now carry your custom blocks — tick{" "}
            <em>Include custom blocks</em> in the new Share dialog. For long
            timetables, <em>Copy as text</em> gives a code the receiver pastes
            into <em>Import from text</em>, choosing which plan to import into.
          </>
        )
      },
      {
        category: "Bug Fix",
        content:
          "Viewing someone's shared timetable no longer draws your own custom blocks over it."
      }
    ]
  },
  {
    title: "Filter courses by day and time",
    date: "24 Jun 2026",
    items: [
      {
        category: "New Feature",
        content: (
          <>
            Filter the{" "}
            <ChangelogLink href="/mods">course browser</ChangelogLink> by day
            and time — select which days you&apos;re available and set a time
            window (e.g. no classes after 6pm). Only courses with at least one
            viable section that fits your constraints are shown.
          </>
        )
      }
    ]
  },
  {
    title: "Student links page and custom courses",
    date: "22 Jun 2026",
    items: [
      {
        category: "New Feature",
        content: (
          <>
            New <ChangelogLink href="/links">Links</ChangelogLink> page — quick
            access to the top GW student portals (GWeb, NTULearn, Degree Audit,
            CareerAxis, GEM, and more), split between official GW portals and
            GWMods tools.
          </>
        )
      },
      {
        category: "New Feature",
        content: (
          <>
            Add custom courses to your{" "}
            <ChangelogLink href="/timetable">timetable</ChangelogLink> — block
            out personal time slots like gym, lunch, or CCA with a name, colour,
            and venue. Custom blocks appear on the timetable grid and flag
            clashes with registered courses.
          </>
        )
      },
      {
        category: "New Feature",
        content:
          "Custom courses are per-plan — each of your 5 timetable plans has its own set of blocks, and duplicating a plan copies them over."
      },
      {
        category: "Content",
        content: (
          <>
            New guide:{" "}
            <ChangelogLink href="/articles/custom-courses-timetable-ntu">
              How to use custom courses on GWMods
            </ChangelogLink>{" "}
            — walkthrough with examples for planning personal time alongside
            registered courses.
          </>
        )
      }
    ]
  },
  {
    title:
      "Exam schedule, timetable generator improvements, and course page polish",
    date: "14 Jun 2026",
    note: "All features and improvements in this release are based on feedback from anonymous students. Thank you!",
    items: [
      {
        category: "New Feature",
        content: (
          <>
            New <ChangelogLink href="/exams">Exam Schedule</ChangelogLink> page
            — search AY 2026/2027 Sem 1 exams by course code or name, group by
            date or school, and click any row to go to the course page.
          </>
        )
      },
      {
        category: "Data",
        content: (
          <>
            AY 2026/2027 Sem 1 exam timetable data added — visible on{" "}
            <ChangelogLink href="/exams">the exam page</ChangelogLink> and on
            individual <ChangelogLink href="/mods">course pages</ChangelogLink>.
          </>
        )
      },
      {
        category: "Improvement",
        content: (
          <>
            Restructured{" "}
            <ChangelogLink href="/mods">course detail pages</ChangelogLink> —
            workload moved to the top, additional info collapsed into an
            expandable section, and exam disclaimer added below the timetable
            overview.
          </>
        )
      },
      {
        category: "Bug Fix",
        content:
          'Fixed Roman numerals in course titles being lowercased (e.g. "Iii" → "III") and missing spaces after sentence-ending periods in descriptions — applied retroactively across all semesters.'
      },
      {
        category: "Improvement",
        content:
          "Course descriptions with inline enumerated lists now render as proper bullet lists instead of one unbroken paragraph."
      },
      {
        category: "New Feature",
        content: (
          <>
            Generate timetables from a{" "}
            <ChangelogLink href="/timetable">
              comma-separated list of course codes
            </ChangelogLink>{" "}
            — paste them all at once instead of adding one by one.
          </>
        )
      },
      {
        category: "New Feature",
        content:
          "Lock a specific section for any course before generating — the generator will only consider that registration group."
      },
      {
        category: "New Feature",
        content:
          'Hide duplicate timetable results that share identical timeslots but differ only by section number. Toggle "Hide same-timeslot duplicates" in the results panel.'
      },
      {
        category: "New Feature",
        content: (
          <>
            <ChangelogLink href="/mods">Course pages</ChangelogLink> now include
            an interactive prerequisite graph so you can visualise dependency
            chains at a glance.
          </>
        )
      },
      {
        category: "Improvement",
        content:
          "When generation finds no results, the tool now analyses your constraints and suggests the specific setting to relax — instead of a generic error message."
      },
      {
        category: "Improvement",
        content: "Duplicate plan option added to the plan actions dropdown."
      },
      {
        category: "Bug Fix",
        content:
          "Fixed course search input resetting mid-type after the debounce fired."
      }
    ]
  },
  {
    title: "AY 2026 Semester 1 now available",
    date: "29 May 2026",
    items: [
      {
        category: "Data",
        content: (
          <>
            AY 2026 Semester 1 course data is now live — 1,126 courses and 4,842
            sections available in the{" "}
            <ChangelogLink href="/timetable">timetable</ChangelogLink> and{" "}
            <ChangelogLink href="/mods">course browser</ChangelogLink>.
          </>
        )
      },
      {
        category: "New Feature",
        content:
          "Current semester now shown prominently in the navbar and footer."
      },
      {
        category: "Improvement",
        content: (
          <>
            Moved <ChangelogLink href="/faq">Help to /faq</ChangelogLink> with a
            table of contents for quicker navigation.
          </>
        )
      }
    ]
  },
  {
    title: "Articles search, categories, and new guides",
    date: "22 May 2026",
    items: [
      {
        category: "New Feature",
        content: (
          <>
            Added a search bar and category filter to the{" "}
            <ChangelogLink href="/articles">Articles</ChangelogLink> page.
          </>
        )
      },
      {
        category: "New Feature",
        content: (
          <>
            Added{" "}
            <ChangelogLink href="/articles">
              article category pages
            </ChangelogLink>{" "}
            for browsing guides by topic.
          </>
        )
      },
      {
        category: "Improvement",
        content: (
          <>
            Articles now grouped by category in the default{" "}
            <ChangelogLink href="/articles">list view</ChangelogLink>.
          </>
        )
      },
      {
        category: "Content",
        content: (
          <>
            Published 4 new guides:{" "}
            <ChangelogLink href="/articles/complete-ntu-bde-list">
              complete GW BDE list
            </ChangelogLink>
            ,{" "}
            <ChangelogLink href="/articles/best-cc-modules-ntu">
              best CC courses
            </ChangelogLink>
            ,{" "}
            <ChangelogLink href="/articles/ntu-module-selection-guide">
              course selection guide
            </ChangelogLink>
            , and{" "}
            <ChangelogLink href="/articles/does-bde-count-towards-degree-ntu">
              whether BDEs count toward your degree
            </ChangelogLink>
            .
          </>
        )
      },
      {
        category: "Bug Fix",
        content: (
          <>
            Fixed a navigation error when browsing{" "}
            <ChangelogLink href="/articles">articles</ChangelogLink> by
            category.
          </>
        )
      }
    ]
  },
  {
    title: "Resources dropdown and mobile navigation",
    date: "21 May 2026",
    items: [
      {
        category: "Improvement",
        content:
          "Replaced the Help link in the navbar with a Resources dropdown grouping Changelog, FAQ, and Sitemap."
      },
      {
        category: "Improvement",
        content:
          "Redesigned mobile navigation with a right-side drawer for easier access."
      },
      {
        category: "Bug Fix",
        content:
          "Fixed timetable onboarding modal not dismissing after initial setup."
      }
    ]
  },
  {
    title: "Timetable modes and section picking",
    date: "21 May 2026",
    items: [
      {
        category: "Improvement",
        content: (
          <>
            Improved section picker focus on the{" "}
            <ChangelogLink href="/timetable">timetable</ChangelogLink>: other
            courses dim heavily when picking, alternate sections are clearly
            highlighted, and selecting resets immediately for the next pick.
          </>
        )
      },
      {
        category: "New Feature",
        content: (
          <>
            Consolidated screenshot, calendar export, and share into a single{" "}
            <ChangelogLink href="/timetable">timetable</ChangelogLink> actions
            dropdown (•••).
          </>
        )
      },
      {
        category: "New Feature",
        content: (
          <>
            Added a mode selector to the{" "}
            <ChangelogLink href="/timetable">timetable</ChangelogLink> —
            Timetable, Generate, and AI modes (generation and AI coming soon).
          </>
        )
      }
    ]
  },
  {
    title: "More BDE guides and navigation",
    date: "20 May 2026",
    items: [
      {
        category: "Content",
        content: (
          <>
            Published 6 new BDE guides covering engineering BDEs, BDE vs minor,
            easy BDEs, bidding, language BDEs, and an expanded overview — all in{" "}
            <ChangelogLink href="/articles">Articles</ChangelogLink>.
          </>
        )
      },
      {
        category: "New Feature",
        content: (
          <>
            Added a <ChangelogLink href="/sitemap">Sitemap</ChangelogLink> page
            listing all pages on the site.
          </>
        )
      },
      {
        category: "Improvement",
        content: "Updated footer with better interlinks across site sections."
      }
    ]
  },
  {
    title: "Better timetable planning",
    date: "29 Apr 2026",
    items: [
      {
        category: "New Feature",
        content: (
          <>
            Added click-to-switch section previews so you can compare class
            groups directly from the{" "}
            <ChangelogLink href="/timetable">timetable</ChangelogLink>.
          </>
        )
      },
      {
        category: "Bug Fix",
        content: (
          <>
            Improved filtering behavior when browsing and selecting sections in
            the <ChangelogLink href="/mods">course browser</ChangelogLink>.
          </>
        )
      },
      {
        category: "Improvement",
        content: (
          <>
            Polished mobile responsiveness and visual styling across{" "}
            <ChangelogLink href="/timetable">timetable views</ChangelogLink>.
          </>
        )
      }
    ]
  },
  {
    title: "Articles and planning guides",
    date: "29 Apr 2026",
    items: [
      {
        category: "New Feature",
        content: (
          <>
            Added an <ChangelogLink href="/articles">Articles</ChangelogLink>{" "}
            section for GW course planning guides.
          </>
        )
      },
      {
        category: "Content",
        content: (
          <>
            Published guides for{" "}
            <ChangelogLink href="/articles/ntu-cc-modules-what-they-actually-feel-like">
              common curriculum courses
            </ChangelogLink>
            ,{" "}
            <ChangelogLink href="/articles/what-is-a-bde-at-ntu">
              BDE planning
            </ChangelogLink>
            , and{" "}
            <ChangelogLink href="/articles/most-popular-bdes-at-ntu">
              popular BDE choices
            </ChangelogLink>
            .
          </>
        )
      },
      {
        category: "Improvement",
        content: (
          <>
            Added supporting article navigation and reader-friendly{" "}
            <ChangelogLink href="/articles">page layouts</ChangelogLink>.
          </>
        )
      }
    ]
  },
  {
    title: "Feedback and support",
    date: "22 Mar 2026",
    items: [
      {
        category: "Improvement",
        content: (
          <>
            Updated{" "}
            <ChangelogLink href="/feedback">feedback submissions</ChangelogLink>{" "}
            so reports can be sent by email.
          </>
        )
      },
      {
        category: "Content",
        content: (
          <>
            Expanded{" "}
            <ChangelogLink href="/faq">FAQ documentation</ChangelogLink> and
            help content.
          </>
        )
      }
    ]
  },
  {
    title: "Data, courses, and exams",
    date: "8 Mar 2026",
    items: [
      {
        category: "Improvement",
        content: (
          <>
            Moved <ChangelogLink href="/mods">course browsing</ChangelogLink>{" "}
            and course detail pages onto API-backed data routes.
          </>
        )
      },
      {
        category: "Data",
        content: (
          <>
            Added exam schedule data where available on{" "}
            <ChangelogLink href="/mods">course pages</ChangelogLink>.
          </>
        )
      },
      {
        category: "Improvement",
        content:
          "Simplified semester navigation and derive the latest semester from available data."
      },
      {
        category: "Data",
        content: "Cleaned up older data files and refreshed module/index data."
      }
    ]
  },
  {
    title: "Sharing and exports",
    date: "22 Mar 2026",
    items: [
      {
        category: "Bug Fix",
        content: (
          <>
            Fixed{" "}
            <ChangelogLink href="/timetable">timetable sharing</ChangelogLink>{" "}
            behavior and share button handling.
          </>
        )
      },
      {
        category: "Bug Fix",
        content: (
          <>
            Re-enabled calendar export support from the{" "}
            <ChangelogLink href="/timetable">timetable</ChangelogLink> after
            compatibility fixes.
          </>
        )
      },
      {
        category: "Performance",
        content:
          "Improved static data delivery to reduce serverless function usage."
      }
    ]
  },
  {
    title: "Multi-semester support",
    date: "21 Feb 2026",
    items: [
      {
        category: "New Feature",
        content: (
          <>
            Added multi-year and multi-semester support — browse courses and
            plan timetables across different academic years and semesters in the{" "}
            <ChangelogLink href="/mods">course browser</ChangelogLink>.
          </>
        )
      },
      {
        category: "Improvement",
        content:
          "Current academic year and semester now shown in the page header with no layout shift."
      }
    ]
  },
  {
    title: "AY 2024/2025 data",
    date: "9 Jun 2024",
    items: [
      {
        category: "Data",
        content: (
          <>
            AY 2024/2025 course data added — all courses and sections available
            in the <ChangelogLink href="/timetable">timetable</ChangelogLink>{" "}
            and <ChangelogLink href="/mods">course browser</ChangelogLink>.
          </>
        )
      }
    ]
  },
  {
    title: "Workload info and course filtering",
    date: "30 Mar 2024",
    items: [
      {
        category: "New Feature",
        content: (
          <>
            Added a workload breakdown table to each{" "}
            <ChangelogLink href="/mods">course page</ChangelogLink> showing
            lecture, tutorial, lab, and project hours.
          </>
        )
      },
      {
        category: "New Feature",
        content: (
          <>
            Added course level filtering (1000–4000+) to the{" "}
            <ChangelogLink href="/mods">course browser</ChangelogLink>.
          </>
        )
      }
    ]
  },
  {
    title: "Timetable sharing",
    date: "19 Dec 2023",
    items: [
      {
        category: "New Feature",
        content: (
          <>
            Share your{" "}
            <ChangelogLink href="/timetable">timetable</ChangelogLink> with
            friends via a link.
          </>
        )
      },
      {
        category: "Improvement",
        content:
          "Sections are now assigned without clashes automatically when picking courses."
      }
    ]
  }
]

export const CHANGELOG: ChangelogRelease[] = CHANGELOG_BASE.map((release) => ({
  ...release,
  id: hashRelease(release)
}))

export const CHANGELOG_IDS = CHANGELOG.map((release) => release.id)
export const LATEST_CHANGELOG_ID = CHANGELOG_IDS[0]
