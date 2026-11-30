import { describe, expect, it, vi } from "vitest"

import { latestSemester, latestYear } from "@/lib/semesters"
import { ToolError } from "@/lib/webmcp/core"

import { exam, modules, setup } from "./fixtures"

describe("list_semesters", () => {
  it("names the latest semester as current", () => {
    const { handlers } = setup()
    const result = handlers.list_semesters()
    expect(result.current).toBe(`${latestYear};${latestSemester}`)
    expect(result.semesters[0].code).toBe(result.current)
  })
})

describe("search_modules", () => {
  it("never returns more than 100 rows but counts every match", async () => {
    const { handlers } = setup()
    const result = await handlers.search_modules({
      query: "algebra",
      limit: 5000
    })
    expect(result.total).toBe(150)
    expect(result.shown).toBe(100)
    expect(result.modules).toHaveLength(100)
  })

  it("filters by credits and links to the site", async () => {
    const { handlers } = setup()
    const result = await handlers.search_modules({ au: 4 })
    expect(result.modules.map((m) => m.code)).toEqual(["AB1000"])
    expect(result.modules[0].url).toBe(
      "https://gwmod.gwmods.workers.dev/mods/AB1000"
    )
  })

  it("rejects a long query", async () => {
    const { handlers } = setup()
    await expect(
      handlers.search_modules({ query: "x".repeat(101) })
    ).rejects.toThrow(ToolError)
  })
})

describe("get_module", () => {
  it("returns the REST record shape", async () => {
    const { handlers } = setup()
    expect(await handlers.get_module({ code: "ab1000" })).toMatchObject({
      code: "AB1000",
      title: "Algebra AB1000",
      au: 3,
      latestOffering: { indexCount: 1 },
      url: "https://gwmod.gwmods.workers.dev/mods/AB1000"
    })
  })

  it("rejects an unknown course code", async () => {
    const { handlers } = setup()
    await expect(handlers.get_module({ code: "ZZ9999" })).rejects.toThrow(
      ToolError
    )
  })

  it("turns a database failure into a tool error", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    const { handlers } = setup({
      getLatestModuleSnapshot: vi.fn(async () => {
        throw new Error("D1 down")
      })
    })
    await expect(handlers.get_module({ code: "AB1000" })).rejects.toThrow(
      /unavailable/
    )
  })
})

describe("get_module_indexes", () => {
  it("returns the latest offering by default", async () => {
    const { handlers } = setup()
    const first = await handlers.get_module_indexes({ code: "AB1000" })
    expect(first.indexCount).toBe(2)
    expect(first.indexes[0].slots[0]).toMatchObject({
      day: "Tue",
      venue: "LT1"
    })
  })

  it("returns sections for the requested historical offering", async () => {
    const { handlers } = setup()
    const result = await handlers.get_module_indexes({
      code: "AB1000",
      year: "2026",
      semester: "1"
    })
    expect(result.indexes[0].index).toBe("20001")
  })

  it("rejects an unknown semester", async () => {
    const { handlers } = setup()
    await expect(
      handlers.get_module_indexes({
        code: "AB1000",
        year: "2026",
        semester: "9"
      })
    ).rejects.toThrow(ToolError)
  })

  it("errors for a course with no sections", async () => {
    const { handlers } = setup()
    await expect(
      handlers.get_module_indexes({ code: "AB1001" })
    ).rejects.toThrow(/no sections/)
  })
})

describe("get_exam and list_exams", () => {
  it("returns an exam with a note that venues are not published", async () => {
    const { handlers } = setup()
    expect(await handlers.get_exam({ code: "ab1000" })).toMatchObject({
      code: "AB1000",
      date: "23 November 2026",
      venue: "not published in this data"
    })
  })

  it("errors when a course has no exam", async () => {
    const { handlers } = setup()
    await expect(handlers.get_exam({ code: "AB1002" })).rejects.toThrow(
      /no exam/
    )
  })

  it("matches an ISO date against the written exam date", async () => {
    const { handlers } = setup()
    const result = await handlers.list_exams({ date: "2026-11-24" })
    expect(result.exams.map((e) => e.key)).toEqual(["AB1001"])
  })

  it("filters by text and caps the limit at 200", async () => {
    const big = Object.fromEntries(
      Array.from({ length: 300 }, (_, i) => [
        `E${i}`,
        exam(`E${i}`, "1 May 2026")
      ])
    )
    const { handlers } = setup({
      loadAsset: vi.fn(async () => big)
    })
    const result = await handlers.list_exams({ limit: 9999 })
    expect(result.total).toBe(300)
    expect(result.exams).toHaveLength(200)
  })

  it("treats a semester with no exam file as empty", async () => {
    const { handlers } = setup()
    const result = await handlers.list_exams({ year: "2026", semester: "1" })
    expect(result).toMatchObject({ total: 0, exams: [] })
  })
})

describe("file memoisation", () => {
  it("retries after a failed load instead of remembering the failure", async () => {
    let calls = 0
    const { handlers } = setup({
      loadAsset: vi.fn(async () => {
        if (++calls === 1) throw new Error("network")
        return { modules }
      })
    })
    await expect(handlers.search_modules({})).rejects.toThrow("network")
    expect((await handlers.search_modules({})).total).toBe(150)
  })
})
