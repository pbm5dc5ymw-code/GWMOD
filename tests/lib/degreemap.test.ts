import { describe, expect, it } from "vitest"

import { describeNeed, meets, parseAudit, parseNeeded } from "@/lib/degreemap"
import { SAMPLE_AUDIT } from "@/lib/degreemap-sample"

describe("parseNeeded", () => {
  it("reads courses, wildcards, attributes and exceptions", () => {
    expect(parseNeeded("1 Class in CSCI 2113 or 2312")).toMatchObject({
      count: 1,
      unit: "class",
      courses: [
        { subject: "CSCI", number: "2113" },
        { subject: "CSCI", number: "2312" }
      ],
      attributes: []
    })
    expect(parseNeeded("3 Credits in @ @ with Attribute = CCOM")).toMatchObject(
      {
        count: 3,
        unit: "credit",
        courses: [{ subject: null, number: "@" }],
        attributes: ["CCOM"]
      }
    )
    expect(
      parseNeeded("2 Classes in IAFF 3@ or 4@ Except IAFF 3190")
    ).toMatchObject({
      courses: [
        { subject: "IAFF", number: "3@" },
        { subject: "IAFF", number: "4@" }
      ],
      except: [{ subject: "IAFF", number: "3190" }]
    })
    expect(
      parseNeeded("1 Class in @ @ with Attribute = CCOM or CASS")?.attributes
    ).toEqual(["CCOM", "CASS"])
    expect(parseNeeded("See Major block")).toBeNull()
  })
})

describe("parseAudit", () => {
  const audit = parseAudit(SAMPLE_AUDIT)

  it("finds every unmet requirement with its block", () => {
    expect(audit.requirements.map((r) => r.title)).toEqual([
      "Oral Communication",
      "Critical Thinking in the Social Sciences",
      "Scientific Reasoning",
      "Writing in the Disciplines",
      "Economics",
      "Research Methods",
      "Upper-level International Affairs",
      "History Survey",
      "History Upper Level"
    ])
    expect(audit.requirements[4].block).toBe("Major in International Affairs")
    expect(audit.requirements[7].block).toBe("Minor in History")
    expect(audit.requirements[6].except).toEqual([
      { subject: "IAFF", number: "3190" }
    ])
    expect(audit.degree).toBe("Bachelor of Arts")
  })

  it("keeps the classes already taken, not the student's details", () => {
    expect(audit.taken).toEqual(
      expect.arrayContaining(["UW1020", "IAFF1001", "HIST1011"])
    )
    expect(JSON.stringify(audit)).not.toContain("G00000000")
    expect(JSON.stringify(audit)).not.toContain("Sample Student")
  })

  it("matches classes to requirements", () => {
    const [oral, , , wid, econ, methods, upper] = audit.requirements
    expect(meets(oral, "COMM1040", ["CCOM"])).toBe(true)
    expect(meets(oral, "COMM1040", [])).toBe(false)
    expect(meets(wid, "HIST3001W")).toBe(true)
    expect(meets(wid, "HIST3001")).toBe(false)
    expect(meets(econ, "ECON1011")).toBe(true)
    expect(meets(econ, "ECON1011W")).toBe(true)
    expect(meets(econ, "ECON2101")).toBe(false)
    expect(meets(methods, "IAFF2190W", ["ESRM"])).toBe(true)
    expect(meets(methods, "PSC2101", ["ESRM"])).toBe(false)
    expect(meets(upper, "IAFF3101")).toBe(true)
    expect(meets(upper, "IAFF3190")).toBe(false)
    expect(meets(upper, "IAFF2190")).toBe(false)
  })
})

