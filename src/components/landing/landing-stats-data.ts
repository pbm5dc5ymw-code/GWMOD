import { termLabel } from "@/lib/semesters"
import {
  getAllModuleMetadata,
  getLatestExamSemester,
  getSemesterCounts,
  getSemesterExamsData
} from "@/lib/server/db/repo"

export type SemesterStats = {
  modules: number
  indexes: number
  /** Distinct subject codes this semester, e.g. CSCI, MATH. */
  subjects: number
  /** Courses with a scheduled final exam in the latest published schedule. */
  examCourses: number
  /** That schedule's term, e.g. "Fall 2026"; null when none is published. */
  examTerm: string | null
}

// Everything is derived from the data, so it stays right when a semester loads.
export const getSemesterStats = async (
  year: string,
  semester: string
): Promise<SemesterStats> => {
  const [{ modules, indexes }, metadata, examSemester] = await Promise.all([
    getSemesterCounts(year, semester),
    getAllModuleMetadata(year, semester),
    getLatestExamSemester()
  ])
  const subjects = new Set(
    Object.keys(metadata).map((code) => code.match(/^[A-Z]+/)?.[0] ?? code)
  ).size
  const exams = examSemester
    ? await getSemesterExamsData(examSemester.year, examSemester.semester)
    : {}

  return {
    modules,
    indexes,
    subjects,
    examCourses: Object.keys(exams).length,
    examTerm: examSemester
      ? termLabel(examSemester.year, examSemester.semester)
      : null
  }
}
