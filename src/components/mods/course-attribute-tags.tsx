import { courseAttributes } from "@/lib/course-attributes"
import { cn } from "@/lib/utils"

interface Props {
  attributes?: readonly string[]
  /** Only general education and WID, with a "+N" for the rest. */
  compact?: boolean
  /** Tag background, for surfaces that are already muted. */
  tone?: "background" | "muted"
  className?: string
}

/**
 * A class's attributes as tags: WID, oral communication, quantitative reasoning
 * and the other general-education ones first, in primary, then school-specific
 * ones.
 */
const CourseAttributeTags = ({
  attributes,
  compact = false,
  tone = "background",
  className
}: Props) => {
  const all = courseAttributes(attributes)
  if (!all.length) return null
  const shown = compact ? all.filter((a) => a.genEd) : all
  const hidden = all.length - shown.length
  return (
    <ul
      className={cn("flex flex-wrap gap-1 text-xs", className)}
      aria-label="Class attributes">
      {shown.map((a) => (
        <li
          key={a.raw}
          title={a.raw}
          className={cn(
            "rounded-full px-2 py-0.5",
            a.genEd
              ? "bg-primary-subtle text-primary font-medium"
              : cn(
                  "text-muted-foreground",
                  tone === "background" ? "bg-background" : "bg-muted"
                )
          )}>
          {a.label}
        </li>
      ))}
      {compact && hidden > 0 && (
        <li
          className="text-muted-foreground px-1 py-0.5"
          title={all
            .filter((a) => !a.genEd)
            .map((a) => a.label)
            .join(", ")}>
          +{hidden} more
        </li>
      )}
    </ul>
  )
}

export default CourseAttributeTags
