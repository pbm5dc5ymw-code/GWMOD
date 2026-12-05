import {
  rmpProfileUrl,
  rmpSearchUrl,
  type CourseInstructor
} from "@/lib/instructors"
import { cn } from "@/lib/utils"
import { cardVariants } from "@/components/ui/card"
import { ExternalLinkIcon, TextLink } from "@/components/ui/text-link"
import { SectionHeading } from "@/components/header"

interface Props {
  instructors: CourseInstructor[]
  /** When the scores were fetched, YYYY-MM-DD. */
  fetched: string
}

/** Green from 4, amber from 3, red below: Rate My Professors' own bands. */
const tone = (r: number) =>
  r >= 4
    ? "bg-success-subtle text-success"
    : r >= 3
      ? "bg-warning-subtle text-warning"
      : "bg-destructive-subtle text-destructive"

const external = { target: "_blank", rel: "noopener noreferrer" } as const

/**
 * The course's instructors this semester, each with their Rate My Professors
 * scores where the name matched one professor at GW.
 */
const ModsInstructors = ({ instructors, fetched }: Props) => (
  <section className="space-y-4">
    <SectionHeading>Instructors</SectionHeading>
    <ul className={cn(cardVariants(), "divide-background divide-y-2")}>
      {instructors.map(({ name, sections, rating }) => (
        <li
          key={name}
          className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-3 text-sm">
          <div className="min-w-0">
            <p className="font-semibold">{rating?.name ?? name}</p>
            <p className="text-muted-foreground text-xs">
              {sections.join(", ")}
            </p>
          </div>
          {rating ? (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span
                className={cn(
                  "rounded-full px-2.5 py-0.5 font-semibold tabular-nums",
                  tone(rating.r)
                )}>
                {rating.r.toFixed(1)}
                <span className="font-normal"> / 5</span>
              </span>
              <span className="text-muted-foreground text-xs tabular-nums">
                Difficulty {rating.d.toFixed(1)} · {rating.n}{" "}
                {rating.n === 1 ? "rating" : "ratings"}
                {rating.w !== null && ` · ${rating.w}% would take again`}
              </span>
              <TextLink
                href={rmpProfileUrl(rating.id)}
                {...external}
                className="inline-flex items-center gap-1 text-xs">
                Rate My Professors
                <ExternalLinkIcon />
              </TextLink>
            </div>
          ) : (
            <div className="flex items-center gap-4">
              <span className="text-muted-foreground text-xs">
                No rating found
              </span>
              <TextLink
                href={rmpSearchUrl(name)}
                {...external}
                variant="muted"
                className="inline-flex items-center gap-1 text-xs">
                Search Rate My Professors
                <ExternalLinkIcon />
              </TextLink>
            </div>
          )}
        </li>
      ))}
    </ul>
    <p className="text-muted-foreground text-xs">
      Scores from Rate My Professors, updated {fetched}. GW lists instructors by
      last name and first initial, so a score is shown only when one rated GW
      professor matches; check the profile before relying on it.
    </p>
  </section>
)

export default ModsInstructors
