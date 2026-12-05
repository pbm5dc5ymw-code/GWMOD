import scheduleDescriptions from "@/data/api/attributes.json"

/**
 * GW course attributes as requirement names. The scraper keeps the attribute
 * codes GW's Schedule of Classes tags each section with (CAH, CCOM, ...) plus
 * "WID" for a course whose number ends in W; src/data/api/attributes.json has
 * the schedule's own description of every code.
 *
 * The names follow GW's Bulletin: the University General Education Requirement
 * (Tier One, every undergraduate), the Columbian College's G-PAC, and the
 * Elliott School's requirements. Other codes fall back to a tidied schedule
 * description.
 */

export type RequirementGroup =
  "GW general education" | "CCAS G-PAC" | "Elliott School" | "Other"

const NAMED: Record<string, [name: string, group: RequirementGroup]> = {
  CAH: ["Critical Thinking in the Humanities", "GW general education"],
  CASS: [
    "Critical Thinking, Quantitative or Scientific Reasoning in the Social Sciences",
    "GW general education"
  ],
  CCOM: ["Oral Communication", "GW general education"],
  CAMS: ["Quantitative Reasoning", "GW general education"],
  CSCI: ["Scientific Reasoning", "GW general education"],
  WID: ["Writing in the Disciplines (WID)", "GW general education"],
  CAA: ["Arts", "CCAS G-PAC"],
  CGCC: ["Global or Cross-Cultural Perspective", "CCAS G-PAC"],
  CLCE: ["Local or Civic Engagement", "CCAS G-PAC"],
  ESRM: ["Qualitative or Quantitative Research Methods", "Elliott School"],
  EQRM: ["Quantitative Research Methods", "Elliott School"],
  HSRD: ["Scientific Reasoning and Discovery (Honors)", "Other"],
  PHHC: ["Humanities (Public Health)", "Other"]
}

/**
 * The named GW-wide, G-PAC and Elliott School requirements, in order: the
 * search filter's options.
 */
export const REQUIREMENTS = Object.entries(NAMED)
  .filter(([, [, group]]) => group !== "Other")
  .map(([code, [name, group]]) => ({ code, name, group }))

/** The order groups and named requirements are listed in. */
const GROUP_ORDER: RequirementGroup[] = [
  "GW general education",
  "CCAS G-PAC",
  "Elliott School",
  "Other"
]
const NAMED_ORDER = new Map(Object.keys(NAMED).map((code, i) => [code, i]))

// Spelled out in fallback names: "ESIA: Comp Pol, Econ, Soc Syc" reads
// "Comparative Politics, Economics, Social Systems".
const WORDS: Record<string, string> = {
  Intl: "International",
  Comp: "Comparative",
  Pol: "Politics",
  Econ: "Economics",
  Soc: "Social",
  Syc: "Systems",
  Grp: "Group",
  Conc: "Concentration",
  RegFound: "Regional Foundations",
  MdEast: "Middle East",
  MidEast: "Middle East",
  Euro: "Europe",
  LatAm: "Latin America",
  Environmntl: "Environmental",
  Contemp: "Contemporary",
  Adv: "Advanced",
  Devl: "Development",
  Mgmt: "Management",
  Mgt: "Management",
  Analys: "Analysis",
  Eval: "Evaluation",
  Govs: "Governments",
  Elec: "Elective",
  Cult: "Cultural",
  Hist: "History",
  Cultur: "Culture",
  Psc: "Political Science",
  Geog: "Geography",
  Anth: "Anthropology"
}

const describe = (code: string) =>
  (scheduleDescriptions as Record<string, string>)[code] ?? code

function fallback(code: string): [string, RequirementGroup] {
  const desc = describe(code)
  const esia = /^ESIA\s*[:-]\s*/.exec(desc)
  const text = (esia ? desc.slice(esia[0].length) : desc)
    .replace(/[A-Za-z]+/g, (w) => WORDS[w] ?? w)
    .replace(/\s*&\s*/g, " and ")
    .replace(/\s+/g, " ")
    .trim()
  return [text, esia ? "Elliott School" : "Other"]
}

export interface CourseAttribute {
  code: string
  /** The requirement's name, e.g. "Scientific Reasoning". */
  name: string
  group: RequirementGroup
  /**
   * A GW-wide, G-PAC or Elliott School requirement: what most students look
   * for.
   */
  key: boolean
  /** GW's schedule description, e.g. "GenEd:ScientificReason w/Lab". */
  description: string
}

/** A course's attributes as requirements, grouped and ordered (GW-wide first). */
export function courseAttributes(codes: readonly string[] | undefined) {
  return [...new Set(codes ?? [])]
    .map((code): CourseAttribute => {
      const [name, group] = NAMED[code] ?? fallback(code)
      return {
        code,
        name,
        group,
        key: code in NAMED && group !== "Other",
        description: code === "WID" ? "W course" : describe(code)
      }
    })
    .sort(
      (a, b) =>
        GROUP_ORDER.indexOf(a.group) - GROUP_ORDER.indexOf(b.group) ||
        (NAMED_ORDER.get(a.code) ?? 99) - (NAMED_ORDER.get(b.code) ?? 99) ||
        a.name.localeCompare(b.name)
    )
}
