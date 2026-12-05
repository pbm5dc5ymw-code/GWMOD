import { describe, expect, it } from "vitest"

import { courseInstructors, rmpSearchUrl } from "@/lib/instructors"

const slot = (type: IndexType, group: string, remarks: string): Index => ({
  key: "k",
  type,
  group,
  day: 1,
  time: "0900-1000",
  venue: "",
  remarks,
  duration: 2
})

describe("courseInstructors", () => {
  it("lists each instructor once with their sections and rating", () => {
    const rating = {
      id: 1,
      name: "Noel Warford",
      dept: "CS",
      r: 4.5,
      d: 3,
      n: 10,
      w: 90
    }
    const list = courseInstructors(
      {
        a: [slot("LEC", "10", "Warford, N"), slot("LAB", "30", "Warford, N")],
        b: [slot("LEC", "11", "Smith, J; Warford, N"), slot("LAB", "31", "")]
      },
      { "Warford, N": rating }
    )
    expect(list).toEqual([
      { name: "Warford, N", sections: ["LAB 30", "LEC 10", "LEC 11"], rating },
      { name: "Smith, J", sections: ["LEC 11"], rating: null }
    ])
  })
})

describe("rmpSearchUrl", () => {
  it("searches GW by last name", () => {
    expect(rmpSearchUrl("O'Brien, K")).toBe(
      "https://www.ratemyprofessors.com/search/professors/353?q=O'Brien"
    )
  })
})
