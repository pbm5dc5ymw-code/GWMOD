import { describe, expect, it } from "vitest"

import { courseAttributes } from "@/lib/course-attributes"

describe("courseAttributes", () => {
  it("names requirements and orders GW-wide ones first", () => {
    const list = courseAttributes([
      "EFCH",
      "CASS",
      "CCOM",
      "WID",
      "CLCE",
      "ESRM",
      "CES"
    ])
    expect(list.map((a) => [a.group, a.name])).toEqual([
      [
        "GW general education",
        "Critical Thinking, Quantitative or Scientific Reasoning in the Social Sciences"
      ],
      ["GW general education", "Oral Communication"],
      ["GW general education", "Writing in the Disciplines (WID)"],
      ["CCAS G-PAC", "Local or Civic Engagement"],
      ["Elliott School", "Qualitative or Quantitative Research Methods"],
      ["Elliott School", "International Politics"],
      ["Other", "Community Engaged Scholarship"]
    ])
    expect(list.filter((a) => a.key).map((a) => a.code)).toEqual([
      "CASS",
      "CCOM",
      "WID",
      "CLCE",
      "ESRM"
    ])
  })

  it("names the scientific reasoning and humanities requirements", () => {
    expect(courseAttributes(["CSCI", "CAH"]).map((a) => a.name)).toEqual([
      "Critical Thinking in the Humanities",
      "Scientific Reasoning"
    ])
  })

  it("handles none", () => {
    expect(courseAttributes(undefined)).toEqual([])
  })
})
