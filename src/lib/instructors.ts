/** A professor's Rate My Professors scores, as scraper/gw/gw_rmp.py writes them. */
export interface RmpRating {
  /** Rate My Professors profile id. */
  id: number
  name: string
  dept: string
  /** Average rating, out of 5. */
  r: number
  /** Average difficulty, out of 5. */
  d: number
  /** Number of ratings. */
  n: number
  /** Percent who would take the professor again; null when unknown. */
  w: number | null
}

export interface CourseInstructor {
  /** As GW's schedule writes it: "Warford, N". */
  name: string
  /** The sections they teach, e.g. ["LEC 10", "LAB 30"]. */
  sections: string[]
  rating: RmpRating | null
}

/** Rate My Professors' id for George Washington University. */
export const RMP_SCHOOL_ID = 353

export const rmpProfileUrl = (id: number) =>
  `https://www.ratemyprofessors.com/professor/${id}`

/** A search for a name at GW, for instructors without a match. */
export const rmpSearchUrl = (name: string) =>
  `https://www.ratemyprofessors.com/search/professors/${RMP_SCHOOL_ID}?q=${encodeURIComponent(
    name.split(",")[0].trim()
  )}`

/**
 * The instructors of one course's sections, in the order they first appear,
 * each with the sections they teach and their Rate My Professors scores when
 * the name matched. Co-taught sections list several names, split on ";".
 */
export function courseInstructors(
  indexes: Record<string, readonly Index[]>,
  ratings: Record<string, RmpRating>
): CourseInstructor[] {
  const byName = new Map<string, Set<string>>()
  for (const slots of Object.values(indexes))
    for (const slot of slots)
      for (const raw of (slot.remarks ?? "").split(";")) {
        const name = raw.trim()
        if (!/^[^,]+, ?[A-Za-z]$/.test(name)) continue
        if (!byName.has(name)) byName.set(name, new Set())
        byName.get(name)!.add(`${slot.type} ${slot.group}`)
      }
  return [...byName].map(([name, sections]) => ({
    name,
    sections: [...sections].sort(),
    rating: ratings[name] ?? null
  }))
}
