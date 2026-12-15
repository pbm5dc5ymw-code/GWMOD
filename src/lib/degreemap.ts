/**
 * Reads a GW DegreeMAP audit (Ellucian Degree Works) and works out which
 * classes meet what is still needed.
 *
 * DegreeMAP lists each requirement with a "Still needed:" line in Degree Works'
 * own shorthand:
 *
 * Still needed: 1 Class in CSCI 2113 or 2312 Still needed: 3 Credits in @ @
 * with Attribute = CCOM Still needed: 2 Classes in IAFF 3@ or 4@ Except IAFF
 * 3190
 *
 * "@" is a wildcard: "@ @" is any class, "CSCI 3@" any 3000-level CSCI class,
 * "@W" any W (writing in the disciplines) class. A bare number takes the
 * subject before it ("CSCI 2113 or 2312"). The requirement's name is the text
 * before "Still needed:" on its line, or the line above.
 *
 * The audit carries the student's name and ID; only the requirements are kept,
 * and nothing here leaves the browser.
 */

import { apCredit } from "@/lib/ap-credit"

/** One course pattern: subject (null = any) and number pattern. */
export interface CoursePattern {
  subject: string | null
  /** "2113", "3@", "@", "@W", "2000:4999". */
  number: string
}

export interface Requirement {
  /** "Oral Communication", "Economics". */
  title: string
  /** The block it sits in: "Major in International Affairs", "". */
  block: string
  /** GW's wording, after "Still needed:". */
  needed: string
  count: number
  unit: "class" | "credit"
  courses: CoursePattern[]
  /** Attribute codes a class must carry (any one of them), e.g. ["CCOM"]. */
  attributes: string[]
  except: CoursePattern[]
  /**
   * Classes that meet it whatever their attributes: "1 Class in @ @ with
   * attribute = E3YL or CHIN 3106 or 4107".
   */
  also?: CoursePattern[]
  /**
   * Alternatives: of the requirements sharing an `alt`, only those of one
   * `option` are needed (a program's language sections: one language).
   */
  alt?: string
  option?: string
}

export interface Audit {
  requirements: Requirement[]
  /** Classes the audit shows as taken or in progress, as site codes. */
  taken: string[]
  /** "Bachelor of Arts", if found. */
  degree: string
}

const STILL = /still\s+needed\s*:?/i
const BLOCK =
  /^(Major|Minor|Concentration|Track|Bachelor|Master|Doctor|University General|General Education|G-PAC|Columbian|Elliott|School of|GW School|Milken|Graduate School|College of|Honors|Writing in the Disciplines|Free Electives|Electives)\b/i
const NUMBER = /^(\d{4}[A-Z]?|\d{1,3}@|@W?|\d{4}:\d{4}|\d[0-9X]{3})$/i
const SUBJECT = /^([A-Z]{2,5}|@)$/
// A block header ends with its status: "Major in International Affairs
// INCOMPLETE".
const HEADER = /^(.+?)\s+(INCOMPLETE|COMPLETE|IN-PROGRESS|IN PROGRESS)$/
// A taken class: "CSCI 1111 Intro to Software Development A 3 Fall 2024" or
// "... IP (3) Spring 2027", or "-- (3) Fall 2026" while in progress; the grade
// sits just before the credits. AP and
// transfer credit ("BISC 1111 Introductory Biology TR 4", "AP", "T") often has
// no term after the credits, and may be a generic "BISC 1XXX".
const TAKEN =
  /\b([A-Z]{2,5}) (\d{4}[A-Z]?|\d[0-9X]{3})\b.*?\s(A-?|B[+-]?|C[+-]?|D[+-]?|F|P|CR|IP|TR|AP|T[A-Z+-]{0,2}|--)\s+\(?\d+(\.\d+)?\)?(?=\s|$)/

