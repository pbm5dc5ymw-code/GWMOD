import { describe, expect, it } from "vitest"

import { courseAttributes } from "@/lib/course-attributes"

describe("courseAttributes", () => {
  it("labels and orders general education first", () => {
    const list = courseAttributes([
      "ESIA: Intl Politics",
      "GenEd:CritThinkingSocialSci",
      "GenEd:OralCommunication",
      "WID",
      "Community Engaged Scholarship"
    ])
    expect(list.map((a) => a.label)).toEqual([
      "WID",
      "Oral communication",
      "Critical thinking: social sciences",
      "Community Engaged Scholarship",
      "ESIA: Intl Politics"
    ])
    expect(list.filter((a) => a.genEd)).toHaveLength(3)
  })

  it("handles none", () => {
    expect(courseAttributes(undefined)).toEqual([])
  })
})
