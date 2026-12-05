// Which module URLs the sitemap advertises. Pages outside these windows still
// resolve and stay indexable; they are just not pushed at crawlers. Shared by
// scripts/build-sitemap.mts and the e2e suite so they cannot drift apart.

/**
 * First calendar year of the academic year containing `now` (AY starts in
 * August).
 */
export const currentAYStart = (now = new Date()) =>
  now.getMonth() >= 7 ? now.getFullYear() : now.getFullYear() - 1

/** Versioned /classes/CODE/Y/S pages: this and the previous AY. */
export const versionedYearCutoff = (now = new Date()) => currentAYStart(now) - 1

/**
 * /classes/CODE pages: modules last offered in the last three AYs. Older,
 * unrevised pages are thin and stale.
 */
export const moduleYearCutoff = (now = new Date()) => currentAYStart(now) - 2

/**
 * What makes an older snapshot "the same page" as the module's latest offering:
 * the descriptive text. Index codes are renumbered every semester and programme
 * lists drift, but the page is still a near-duplicate, and Google folds it into
 * /classes/CODE anyway. Shared by the page's canonical tag and the sitemap so the
 * two cannot disagree.
 *
 * Text is compared by letters and digits only: the portal re-cases titles
 * between semesters ("To" vs "to") and mangles punctuation in descriptions
 * ("organization?s"), and Google still treats those pages as duplicates.
 */
const squash = (s?: string) => s?.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "")

export const snapshotFingerprint = (m: {
  title: string
  description?: string
  au?: string | number
  gradeType?: string
}) =>
  JSON.stringify([squash(m.title), squash(m.description), m.au, m.gradeType])