// A short line in capitals, such as the end of a wrapped requirement name.
const CAPS = /^[A-Z][A-Z0-9 &,:'/.-]{0,40}$/
// The capitals that start a line before a class: a requirement's name.
const CAPS_START = /^([A-Z][A-Z ,&:'/.-]*?[A-Z])\s+[A-Z]{2,5} \d{4}/

const clean = (s: string) => s.replace(/\s+/g, " ").trim()

/** "1 Class in CSCI 2113 or 2312 Except ..." into a requirement's patterns. */
export function parseNeeded(text: string) {
  const t = clean(text)
  const head =
    /^(\d+(?:\.\d+)?)\s+(Class(?:es)?|Credits?|Hours?)\s+in\s+/i.exec(t)
  if (!head) return null
  const count = Number(head[1])
  const unit: Requirement["unit"] = /^class/i.test(head[2]) ? "class" : "credit"
  let rest = t.slice(head[0].length)

  const attributes: string[] = []
  let also = ""
  rest = rest.replace(
    /\s*\(?\bwith\s+(.+?)\)?(?=\s+Except\b|$)/i,
    (_, whole: string) => {
      // A course list after the attributes ("... = E3YL or ARAB 3105 with
      // title = Arabic and Social Media or 3301") is a separate way to meet it.
      const split = /\bor\s+(?=[A-Z]{2,5}\s+\d{4})/.exec(whole)
      const clause = split ? whole.slice(0, split.index) : whole
      if (split)
        also = whole
          .slice(split.index + split[0].length)
          .replace(
            /\bwith\s+title\s*=.+?(?=\s+or\s+(?:[A-Z]{2,5}\s+)?\d{4}[A-Z]?\b|$)/g,
            ""
          )
      for (const m of clause.matchAll(/attribute\s*=?\s*([A-Z0-9]{2,6})/gi))
        attributes.push(m[1].toUpperCase())
      // "with Attribute = CCOM or CASS": codes after the first.
      for (const m of clause.matchAll(/\bor\s+([A-Z0-9]{3,6})\b/g))
        if (!attributes.includes(m[1])) attributes.push(m[1])
      return ""
    }
  )
  const [incl, excl = ""] = rest.split(/\s+Except\s+/i)
  return {
    count,
    unit,
    courses: patterns(incl),
    attributes,
    except: patterns(excl),
    ...(also ? { also: patterns(also) } : {})
  }
}

/** "CSCI 2113 or 2312, MATH 3@" into patterns; bare numbers keep the subject. */
function patterns(text: string): CoursePattern[] {
  const out: CoursePattern[] = []
  let subject: string | null = null
  let seenSubject = false
  for (const raw of text.replace(/[(),;]/g, " ").split(/\s+/)) {
    const tok = raw.replace(/\*+$/, "").toUpperCase()
    if (!tok || tok === "OR" || tok === "AND") continue
    if (seenSubject && NUMBER.test(tok)) {
      out.push({ subject, number: tok })
    } else if (SUBJECT.test(tok)) {
      subject = tok === "@" ? null : tok
      seenSubject = true
    } else break // wording that is not a course list ends it
  }
  return out
}

/** The requirements and taken classes in an audit's text. */
export function parseAudit(text: string): Audit {
  const lines = text.split(/\r?\n/).map(clean).filter(Boolean)
  const requirements: Requirement[] = []
  const taken = new Set<string>()
  let block = ""
  let degree = ""
  let prev = ""
  let prev2 = ""
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const took = TAKEN.exec(line)
    if (took && !STILL.test(line)) taken.add(`${took[1]}${took[2]}`)
    if (!degree) {
      const d = /\b(?:Bachelor|Master|Doctor) of [A-Za-z ]+/.exec(line)
      if (d) degree = d[0].split(/\s{2,}| - /)[0].trim()
    }
    const still = STILL.exec(line)
    if (!still) {
      const header = HEADER.exec(line)
      if (header) block = header[1]
      else if (BLOCK.test(line) && line.length < 90 && !took) block = line
      prev2 = prev
      prev = line
      continue
    }
    let needed = line.slice(still.index + still[0].length)
    let title = clean(line.slice(0, still.index))
    // "Still needed:" on a line of its own, below the requirement's name and
    // the start of its wording: "3RD YEAR LANGUAGE CLASS 1 Class in @ @ ...".
    const lone = !title && !needed.trim()
    if (lone) {
      const start = /\b\d+ (Class|Classes|Credit|Credits) in\b/.exec(prev)
      if (start) {
        title = prev.slice(0, start.index).trim()
        needed = prev.slice(start.index)
      }
    }
    // The wording may wrap onto following lines until the next requirement;
    // after a lone "Still needed:", until the next block or requirement.
    for (
      let j = i + 1;
      j < lines.length &&
      j <= i + (lone ? 30 : 12) &&
      !STILL.test(lines[j]) &&
      !TAKEN.test(lines[j]) &&
      !HEADER.test(lines[j]) &&
      (lone ||
        /^(or|and|except|with)\b/i.test(lines[j]) ||
        /^([A-Z]{2,5} [\d@]|\d{4}\b|@|\()/.test(lines[j]));
      j++
    ) {
      needed += ` ${lines[j]}`
      i = j
    }
    if (!title) {
      title = prev
      // A name wrapped around a class row: "QUALITATIVE OR QUANTITATIVE
      // RESEARCH GEOG 2104 ..." then "METHODS" on the line above Still needed.
      const start = CAPS_START.exec(prev2)
      if (CAPS.test(prev) && start && TAKEN.test(prev2))
        title = `${start[1]} ${prev}`
    }
    // A name that wraps onto the next line: "UPPER-LEVEL ANTHROPOLOGY OR"
    // then "GEOGRAPHY".
    if (
      /\b(OR|AND|OF|IN|THE|&)$/.test(title) &&
      i + 1 < lines.length &&
      CAPS.test(lines[i + 1]) &&
      !HEADER.test(lines[i + 1])
    ) {
      title += ` ${lines[i + 1]}`
      i++
    }
    const parsed = parseNeeded(needed)
    if (parsed && (parsed.courses.length || parsed.attributes.length)) {
      requirements.push({
        title: title.replace(/[:\s]+$/, "") || "Requirement",
        block: block === title ? "" : block,
        needed: clean(needed),
        ...parsed
      })
    }
    prev2 = prev
    prev = line
  }
  // AP exams the audit names with a score ("AP Biology 5"), through the
  // Bulletin's AP chart, in case the classes they stand for are not listed.
  for (const code of apCredit(text)) taken.add(code)
  return { requirements, taken: [...taken], degree }
}

const split = (code: string) => {
  const m = /^([A-Z]+)(\d.*)$/.exec(code)
  return m ? { subject: m[1], number: m[2] } : { subject: code, number: "" }
}

function numberMatches(pattern: string, number: string) {
  if (pattern === "@") return true
  if (pattern === "@W") return number.endsWith("W")
  if (pattern.endsWith("@")) return number.startsWith(pattern.slice(0, -1))
  if (pattern.includes(":")) {
    const [lo, hi] = pattern.split(":").map(Number)
    const n = parseInt(number, 10)
    return n >= lo && n <= hi
  }
  if (/X/.test(pattern))
    return new RegExp(`^${pattern.replace(/X/g, "\\d")}[A-Z]?$`).test(number)
  // "2113" also matches "2113W"; GW's W sections are the same course.
  return number === pattern || number.replace(/[A-Z]$/, "") === pattern
}

const patternMatches = (p: CoursePattern, code: string) => {
  const { subject, number } = split(code)
  return (
    (p.subject === null || p.subject === subject) &&
    numberMatches(p.number, number)
  )
}

/** Whether a class (site code "CSCI2113", its attributes) meets a requirement. */
export function meets(
  req: Requirement,
  code: string,
  attributes: readonly string[] = []
) {
  if (req.except.some((p) => patternMatches(p, code))) return false
  if (req.also?.some((p) => patternMatches(p, code))) return true
  const courseOk =
    req.courses.length === 0 || req.courses.some((p) => patternMatches(p, code))
  const attrOk =
    req.attributes.length === 0 ||
    req.attributes.some((a) => attributes.includes(a))
  return courseOk && attrOk
}

/** "Any class", "any CSCI 3000-level class": a requirement's breadth. */
export const isOpenEnded = (req: Requirement) =>
  req.courses.length === 0 ||
  req.courses.some((p) => p.number.includes("@") || p.number.includes(":"))

const describePattern = (p: CoursePattern) => {
  const subject = p.subject ? `${p.subject} ` : ""
  if (p.number === "@")
    return p.subject ? `any ${p.subject} class` : "any class"
  if (p.number === "@W") return `any ${subject}W class`
  if (p.number.endsWith("@"))
    return `${subject}${p.number.slice(0, -1).padEnd(4, "0")}-level`
  if (p.number.includes(":")) return `${subject}${p.number.replace(":", "–")}`
  return `${subject}${p.number}`
}

/**
 * What a requirement still needs, in plain words: "1 class with Oral
 * Communication", "2 classes: IAFF 3000-level or IAFF 4000-level, not IAFF
 * 3190". `attributeNames` turns codes into requirement names.
 */
export function describeNeed(
  req: Requirement,
  attributeNames: (codes: string[]) => string[] = (c) => c
) {
  const n = req.count
  const amount =
    req.unit === "class"
      ? `${n} ${n === 1 ? "class" : "classes"}`
      : `${n} ${n === 1 ? "credit" : "credits"}`
  const courses = req.courses
    .map(describePattern)
    .filter((c) => c !== "any class")
  const parts: string[] = []
  if (courses.length) parts.push(courses.join(" or "))
  const attrs = req.attributes.length
    ? ` with ${attributeNames(req.attributes).join(" or ")}`
    : ""
  const except = req.except.length
    ? `, not ${req.except.map(describePattern).join(" or ")}`
    : ""
  return parts.length
    ? `${amount}: ${parts[0]}${attrs}${except}`
    : `${amount}${attrs}${except}`
}
