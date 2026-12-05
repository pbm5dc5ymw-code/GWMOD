import { ChevronRight } from "lucide-react"

import { formatCount } from "@/lib/format"

import type { SemesterStats } from "./landing-stats-data"

interface Props {
  semesterLabel: string
  stats: SemesterStats
}

const TILE =
  "group flex min-h-44 flex-col justify-between gap-6 rounded-2xl p-5 transition-colors duration-150 md:p-6"

// What this semester's data holds, each number linking to where to use it.
const LandingStats = ({ semesterLabel, stats }: Props) => {
  const tiles = [
    {
      value: stats.modules,
      label: "Courses",
      note: "Offered this semester",
      href: "/classes",
      tone: "bg-muted hover:bg-accent"
    },
    {
      value: stats.subjects,
      label: "Subjects",
      note: "From Accountancy to Women's Studies",
      href: "/classes",
      tone: "bg-primary text-primary-foreground hover:bg-primary/90"
    },
    {
      value: stats.examCourses,
      label: "Final exams",
      note: stats.examTerm
        ? `Courses with an exam in ${stats.examTerm}`
        : "Exam schedule not published yet",
      href: "/exams",
      tone: "bg-muted hover:bg-accent"
    },
    {
      value: stats.indexes,
      label: "Class sections",
      note: "Lectures, labs and discussions to pick from",
      href: "/timetable",
      tone: "bg-muted hover:bg-accent"
    }
  ]

  return (
    <section
      aria-label={`${semesterLabel} data`}
      className="mx-auto max-w-7xl px-4">
      <p className="mb-4 text-lg font-semibold">What is in {semesterLabel}</p>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {tiles.map((t) => (
          <a
            key={t.label}
            href={t.href}
            className={`${TILE} ${t.tone} landing-reveal`}>
            <p className="text-4xl leading-none font-bold tracking-tighter md:text-5xl">
              {formatCount(t.value)}
            </p>
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-lg font-semibold">{t.label}</p>
                <p className="text-sm">{t.note}</p>
              </div>
              <ChevronRight
                aria-hidden="true"
                className="size-6 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none"
              />
            </div>
          </a>
        ))}
      </div>
    </section>
  )
}

export default LandingStats
