/**
 * Credit you bring in: GW classes on a transcript (taken, transferred or in
 * progress) and Advanced Placement exams, as site class codes.
 *
 * The AP chart is the 2026–27 Bulletin's "Advanced Placement Equivalents"
 * (Undergraduate Admissions). Codes ending in 1099 are elective credit with no
 * matching class, so they fill no listed requirement.
 */

export interface ApRule {
  exam: string
  /** Scores that earn this credit. */
  scores: number[]
  codes: string[]
}

export interface ApScore {
  exam: string
  score: number
}

export interface Credits {
  /** Classes read from a transcript. */
  codes: string[]
  ap: ApScore[]
}

export const NO_CREDITS: Credits = { codes: [], ap: [] }

const rule = (exam: string, scores: number[], ...codes: string[]): ApRule => ({
  exam,
  scores,
  codes
})
const FOUR_FIVE = [4, 5]

export const AP_CHART: ApRule[] = [
  rule("Art History", FOUR_FIVE, "CAH1031", "CAH1032"),
  rule("Music Theory", FOUR_FIVE, "CMUS1101"),
  rule("Studio Art: 2-D Design", FOUR_FIVE, "CSA1099"),
  rule("Studio Art: 3-D Design", FOUR_FIVE, "CSA1099"),
  rule("Studio Art: Drawing", FOUR_FIVE, "CSA1301"),
  rule("English Language and Composition", FOUR_FIVE, "UW1099"),
  rule("English Literature and Composition", FOUR_FIVE, "ENGL1050"),
  rule("Comparative Government and Politics", FOUR_FIVE, "PSC1001"),
  rule("European History", FOUR_FIVE, "HIST1120"),
  rule("Human Geography", FOUR_FIVE, "GEOG1001"),
  rule("Microeconomics", FOUR_FIVE, "ECON1011"),
  rule("Macroeconomics", FOUR_FIVE, "ECON1012"),
  rule("Psychology", FOUR_FIVE, "PSYC1001"),
  rule("United States Government and Politics", FOUR_FIVE, "PSC1002"),
  rule("United States History", FOUR_FIVE, "HIST1310", "HIST1311"),
  rule("World History", FOUR_FIVE, "HIST1011"),
  rule("Calculus AB", FOUR_FIVE, "MATH1231"),
  rule("Calculus BC", FOUR_FIVE, "MATH1231", "MATH1232"),
  rule("Computer Science A", FOUR_FIVE, "CSCI1111"),
  rule("Computer Science Principles", FOUR_FIVE, "CSCI1021"),
  rule("Statistics", FOUR_FIVE, "STAT1051"),
  rule("Biology", FOUR_FIVE, "BISC1111", "BISC1112"),
  rule("Chemistry", FOUR_FIVE, "CHEM1111", "CHEM1112"),
  rule("Environmental Science", FOUR_FIVE, "GEOL1099"),
  rule("Physics 1: Algebra-Based", FOUR_FIVE, "PHYS1011"),
  rule("Physics 2: Algebra-Based", FOUR_FIVE, "PHYS1012"),
  rule("Physics C: Mechanics", FOUR_FIVE, "PHYS1021"),
  rule("Physics C: Electricity and Magnetism", FOUR_FIVE, "PHYS1022"),
  rule("Chinese Language and Culture", [4], "CHIN2003"),
  rule("Chinese Language and Culture", [5], "CHIN2003", "CHIN2004"),
  rule("French Language and Culture", [5], "FREN1004", "FREN2005"),
  rule("German Language and Culture", [4], "GER1099"),
  rule("German Language and Culture", [5], "GER2009", "GER2010"),
  rule("Italian Language and Culture", [5], "ITAL1004", "ITAL2005"),
  rule("Japanese Language and Culture", [4], "JAPN2003"),
  rule("Japanese Language and Culture", [5], "JAPN2003", "JAPN2004"),
  rule("Latin", [4], "LATN2001"),
  rule("Latin", [5], "LATN2002"),
  rule("Spanish Language and Culture", [5], "SPAN1014", "SPAN2005"),
  rule("Spanish Literature and Culture", FOUR_FIVE, "SPAN2006")
]

/** Every exam on the chart, once, in chart order. */
export const AP_EXAMS = [...new Set(AP_CHART.map((r) => r.exam))]

/** The GW classes an AP score earns: none below the chart's lowest score. */
export function apCodes(exam: string, score: number): string[] {
  return (
    AP_CHART.find((r) => r.exam === exam && r.scores.includes(score))?.codes ??
    []
  )
}

/** Whether a code is elective credit with no class of its own. */
export const isElective = (code: string) => /^[A-Z]+1099$/.test(code)

/** All the class codes your credits stand for. */
export function creditCodes(credits: Credits): string[] {
  return [
    ...new Set([
      ...credits.codes,
      ...credits.ap.flatMap((a) => apCodes(a.exam, a.score))
    ])
  ]
}

