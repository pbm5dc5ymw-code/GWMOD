import { describe, expect, it } from "vitest"

import type { AllModule } from "@/types/mods"
import type { Requirement } from "@/lib/degreemap"
import {
  extraFor,
  groupPicks,
  leastClasses,
  requirementOverlaps,
  slotOptions
} from "@/lib/least-classes"
import type { Graph } from "@/lib/next-classes"
import type { Block, Program } from "@/lib/programs"

const mod = (code: string, attributes: string[] = []) =>
  ({
    code,
    title: code,
    attributes,
    isCurrentSemester: true
  }) as unknown as AllModule
const req = (
  title: string,
  codes: string[],
  count = 1,
  extra: Partial<Requirement> = {}
): Requirement => ({
  title,
  block: "",
  needed: "",
  count,
  unit: "class",
  courses: codes.map((c) => ({ subject: c.slice(0, 4), number: c.slice(4) })),
  attributes: [],
  except: [],
  ...extra
})
const block = (
  name: string,
  requirements: Requirement[],
  school = "CCAS"
): Block => ({
  id: name,
  name,
  source: "program",
  kind: "minor",
  school,
  requirements
})

const modules = [
  "HIST1011",
  "HIST2001",
  "ECON1011",
  "ECON1012",
  "ECON2101",
  "FREN1001",
  "SPAN1001",
  "SPAN1002"
].map((c) => mod(c))
const graph: Graph = {
  ECON1012: {
    title: "",
    requires: ["ECON1011"],
    requiredBy: [],
    groups: [["ECON1011"]]
  },
  ECON2101: {
    title: "",
    requires: ["ECON1012"],
    requiredBy: [],
    groups: [["ECON1012"]]
  }
}

describe("leastClasses", () => {
  it("prefers a class that counts for two programs", () => {
    const a = block("History minor", [req("Survey", ["HIST1011", "HIST2001"])])
    const b = block("Global minor", [req("Any", ["HIST1011", "ECON1011"])])
    const { picks } = leastClasses([a, b], modules, [], graph)
    expect(picks.map((p) => p.code)).toEqual(["HIST1011"])
    expect(picks[0].shared).toBe("ask")
  })

  it("adds prerequisites, in term order", () => {
    const a = block("Economics minor", [req("Theory", ["ECON2101"])])
    const { picks } = leastClasses([a], modules, [], graph)
    expect(picks.map((p) => [p.code, p.step])).toEqual([
      ["ECON1011", 0],
      ["ECON1012", 1],
      ["ECON2101", 2]
    ])
    expect(picks[0].before).toEqual(["ECON1012"])
  })

  it("takes the cheapest of alternative languages and skips taken classes", () => {
    const a = block("Language minor", [
      req("French", ["FREN1001", "FREN1002"], 2, {
        alt: "language",
        option: "FREN"
      }),
      req("Spanish", ["SPAN1001", "SPAN1002"], 2, {
        alt: "language",
        option: "SPAN"
      })
    ])
    const { picks, unmet } = leastClasses([a], modules, ["SPAN1001"], graph)
    expect(picks.map((p) => p.code)).toEqual(["SPAN1002"])
    expect(unmet).toEqual([])
  })
})

describe("groupPicks", () => {
  it("keeps a prerequisite chain together, in order, after shared classes", () => {
    const a = block("Economics minor", [req("Theory", ["ECON2101"])])
    const b = block("History minor", [req("Survey", ["HIST1011"])])
    const c = block("Global minor", [req("Any", ["HIST1011"])])
    const plan = leastClasses([a, b, c], modules, [], graph)
    expect(groupPicks(plan.picks).map((g) => g.map((p) => p.code))).toEqual([
      ["HIST1011"],
      ["ECON1011", "ECON1012", "ECON2101"]
    ])
  })
})

describe("familiar subjects", () => {
  it("fills a wide requirement from subjects you already study", () => {
    const wide = block("Language", [
      req("Third year", [], 1, { courses: [], attributes: ["E3YL"] })
    ])
    const mods = [
      mod("ARAB3105", ["E3YL"]),
      mod("CHIN3106", ["E3YL"]),
      mod("FREN3100", ["E3YL"])
    ]
    const plan = leastClasses([wide], mods, ["CHIN1001", "CHIN1002"], {})
    expect(plan.picks.map((p) => p.code)).toEqual(["CHIN3106"])
    expect(
      slotOptions([wide], plan, mods, ["CHIN1001"], {}).get("CHIN3106")
    ).toEqual(["ARAB3105", "FREN3100"])
  })
})

describe("slotOptions", () => {
  it("lists the other classes that fill the same slot", () => {
    const a = block("History minor", [
      req("Survey", ["HIST1011", "HIST2001", "ECON1011"])
    ])
    const plan = leastClasses([a], modules, [], graph)
    const [pick] = plan.picks
    const alts = slotOptions([a], plan, modules, [], graph).get(pick.code)
    expect(alts).toEqual(
      ["ECON1011", "HIST1011", "HIST2001"].filter((c) => c !== pick.code)
    )
  })

  it("leaves out taken classes and ones whose prerequisites are not met", () => {
    const a = block("Economics minor", [
      req("Any", ["ECON1011", "ECON2101", "HIST2001"])
    ])
    const plan = leastClasses([a], modules, ["HIST1011"], graph)
    const alts = slotOptions([a], plan, modules, ["HIST1011"], graph)
    const all = [...alts.values()].flat()
    expect(all).not.toContain("ECON2101")
    expect(all).not.toContain("HIST1011")
  })

  it("leaves out a class that needs the one it would replace", () => {
    const a = block("Economics minor", [req("Any", ["ECON1011", "ECON1012"])])
    const plan = leastClasses([a], modules, [], graph)
    expect(plan.picks.map((p) => p.code)).toEqual(["ECON1011"])
    expect(slotOptions([a], plan, modules, [], graph).get("ECON1011")).toEqual(
      []
    )
  })
})

describe("extraFor", () => {
  it("uses a minor's stated credits less classes in its subject", () => {
    const p: Program = {
      name: "History minor",
      kind: "minor",
      school: "CCAS",
      credits: 18,
      sections: [
        {
          title: "Survey",
          courses: [
            ["HIST", "1011"],
            ["HIST", "2001"]
          ],
          count: 1
        }
      ]
    }
    const r = extraFor(p, modules, ["HIST1011", "HIST3001"], graph)
    expect(r.total).toBe(6)
    expect(r.applied).toBe(2)
    expect(r.extra).toBe(4)
  })
})

describe("requirementOverlaps", () => {
  const a = block("History minor", [
    req("Survey", ["HIST1011", "HIST2001"]),
    req("Theory", ["ECON2101"])
  ])
  const b = block("Global minor", [
    req("Any", ["HIST1011", "HIST2001", "ECON1011"])
  ])

  it("pairs open requirements in different programs that share classes", () => {
    const plan = leastClasses([a, b], modules, [], graph)
    const found = requirementOverlaps([a, b], plan, modules, [])
    expect(found).toHaveLength(1)
    const [o] = found
    expect([o.a.req.title, o.b.req.title]).toEqual(["Survey", "Any"])
    expect(o.classes).toEqual(["HIST1011", "HIST2001"])
    expect(o.inPlan).toBe(plan.picks.find((p) => p.fills.length > 1)?.code)
  })

  it("skips requirements that are done and classes already taken", () => {
    const plan = leastClasses([a, b], modules, ["HIST2001"], graph)
    const found = requirementOverlaps([a, b], plan, modules, ["HIST2001"])
    expect(found).toEqual([])
  })
})
