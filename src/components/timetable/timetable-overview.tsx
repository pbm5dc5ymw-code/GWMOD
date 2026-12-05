"use client"

import { useEffect, useState } from "react"

import { reportError, track } from "@/lib/analytics"
import { latestSemester, latestYear } from "@/lib/semesters"
import { useAllModules } from "@/hooks/use-all-modules"
import { useTimetable } from "@/hooks/use-timetable"
import { ExternalLinkIcon, TextLink } from "@/components/ui/text-link"
import { formatExamTime } from "@/lib/format"

const TimetableOverview = () => {
  const { timetable } = useTimetable()
  const year = latestYear
  const semester = latestSemester
  const { modules } = useAllModules()
  const [examMap, setExamMap] = useState<Record<string, Exam>>({})

  useEffect(() => {
    const controller = new AbortController()

    fetch(`/data/api/exams/${year}_${semester}.json`, {
      signal: controller.signal
    })
      .then((res) => {
        // 404: exam timetable not published yet. Empty, not an error.
        if (res.status === 404) return {}
        if (!res.ok) throw new Error(`exams ${res.status}`)
        return res.json()
      })
      .then((data) => setExamMap(data ?? {}))
      .catch((e) => {
        if (controller.signal.aborted) return
        reportError("exams_fetch", e, { year, semester })
        setExamMap({})
      })

    return () => controller.abort()
  }, [year, semester])

  const moduleMetaMap = Object.fromEntries(
    modules
      .filter((m) => timetable[m.code])
      .map((m) => [m.code, { title: m.title, au: m.au }])
  )

  // Nothing to summarise yet: no empty table, no exam note.
  if (Object.keys(timetable).length === 0) return null

  return (
    <div className="">
      <div className="overflow-x-auto">
        <table className="data-table border-border! w-full rounded-lg! border-2! text-xs! [&_td]:px-2.5! [&_td]:py-1.5! [&_th]:px-2.5! [&_th]:py-1.5!">
          <thead>
            <tr>
              <th>Section</th>
              <th>Course</th>
              <th className="hidden lg:table-cell">Title</th>
              <th>Credits</th>
              <th>Exam</th>
            </tr>
          </thead>

          <tbody>
            {Object.entries(timetable).map(([moduleKey, indexKey]) => {
              const meta = moduleMetaMap[moduleKey]
              const moduleTitle = meta?.title ?? ""
              const au = meta?.au ?? "0"
              // GW schedules exams per section: use the picked lecture's CRN
              // (the first CRN in a "lecture-lab" key) when sections differ.
              const courseExam = examMap[moduleKey]
              const lectureCrn = String(indexKey).split("-")[0]
              const exam = courseExam?.varies
                ? courseExam.sections?.[lectureCrn]
                : courseExam
              const examDisplay = exam
                ? `${exam.date}, ${formatExamTime(exam.start_time)}–${formatExamTime(exam.end_time)}${exam.venue ? ` (${exam.venue})` : ""}`
                : courseExam?.varies
                  ? "Varies by section"
                  : "-"

              return (
                <tr key={moduleKey}>
                  <td>{indexKey}</td>

                  <td className="font-medium">{moduleKey}</td>

                  <td className="hidden lg:table-cell">
                    <TextLink
                      href={`/classes/${moduleKey}`}
                      onClick={() => track("timetable_overview_module_clicked")}
                      variant="subtle"
                      className="group inline-flex items-center gap-1">
                      {moduleTitle}
                      <ExternalLinkIcon className="size-3 transition-colors group-hover:text-current" />
                    </TextLink>
                  </td>

                  <td>{au}</td>
                  <td>{examDisplay}</td>
                </tr>
              )
            })}
          </tbody>

          <tfoot>
            <tr>
              <td className="font-medium" colSpan={2}>
                Total
              </td>
              <td className="hidden lg:table-cell"></td>
              <td className="font-medium">
                {Object.keys(timetable)
                  .reduce((acc, moduleKey) => {
                    const au =
                      parseFloat(moduleMetaMap[moduleKey]?.au ?? "0") || 0
                    return acc + au
                  }, 0)
                  .toFixed(1)}
              </td>
              <td></td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="text-muted-foreground mt-3 text-xs">
        Exam times come from GW&apos;s{" "}
        <TextLink href="https://my.gwu.edu/mod/exam_schedules/">
          final exam schedule
        </TextLink>{" "}
        and can change. Exams are scheduled per lecture section, so the time
        shown is for the section you picked. Check with your instructor before
        the exam period.
      </p>
    </div>
  )
}

export default TimetableOverview
