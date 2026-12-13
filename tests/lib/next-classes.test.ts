import { describe, expect, it } from "vitest"

import { chainOf, planAhead, type Graph } from "@/lib/next-classes"
import { missingConcentrations, type Block, type Program } from "@/lib/programs"

const node = (groups: string[][]) => ({
  title: "",
  requires: groups.flat(),
  requiredBy: [],
  groups
})

const graph: Graph = {
  B1: node([["A1"]]),
  C1: node([["B1"], ["X1", "A2"]]),
  D1: node([["C1"]]),
  L1: node([["L2"]]),
  L2: node([["L1"]])
}

describe("planAhead", () => {
  it("puts each class in the first term it can be taken", () => {
    const plan = planAhead(["D1", "A2"], [], graph)
    expect(plan.get("A1")?.step).toBe(0)
    expect(plan.get("B1")?.step).toBe(1)
    expect(plan.get("C1")?.step).toBe(2)
    expect(plan.get("D1")?.step).toBe(3)
    // A2 is wanted anyway, so it is picked over X1.
    expect(plan.get("C1")?.needs).toEqual(["B1", "A2"])
    expect(plan.get("C1")?.instead.A2).toEqual(["X1"])
    expect(plan.get("A1")?.counts).toBe(false)
    expect(plan.get("D1")?.counts).toBe(true)
  })

  it("counts taken classes and leaves out loops", () => {
    const plan = planAhead(["D1", "L1"], ["A1", "X1"], graph)
    expect(plan.get("B1")?.step).toBe(0)
    expect(plan.get("C1")?.needs).toEqual(["B1"])
    expect(plan.get("D1")?.step).toBe(2)
    expect(plan.has("L1")).toBe(false)
    expect(plan.has("A1")).toBe(false)
  })

  it("follows a class's path both ways", () => {
    const plan = planAhead(["D1"], [], graph)
    expect([...chainOf("B1", plan)].sort()).toEqual(["A1", "B1", "C1", "D1"])
  })
})

describe("missingConcentrations", () => {
  const programs = [
    {
      name: "International Affairs: Asia concentration",
      kind: "concentration"
    },
    {
      name: "International Affairs: Security Policy concentration",
      kind: "concentration"
    },
    { name: "History minor", kind: "minor" }
  ].map((p) => ({ ...p, school: "ESIA", sections: [] })) as Program[]
  const major: Block = {
    id: "audit:Major in International Affairs",
    name: "Major in International Affairs",
    source: "audit",
    kind: "major",
    requirements: []
  }

  it("offers concentrations for a major without one", () => {
    const [m] = missingConcentrations([major], programs)
    expect(m.field).toBe("International Affairs")
    expect(m.options).toHaveLength(2)
  })

  it("stops once one is chosen", () => {
    const chosen: Block = {
      id: "program:x",
      name: "International Affairs: Asia concentration",
      source: "program",
      kind: "concentration",
      requirements: []
    }
    expect(missingConcentrations([major, chosen], programs)).toEqual([])
  })
})
