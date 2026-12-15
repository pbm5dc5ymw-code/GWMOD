import { describe, expect, it } from "vitest"

import {
  AP_EXAMS,
  apCodes,
  creditCodes,
  examName,
  parseTranscript
} from "@/lib/transcript"

// Made up, in the layout of GW's unofficial transcript.
const TRANSCRIPT = `
Name: Sample Student   ID: G00000000
TRANSFER CREDIT ACCEPTED BY INSTITUTION
202403: Advanced Placement
Subject Course Title Grade Credit Hours Quality Points
MATH 1231 Single-Variable Calculus I TR 4.000 0.00
CHEM 1111 General Chemistry I TR 4.000 0.00
INSTITUTION CREDIT
Term: Fall 2024
CSCI 1111 UG Intro to Software Development A 3.000 12.00
HIST 1011 UG World History, 1500-present B+ 3.000 9.90
ECON 1011 UG Principles of Economics I W 0.000 0.00
PSC 1001 UG Introduction to Comparative Politics F 3.000 0.00
COURSES IN PROGRESS
Term: Spring 2025
CSCI 1112 UG Algorithms and Data Structures 3.000
Test scores
AP Calculus BC 5
AP Physics 2: Algebra-Based   Score 4
AP English Language and Composition 3
`

describe("parseTranscript", () => {
  const { codes, ap } = parseTranscript(TRANSCRIPT)

  it("reads classes taken, transferred or in progress", () => {
    expect(codes.sort()).toEqual([
      "CHEM1111",
      "CSCI1111",
      "CSCI1112",
      "HIST1011",
      "MATH1231"
    ])
  })

  it("leaves out withdrawn and failed classes", () => {
    expect(codes).not.toContain("ECON1011")
    expect(codes).not.toContain("PSC1001")
  })

  it("reads AP exams and scores, not the 2 in an exam's name", () => {
    expect(ap).toEqual([
      { exam: "Calculus BC", score: 5 },
      { exam: "Physics 2: Algebra-Based", score: 4 },
      { exam: "English Language and Composition", score: 3 }
    ])
  })
})

describe("AP credit", () => {
  it("follows the Bulletin's chart", () => {
    expect(apCodes("Calculus BC", 5)).toEqual(["MATH1231", "MATH1232"])
    expect(apCodes("Chinese Language and Culture", 4)).toEqual(["CHIN2003"])
    expect(apCodes("Chinese Language and Culture", 5)).toEqual([
      "CHIN2003",
      "CHIN2004"
    ])
    expect(apCodes("Biology", 3)).toEqual([])
    expect(apCodes("French Language and Culture", 4)).toEqual([])
  })

  it("names abbreviated exams", () => {
    expect(examName("Calc AB")).toBe("Calculus AB")
    expect(examName("US Gov & Pol")).toBe(
      "United States Government and Politics"
    )
    expect(examName("Physics C: E&M")).toBe(
      "Physics C: Electricity and Magnetism"
    )
    expect(examName("Comp Sci Principles")).toBe("Computer Science Principles")
    expect(examName("Computer Science A")).toBe("Computer Science A")
    expect(examName("Gym")).toBeNull()
  })

  it("lists every exam once and joins all credit", () => {
    expect(new Set(AP_EXAMS).size).toBe(AP_EXAMS.length)
    expect(
      creditCodes({
        codes: ["MATH1231"],
        ap: [{ exam: "Calculus BC", score: 4 }]
      }).sort()
    ).toEqual(["MATH1231", "MATH1232"])
  })
})
