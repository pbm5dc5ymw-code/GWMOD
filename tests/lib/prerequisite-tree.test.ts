import { describe, expect, it } from "vitest"

import { prerequisiteSubgraph } from "@/lib/prerequisite-tree"
import type { DbPrerequisiteNode } from "@/lib/server/db/types"

const node = (
  title: string,
  requires: string[],
  requiredBy: string[],
  groups?: string[][]
): DbPrerequisiteNode => ({
  title,
  requires,
  requiredBy,
  ...(groups ? { groups } : {})
})

const graph: Record<string, DbPrerequisiteNode> = {
  CSCI1111: node("Intro", [], ["CSCI1112"]),
  MATH1231: node("Calc", [], ["CSCI1112"]),
  MATH1221: node("Calc alt", [], ["CSCI1112"]),
  CSCI1112: node(
    "Algorithms",
    ["CSCI1111", "MATH1221", "MATH1231"],
    ["CSCI2113"],
    [["CSCI1111"], ["MATH1231", "MATH1221"]]
  ),
  CSCI2113: node("Software", ["CSCI1112"], ["CSCI3410"]),
  CSCI3410: node("Systems", ["CSCI2113", "OLD9999"], [])
}

describe("prerequisiteSubgraph", () => {
  it("keeps groups and walks both ways", () => {
    const sub = prerequisiteSubgraph("CSCI2113", graph)
    expect(sub.CSCI2113.g).toEqual([["CSCI1112"]])
    expect(sub.CSCI1112.g).toEqual([["CSCI1111"], ["MATH1231", "MATH1221"]])
    expect(sub.CSCI2113.u).toEqual(["CSCI3410"])
    expect(Object.keys(sub).sort()).toEqual([
      "CSCI1111",
      "CSCI1112",
      "CSCI2113",
      "CSCI3410",
      "MATH1221",
      "MATH1231"
    ])
  })

  it("drops codes with no node and stops at the depth", () => {
    expect(prerequisiteSubgraph("CSCI3410", graph).CSCI3410.g).toEqual([
      ["CSCI2113"]
    ])
    const shallow = prerequisiteSubgraph("CSCI2113", graph, { depth: 1 })
    expect(shallow.CSCI1111).toBeUndefined()
    expect(shallow.CSCI1112).toBeDefined()
  })
})
