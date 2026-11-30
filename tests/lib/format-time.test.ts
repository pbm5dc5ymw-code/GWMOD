import { describe, expect, it } from "vitest"

import {
  formatExamTime,
  formatHhmm,
  formatMinutes,
  formatTimeRange
} from "@/lib/format"

describe("12-hour times", () => {
  it("formats clock times", () => {
    expect(formatHhmm(930)).toBe("9:30 AM")
    expect(formatHhmm(1200)).toBe("12:00 PM")
    expect(formatHhmm(1300, true)).toBe("1 PM")
    expect(formatHhmm(0)).toBe("12:00 AM")
    expect(formatMinutes(15 * 60 + 45)).toBe("3:45 PM")
  })
  it("formats class time ranges", () => {
    expect(formatTimeRange("1110-1225")).toBe("11:10 AM–12:25 PM")
    expect(formatTimeRange("0935-1050")).toBe("9:35–10:50 AM")
    expect(formatTimeRange("1810-2040")).toBe("6:10–8:40 PM")
    expect(formatTimeRange("")).toBe("")
  })
  it("formats exam times", () => {
    expect(formatExamTime("10.20 am")).toBe("10:20 AM")
    expect(formatExamTime("7.40 pm")).toBe("7:40 PM")
  })
})
