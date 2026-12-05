import { MODULE_CODE_RE } from "@/lib/module-constants"
import type { DbExam, DbModule } from "@/lib/server/db/types"
import { cn } from "@/lib/utils"
import { cardVariants } from "@/components/ui/card"
import { TextLink } from "@/components/ui/text-link"
import { formatCredits, formatExamTime } from "@/lib/format"
import CourseAttributeTags from "@/components/mods/course-attribute-tags"

interface Props {
  module: DbModule
  exam?: DbExam | null
  /** Codes that have a module page; prerequisites outside it stay plain text. */
  knownCodes?: string[]
}

const FIELDS: Array<{ key: keyof DbModule; label: string }> = [
  { key: "gradeType", label: "Grade Type" },
  { key: "prerequisite", label: "Prerequisite" }
]

export function hasValue(value: unknown): boolean {
  if (value === null || value === undefined) return false
  if (Array.isArray(value)) return value.length > 0
  return true
}

export function renderModuleValue(
  key: keyof DbModule,
  value: unknown,
  knownCodes?: ReadonlySet<string>
) {
  if (key === "prerequisite" && Array.isArray(value)) {
    // Every group is needed; any one item in a group will do:
    // "CSCI1111 and (MATH1231 or MATH1221)".
    const groups = value as string[][]
    const item = (code: string) =>
      MODULE_CODE_RE.test(code) && (!knownCodes || knownCodes.has(code)) ? (
        <TextLink href={`/classes/${code}`}>{code}</TextLink>
      ) : (
        code
      )
    return groups.map((group, gi) => (
      <span key={group.join("|")}>
        {gi > 0 && " and "}
        {group.length > 1 && groups.length > 1 && "("}
        {group.map((code, ci) => (
          <span key={code}>
            {ci > 0 && " or "}
            {item(code)}
          </span>
        ))}
        {group.length > 1 && groups.length > 1 && ")"}
      </span>
    ))
  }
  if (Array.isArray(value)) return value.join(", ")
  if (key === "notOfferedAsBde" || key === "notOfferedAsUe") return "Yes"
  return String(value)
}

export const ROW_CLASS =
  "grid grid-cols-1 gap-0.5 sm:grid-cols-[9rem_1fr] sm:gap-4"

const ModsInfoTable = ({ module, exam, knownCodes }: Props) => (
  <div className="space-y-3">
    <dl className={cn(cardVariants(), "space-y-3 p-5 text-sm")}>
      <div className={ROW_CLASS}>
        <dt className="text-muted-foreground">Credits</dt>
        <dd>{formatCredits(module.au)}</dd>
      </div>

      <div className={ROW_CLASS}>
        <dt className="text-muted-foreground">Attributes</dt>
        <dd>
          {module.attributes?.length ? (
            <CourseAttributeTags attributes={module.attributes} />
          ) : (
            "None"
          )}
        </dd>
      </div>

      {FIELDS.map(({ key, label }) => {
        const value = module[key]
        const has = hasValue(value)
        return (
          <div key={key} className={ROW_CLASS}>
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="min-w-0 break-words">
              {has
                ? renderModuleValue(
                    key,
                    value,
                    knownCodes && new Set(knownCodes)
                  )
                : "None"}
            </dd>
          </div>
        )
      })}

      <div className={ROW_CLASS}>
        <dt className="text-muted-foreground">Exam</dt>
        <dd>
          {exam?.varies
            ? "Varies by section. Pick a section on the timetable to see its exam."
            : exam
              ? `${exam.date}, ${formatExamTime(exam.start_time)}–${formatExamTime(exam.end_time)}${exam.venue ? ` (${exam.venue})` : ""}`
              : "None"}
        </dd>
      </div>
    </dl>

    {exam && (
      <p className="text-muted-foreground px-1 text-xs text-pretty">
        From GW&apos;s{" "}
        <TextLink href="https://my.gwu.edu/mod/exam_schedules/">
          final exam schedule
        </TextLink>
        . Times can change, so check with your instructor.
      </p>
    )}
  </div>
)

export default ModsInfoTable
