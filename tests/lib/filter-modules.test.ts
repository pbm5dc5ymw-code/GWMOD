import { describe, expect, it } from "vitest"

import type { AllModule } from "@/types/mods"
import {
  filterModules,
  getGroupKey,
  getGroupLabel,
  groupModules,
  parseFilterList
} from "@/lib/filter-modules"

const mod = (overrides: Partial<AllModule> = {}): AllModule => ({
  code: "CZ2001",
  title: "Algorithms",
  au: "3",
  faculty: "SEAS",
  categories: ["CORE"],
  isCurrentSemester: true,
  ...overrides
})

const baseOpts = {
  searchTerm: "",
  requirement: "all",
  moduleFaculty: "all",
  moduleLevel: "all",
  currentOnly: false
}

describe("getGroupKey / getGroupLabel", () => {
  it("groups by level using the first digit of the course number", () => {
    expect(getGroupKey(mod({ code: "CZ2001" }), "level")).toBe("2")
    expect(getGroupKey(mod({ code: "CSCI6212" }), "level")).toBe("6")
    expect(getGroupLabel("2", "level")).toBe("Level 2")
  })

  it("groups by the highest-priority category for type", () => {
    expect(getGroupKey(mod({ categories: ["CORE", "GERP"] }), "type")).toBe(
      "GERP"
    )
  })

  it("falls back to OTHER when a course has no categories", () => {
    expect(getGroupKey(mod({ categories: [] }), "type")).toBe("OTHER")
  })
})

describe("groupModules", () => {
  it("buckets courses and sorts level groups numerically", () => {
    const modules = [
      mod({ code: "CZ1001" }),
      mod({ code: "CZ2001" }),
      mod({ code: "CZ0001" })
    ]
    const groups = groupModules(modules, "level")
    expect(groups.map((g) => g.key)).toEqual(["0", "1", "2"])
    expect(groups[0].modules).toHaveLength(1)
  })

  it("sorts non-level/au groupings alphabetically by label", () => {
    const modules = [
      mod({ code: "A", faculty: "GWSB" }),
      mod({ code: "B", faculty: "SEAS" })
    ]
    const groups = groupModules(modules, "faculty")
    expect(groups.map((g) => g.key)).toEqual(["GWSB", "SEAS"])
  })
})

describe("parseFilterList", () => {
  it("treats all/empty as no filter and splits lists", () => {
    expect(parseFilterList("all")).toEqual([])
    expect(parseFilterList("")).toEqual([])
    expect(parseFilterList(undefined)).toEqual([])
    expect(parseFilterList("2")).toEqual(["2"])
    expect(parseFilterList("2,3")).toEqual(["2", "3"])
  })
})

describe("filterModules", () => {
  it("filters to current-semester courses only", () => {
    const modules = [
      mod({ code: "A", isCurrentSemester: true }),
      mod({ code: "B", isCurrentSemester: false })
    ]
    const result = filterModules(modules, { ...baseOpts, currentOnly: true })
    expect(result.map((m) => m.code)).toEqual(["A"])
  })

  it("filters by favourites", () => {
    const modules = [mod({ code: "A" }), mod({ code: "B" })]
    const result = filterModules(modules, {
      ...baseOpts,
      favouritesOnly: true,
      favouriteModules: ["B"]
    })
    expect(result.map((m) => m.code)).toEqual(["B"])
  })

  it("filters by requirement/faculty/level", () => {
    const modules = [
      mod({ code: "CZ2001", attributes: ["CCOM"], faculty: "SEAS" }),
      mod({ code: "EE2001", attributes: ["CAH"], faculty: "GWSB" })
    ]
    expect(
      filterModules(modules, { ...baseOpts, requirement: "CAH" }).map(
        (m) => m.code
      )
    ).toEqual(["EE2001"])
    expect(
      filterModules(modules, { ...baseOpts, moduleFaculty: "SEAS" }).map(
        (m) => m.code
      )
    ).toEqual(["CZ2001"])
    expect(
      filterModules(modules, {
        ...baseOpts,
        moduleLevel: "2"
      }).map((m) => m.code)
    ).toEqual(["CZ2001", "EE2001"])
  })

  it("accepts several comma-separated values per filter", () => {
    const modules = [
      mod({ code: "CZ2001", attributes: ["CCOM", "CASS"], faculty: "SEAS" }),
      mod({ code: "EE3001", attributes: ["CAH"], faculty: "GWSB" }),
      mod({ code: "ME4001", attributes: ["CCOM"], faculty: "ESIA" })
    ]
    const codes = (o: Partial<typeof baseOpts>) =>
      filterModules(modules, { ...baseOpts, ...o }).map((m) => m.code)
    expect(codes({ moduleLevel: "2,3" })).toEqual(["CZ2001", "EE3001"])
    expect(codes({ searchTerm: "cz 2001" })).toEqual(["CZ2001"])
    // Requirements must all be met, to find classes that double count.
    expect(codes({ requirement: "CCOM" })).toEqual(["CZ2001", "ME4001"])
    expect(codes({ requirement: "CCOM,CASS" })).toEqual(["CZ2001"])
    expect(codes({ moduleFaculty: "GWSB,ESIA" })).toEqual(["EE3001", "ME4001"])
  })

  it("ranks code matches before title matches for a course-code-shaped query", () => {
    const modules = [
      mod({ code: "AB1234", title: "CZ2001 in the description" }),
      mod({ code: "CZ2001", title: "Algorithms" })
    ]
    const result = filterModules(modules, { ...baseOpts, searchTerm: "cz2001" })
    expect(result.map((m) => m.code)).toEqual(["CZ2001", "AB1234"])
  })

  it("matches by title or code for a non-code-shaped query", () => {
    const modules = [
      mod({ code: "CZ2001", title: "Algorithms" }),
      mod({ code: "MH1000", title: "Calculus" })
    ]
    const result = filterModules(modules, {
      ...baseOpts,
      searchTerm: "algorithms"
    })
    expect(result.map((m) => m.code)).toEqual(["CZ2001"])
  })

  it("filters by allowed days, requiring every slot of a section to be on an allowed day", () => {
    const modules = [mod({ code: "A" }), mod({ code: "B" })]
    const indexes = {
      A: { A1: [{ day: 1 }, { day: 3 }] },
      B: { B1: [{ day: 6 }] }
    } as unknown as import("@/hooks/use-season-indexes").SeasonIndexes
    const result = filterModules(modules, {
      ...baseOpts,
      allowedDays: [1, 3],
      indexes
    })
    expect(result.map((m) => m.code)).toEqual(["A"])
  })

  it("keeps a course with no section data when a day/time filter is active", () => {
    const modules = [mod({ code: "A" })]
    const result = filterModules(modules, {
      ...baseOpts,
      allowedDays: [1],
      indexes: {} as import("@/hooks/use-season-indexes").SeasonIndexes
    })
    expect(result.map((m) => m.code)).toEqual(["A"])
  })

  it("filters by time window, requiring every slot of a section to fit inside it", () => {
    const modules = [mod({ code: "A" }), mod({ code: "B" })]
    const indexes = {
      A: { A1: [{ time: "0900-1000" }] },
      B: { B1: [{ time: "0700-0800" }] }
    } as unknown as import("@/hooks/use-season-indexes").SeasonIndexes
    const result = filterModules(modules, {
      ...baseOpts,
      timeStart: 800,
      timeEnd: 1800,
      indexes
    })
    expect(result.map((m) => m.code)).toEqual(["A"])
  })
})
