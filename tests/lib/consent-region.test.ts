import { expect, it } from "vitest"

import { defaultsToAnalytics } from "@/lib/consent-region"

it("never turns analytics on before the visitor chooses", () => {
  for (const c of [
    "US",
    "SG",
    "sg",
    "MY",
    "DE",
    "GB",
    "T1",
    "XX",
    "",
    null,
    undefined
  ])
    expect(defaultsToAnalytics(c)).toBe(false)
})
