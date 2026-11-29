import { describe, expect, it } from "vitest"
import { getTsIndexForTime } from "@/lib/generate-timetable-matrix"
import { STARS_TIMESLOTS } from "@/lib/module-constants"

describe("getTsIndexForTime", () => {
  it("places an off-grid GW start time in the half-hour row that contains it", () => {
    expect(STARS_TIMESLOTS[getTsIndexForTime(1110)].start).toBe(1100)
    expect(STARS_TIMESLOTS[getTsIndexForTime(1545)].start).toBe(1530)
  })
  it("keeps on-grid times in their own row", () => {
    expect(STARS_TIMESLOTS[getTsIndexForTime(930)].start).toBe(930)
  })
  it("clamps times before the first row", () => {
    expect(getTsIndexForTime(720)).toBe(0)
  })
})
