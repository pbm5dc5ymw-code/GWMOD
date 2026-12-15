import { describe, expect, it } from "vitest"

import { apCodes, apCredit, apScores, examName } from "@/lib/ap-credit"

describe("apScores", () => {
  it("reads AP exams and scores, not the 2 in an exam's name", () => {
    expect(
      apScores(`Test scores
AP Calculus BC 5
AP Physics 2: Algebra-Based   Score 4
Advanced Placement English Language and Composition 3
AP Gym 5`)
    ).toEqual([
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

  it("turns the scores in a text into GW classes", () => {
    expect(apCredit("AP Biology 5\nAP Biology 2").sort()).toEqual([
      "BISC1111",
      "BISC1112"
    ])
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
})
