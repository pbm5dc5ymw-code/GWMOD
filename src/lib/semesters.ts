import SEMESTERS_JSON from "@/data/api/semesters.json"

export const [latestYear, latestSemester] = (
  SEMESTERS_JSON[0]?.code ?? "2025;2"
).split(";")

/**
 * GW term name for a stored semester code. Codes keep the academic-year model
 * the site was built on (the year the fall starts in), so: ("2026", "1") ->
 * "Fall 2026" ("2026", "2") -> "Spring 2027" ("2026", "S") -> "Summer 2027"
 */
export const termLabel = (year: string | number, semester: string) => {
  const y = Number(year)
  if (semester === "1") return `Fall ${y}`
  if (semester === "2") return `Spring ${y + 1}`
  if (semester === "S" || semester === "T") return `Summer ${y + 1}`
  return `${y} term ${semester}`
}

/** "2026-27": the academic year a code belongs to. */
export const academicYearLabel = (year: string | number) =>
  `${year}-${String(Number(year) + 1).slice(2)}`

export const LATEST_SEMESTER_LABEL = termLabel(latestYear, latestSemester)
export const LATEST_SEMESTER_LABEL_SHORT = LATEST_SEMESTER_LABEL
export const LATEST_SEMESTER_LABEL_COMPACT = LATEST_SEMESTER_LABEL
