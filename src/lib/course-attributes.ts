/**
 * GW course attributes, as the Schedule of Classes lists them
 * (scraper/gw/gw_scraper.py), plus "WID" for Writing in the Discipline, which
 * GW marks with a W after the course number instead.
 */

/**
 * The general-education attributes and WID, with short labels, in display
 * order.
 */
const GEN_ED: [raw: string, label: string][] = [
  ["WID", "WID"],
  ["GenEd:OralCommunication", "Oral communication"],
  ["GenEd:QuantitativeReasoning", "Quantitative reasoning"],
  ["GenEd:ScientificReason w/Lab", "Scientific reasoning with lab"],
  ["GenEd:CritThinkingHumanities", "Critical thinking: humanities"],
  ["GenEd:CritThinkingSocialSci", "Critical thinking: social sciences"],
  ["CCAS GenEd:GlobalCrossCultural", "Global or cross-cultural"],
  ["CCAS GenEd: Arts", "Arts"],
  ["CCAS GenEd:Local/Civil Engage", "Local or civic engagement"]
]
const GEN_ED_LABEL = new Map(GEN_ED)
const GEN_ED_ORDER = new Map(GEN_ED.map(([raw], i) => [raw, i]))

export interface CourseAttribute {
  raw: string
  label: string
  /** General education or WID: what most students look for. */
  genEd: boolean
}

/**
 * Tidies a school-specific attribute: "ESIA: Intl Politics" -> "ESIA: Intl
 * Politics".
 */
const tidy = (raw: string) => raw.replace(/\s*:\s*/, ": ").replace(/\s+/g, " ")

/**
 * A course's attributes, general education first (in a fixed order), then the
 * rest A to Z.
 */
export function courseAttributes(raw: readonly string[] | undefined) {
  return [...new Set(raw ?? [])]
    .map((r): CourseAttribute => ({
      raw: r,
      label: GEN_ED_LABEL.get(r) ?? tidy(r),
      genEd: GEN_ED_LABEL.has(r)
    }))
    .sort((a, b) =>
      a.genEd !== b.genEd
        ? a.genEd
          ? -1
          : 1
        : a.genEd
          ? GEN_ED_ORDER.get(a.raw)! - GEN_ED_ORDER.get(b.raw)!
          : a.label.localeCompare(b.label)
    )
}
