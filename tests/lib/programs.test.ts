import { describe, expect, it } from "vitest"

import type { AllModule } from "@/types/mods"
import programsJson from "@/data/api/programs.json"
import { parseAudit } from "@/lib/degreemap"
import { SAMPLE_AUDIT } from "@/lib/degreemap-sample"
import {
  auditBlocks,
  blockClasses,
  likelySchool,
  overlaps,
  programBlock,
  sectionSize,
  type Program
} from "@/lib/programs"

const programs = programsJson as Program[]
const mod = (code: string, faculty = "", attributes: string[] = []) =>
  ({ code, title: code, faculty, attributes }) as AllModule

describe("programs.json", () => {
  it("has majors, minors and concentrations from every large school", () => {
    const kinds = new Set(programs.map((p) => p.kind))
    expect([...kinds].sort()).toEqual(["concentration", "major", "minor"])
    const schools = new Set(programs.map((p) => p.school))
    for (const s of ["CCAS", "ESIA", "GWSB", "SEAS", "GWSPH"])
      expect(schools).toContain(s)
  })

  it("reads the Economics minor's core courses", () => {
    const econ = programs.find((p) => p.name === "Economics minor")!
    expect(econ.school).toBe("CCAS")
    const codes = econ.sections.flatMap((s) =>
      s.courses.map((c) => c.join(" "))
    )
    expect(codes).toEqual(expect.arrayContaining(["ECON 1011", "ECON 1012"]))
    expect(codes.every((c) => !/ [5-9]\d{3}/.test(c))).toBe(true)
  })
})

describe("overlap", () => {
  const econ = programBlock(programs.find((p) => p.name === "Economics minor")!)
  const iaff = programBlock(
    programs.find((p) => p.name === "International Affairs major (BA)")!
  )
  const pool = [
    mod("ECON1011", "CCAS"),
    mod("ECON2101", "CCAS"),
    mod("IAFF1001", "ESIA"),
    mod("FREN1001", "CCAS")
  ]

  it("finds the classes two programs share", () => {
    const [a, b] = [blockClasses(econ, pool), blockClasses(iaff, pool)]
    expect(a.map((m) => m.code)).toContain("ECON1011")
    const [pair] = overlaps([a, b])
    expect(pair.shared.map((m) => m.code)).toContain("ECON1011")
    expect(pair.shared.map((m) => m.code)).not.toContain("IAFF1001")
  })

  it("splits an audit into its blocks and guesses their school", () => {
    const blocks = auditBlocks(parseAudit(SAMPLE_AUDIT).requirements)
    expect(blocks.map((b) => b.name)).toEqual([
      "University General Education Requirement",
      "Major in International Affairs",
      "Minor in History"
    ])
    expect(blocks[1].kind).toBe("major")
    expect(blocks[2].kind).toBe("minor")
    expect(
      likelySchool([mod("A", "ESIA"), mod("B", "ESIA"), mod("C", "CCAS")])
    ).toBe("ESIA")
  })

  it("describes a section's size", () => {
    expect(
      sectionSize({
        title: "",
        courses: [
          ["A", "1"],
          ["B", "2"]
        ],
        count: 2,
        unit: "class"
      })
    ).toBe("2 required")
    expect(
      sectionSize({
        title: "",
        courses: [
          ["A", "1"],
          ["B", "2"]
        ],
        count: 1,
        unit: "class"
      })
    ).toBe("Choose 1")
    expect(sectionSize({ title: "", courses: [["A", "1"]] })).toBe(
      "Choose from these"
    )
  })
})
