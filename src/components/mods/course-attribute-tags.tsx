import {
  courseAttributes,
  type CourseAttribute,
  type RequirementGroup
} from "@/lib/course-attributes"
import { cn } from "@/lib/utils"

interface Props {
  /** Attribute codes, as the class data stores them. */
  attributes?: readonly string[]
  /**
   * Only GW-wide, G-PAC and Elliott School requirements, with "+N more" for the
   * rest. Otherwise everything, grouped under who requires it.
   */
  compact?: boolean
  /** Tag background for the other attributes, on surfaces already muted. */
  tone?: "background" | "muted"
  className?: string
}

const Tag = ({
  a,
  tone
}: {
  a: CourseAttribute
  tone: "background" | "muted"
}) => (
  <li
    title={`${a.group}: ${a.name} (${a.code}, ${a.description})`}
    className={cn(
      "rounded-full px-2 py-0.5",
      a.key
        ? "bg-primary-subtle text-primary font-medium"
        : cn(
            "text-muted-foreground",
            tone === "background" ? "bg-background" : "bg-muted"
          )
    )}>
    {a.name}
  </li>
)

/**
 * A class's attributes as the requirements they meet: Scientific Reasoning,
 * Critical Thinking in the Humanities, Oral Communication, WID and so on.
 */
const CourseAttributeTags = ({
  attributes,
  compact = false,
  tone = "background",
  className
}: Props) => {
  const all = courseAttributes(attributes)
  if (!all.length) return null

  if (compact) {
    const shown = all.filter((a) => a.key)
    const rest = all.filter((a) => !a.key)
    return (
      <ul
        className={cn("flex flex-wrap gap-1 text-xs", className)}
        aria-label="Requirements this class meets">
        {shown.map((a) => (
          <Tag key={a.code} a={a} tone={tone} />
        ))}
        {rest.length > 0 && (
          <li
            className="text-muted-foreground px-1 py-0.5"
            title={rest.map((a) => a.name).join(", ")}>
            +{rest.length} more
          </li>
        )}
      </ul>
    )
  }

  const groups = all.reduce<Map<RequirementGroup, CourseAttribute[]>>(
    (m, a) => m.set(a.group, [...(m.get(a.group) ?? []), a]),
    new Map()
  )
  return (
    <div className={cn("space-y-2", className)}>
      {[...groups].map(([group, list]) => (
        <div key={group}>
          <p className="text-muted-foreground mb-1 text-xs">{group}</p>
          <ul className="flex flex-wrap gap-1 text-xs">
            {list.map((a) => (
              <Tag key={a.code} a={a} tone={tone} />
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}

export default CourseAttributeTags