describe("parseAudit AP and transfer credit", () => {
  // Made up, in the shapes DegreeMAP shows credit by exam and transfer.
  const { taken } = parseAudit(`Scientific Reasoning
BISC 1111 Introductory Biology: Cells and Molecules TR 4
BISC 1112 Introductory Biology: Organisms T (4)
MATH 1231 Single-Variable Calculus I AP 4
HIST 1XXX History Elective TR 3 Fall 2022
Test scores: AP Chemistry 5`)

  it("counts AP and transfer classes with no term after the credits", () => {
    expect(taken).toEqual(
      expect.arrayContaining(["BISC1111", "BISC1112", "MATH1231", "HIST1XXX"])
    )
  })

  it("counts the classes an AP score stands for", () => {
    expect(taken).toEqual(expect.arrayContaining(["CHEM1111", "CHEM1112"]))
  })
})

describe("parseAudit blocks, in-progress classes and long lists", () => {
  // Made up, in the shapes of a saved DegreeMAP PDF.
  const audit = parseAudit(`Major in International Affairs   INCOMPLETE
Course   Title   Grade   Credits Term
HISTORICAL ANALYSIS: U.S. FOREIGN POLICY HIST 2340W   U.S. Diplomatic History   --   (3) Fall 2026
QUALITATIVE OR QUANTITATIVE RESEARCH GEOG 2104   Intro to Cartography & GIS   A   3   Fall 2025
METHODS
Still needed:   3 Credits in @ @ with attribute = ESRM or @ with attribute = EQRM
UPPER-LEVEL ANTHROPOLOGY OR   Still needed:   3 Credits in @ @ with attribute = ESAG
GEOGRAPHY
ESIA Language Proficiency Requirement   INCOMPLETE
3RD YEAR LANGUAGE CLASS   1 Class in @ @ with attribute = E3YL or ARAB 3105 with title = Arabic and
Still needed:
Social Media or 3105 with title = Modern Arabic Literature or 3301 or CHIN 3106 or
4107 or FREN 2006
Minor in Geographic Information Systems   INCOMPLETE
Remote Sensing   Still needed:   1 Class in GEOG 3107`)
  const req = (title: string) =>
    audit.requirements.find((r) => r.title === title)!

  it("counts classes in progress", () => {
    expect(audit.taken).toContain("HIST2340W")
  })

  it("joins requirement names that wrap onto two lines", () => {
    expect(req("UPPER-LEVEL ANTHROPOLOGY OR GEOGRAPHY").attributes).toEqual([
      "ESAG"
    ])
    expect(
      req("QUALITATIVE OR QUANTITATIVE RESEARCH METHODS").attributes
    ).toEqual(["ESRM", "EQRM"])
  })

  it("names blocks without their status", () => {
    expect(req("QUALITATIVE OR QUANTITATIVE RESEARCH METHODS").block).toBe(
      "Major in International Affairs"
    )
    expect(req("Remote Sensing").block).toBe(
      "Minor in Geographic Information Systems"
    )
  })

  it("reads a requirement whose Still needed sits below it", () => {
    const lang = req("3RD YEAR LANGUAGE CLASS")
    expect(lang.block).toBe("ESIA Language Proficiency Requirement")
    expect(lang.attributes).toEqual(["E3YL"])
    expect(meets(lang, "CHIN3106")).toBe(true)
    expect(meets(lang, "ARAB3105")).toBe(true)
    expect(meets(lang, "FREN2006")).toBe(true)
    expect(meets(lang, "CHIN1001")).toBe(false)
    expect(meets(lang, "SPAN3001", ["E3YL"])).toBe(true)
  })
})

describe("describeNeed", () => {
  it("says what is needed in plain words", () => {
    const [oral, , , wid, econ, , upper, , hist] =
      parseAudit(SAMPLE_AUDIT).requirements
    expect(describeNeed(oral, () => ["Oral Communication"])).toBe(
      "1 class with Oral Communication"
    )
    expect(describeNeed(wid)).toBe("2 classes: any W class")
    expect(describeNeed(econ)).toBe("1 class: ECON 1011 or ECON 1012")
    expect(describeNeed(upper)).toBe(
      "2 classes: IAFF 3000-level or IAFF 4000-level, not IAFF 3190"
    )
    expect(describeNeed(hist)).toBe("3 credits: HIST 3000-level")
  })
})