// How an exam is written on a transcript or score report, which shortens and
// abbreviates names ("AP Calc BC", "US Gov & Pol", "Physics C: E&M").
const EXAM_NAMES: [RegExp, string][] = [
  [/art hist/, "Art History"],
  [/music theory/, "Music Theory"],
  [/studio art.*2-?d|2-?d (art|design)/, "Studio Art: 2-D Design"],
  [/studio art.*3-?d|3-?d (art|design)/, "Studio Art: 3-D Design"],
  [/drawing/, "Studio Art: Drawing"],
  [/eng(lish)?\.? lang/, "English Language and Composition"],
  [/eng(lish)?\.? lit/, "English Literature and Composition"],
  [/comp(arative)?\.? gov/, "Comparative Government and Politics"],
  [/europ/, "European History"],
  [/human geo/, "Human Geography"],
  [/micro/, "Microeconomics"],
  [/macro/, "Macroeconomics"],
  [/psych/, "Psychology"],
  [
    /(united states|u\.? ?s\.?|american) gov/,
    "United States Government and Politics"
  ],
  [/(united states|u\.? ?s\.?|american) hist|apush/, "United States History"],
  [/world hist/, "World History"],
  [/calc(ulus)?\.? ?ab/, "Calculus AB"],
  [/calc(ulus)?\.? ?bc/, "Calculus BC"],
  [/comp(uter)?\.? sci(ence)?\.? (a\b|principles|p\b)/, ""],
  [/stat/, "Statistics"],
  [/bio/, "Biology"],
  [/chem/, "Chemistry"],
  [/environmental/, "Environmental Science"],
  [/physics c.*(elec|e ?& ?m|magnet)/, "Physics C: Electricity and Magnetism"],
  [/physics c.*mech/, "Physics C: Mechanics"],
  [/physics (1|i)\b/, "Physics 1: Algebra-Based"],
  [/physics (2|ii)\b/, "Physics 2: Algebra-Based"],
  [/chinese/, "Chinese Language and Culture"],
  [/french/, "French Language and Culture"],
  [/german/, "German Language and Culture"],
  [/italian/, "Italian Language and Culture"],
  [/japanese/, "Japanese Language and Culture"],
  [/latin/, "Latin"],
  [/spanish.*lit/, "Spanish Literature and Culture"],
  [/spanish/, "Spanish Language and Culture"]
]

/** The chart's name for an exam as a transcript writes it, if any. */
export function examName(text: string): string | null {
  const t = text.toLowerCase().replace(/\s+/g, " ")
  for (const [re, name] of EXAM_NAMES) {
    const m = t.match(re)
    if (!m) continue
    if (name) return name
    return /principles|p\b/.test(m[0])
      ? "Computer Science Principles"
      : "Computer Science A"
  }
  return null
}

// A class line on a transcript. GW's (Banner) reads "MATH 1231 UG
// Single-Variable Calculus I TR 4.000 0.00": subject, number, an optional
// level, the title, a grade (none while in progress), then credit hours.
const CLASS = /^\s*([A-Z]{2,4})\s+(\d{4}[A-Z]?)\b(.*)$/
const HOURS = /\s(\d{1,2}\.\d{1,3})\b/
// Grades that earn no credit: failed, withdrawn, no credit, incomplete,
// audited or not yet reported.
const NO_CREDIT = /\s(F|W|WF|WP|NC|NP|I|IF|AU|Z|NR)\s+\d{1,2}\.\d/
// An AP line: "AP Calculus BC 5", "Advanced Placement: Biology   Score 4".
const AP_LINE = /\b(AP|Advanced Placement)\b/
// A lone 1 to 5, not part of a longer number such as credit hours.
const SCORE = /(?<![\d.])[1-5](?![\d.])/g

/**
 * The classes and AP scores in a transcript's or score report's text. Only
 * codes and exam names come back: nothing about who the transcript is for.
 */
export function parseTranscript(text: string): Credits {
  const codes = new Set<string>()
  const ap = new Map<string, number>()
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/\s+/g, " ")
    const c = line.match(CLASS)
    if (c && HOURS.test(c[3]) && !NO_CREDIT.test(line)) {
      codes.add(`${c[1]}${c[2]}`)
      continue
    }
    if (!AP_LINE.test(line)) continue
    const after = line.slice(line.search(AP_LINE))
    const exam = examName(after.replace(AP_LINE, ""))
    if (!exam) continue
    // The score is the last lone 1 to 5 after the exam name, so a "2" in
    // "Physics 2" or "2-D Design" is not taken for it.
    const name = after.toLowerCase().match(/physics (1|2|i|ii)\b|[23]-?d\b/)
    const rest = name ? after.slice((name.index ?? 0) + name[0].length) : after
    const score = Number([...rest.matchAll(SCORE)].at(-1)?.[0] ?? 0)
    if (score) ap.set(exam, Math.max(score, ap.get(exam) ?? 0))
  }
  return {
    codes: [...codes],
    ap: [...ap].map(([exam, score]) => ({ exam, score }))
  }
}
