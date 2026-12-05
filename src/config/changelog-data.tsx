import type React from "react"

import { TextLink } from "@/components/ui/text-link"

export type ChangelogCategory =
  "New Feature" | "Improvement" | "Bug Fix" | "Content" | "Data" | "Performance"

export interface ChangelogItem {
  category: ChangelogCategory
  content: React.ReactNode
}

export interface ChangelogRelease {
  id: string
  title: string
  date: string
  note?: string
  items: ChangelogItem[]
}

const hashRelease = ({
  title,
  date
}: Pick<ChangelogRelease, "title" | "date">): string => {
  const str = `${title}::${date}`
  let hash = 5381
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 33) ^ str.charCodeAt(i)
  }
  return (hash >>> 0).toString(36)
}

export const ChangelogLink = ({
  href,
  children
}: {
  href: string
  children: React.ReactNode
}) => <TextLink href={href}>{children}</TextLink>

export const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec"
]

// "Landing page redesign" + "17 Oct 2026" -> "landing-page-redesign-2026-10-17"
export const getReleaseSlug = ({ title, date }: ChangelogRelease) => {
  const [day, month, year] = date.split(" ")
  const monthNumber = String(MONTHS.indexOf(month.slice(0, 3)) + 1).padStart(
    2,
    "0"
  )
  const titleSlug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")

  return `${titleSlug}-${year}-${monthNumber}-${day.padStart(2, "0")}`
}

const CHANGELOG_BASE: Omit<ChangelogRelease, "id">[] = [
  {
    title: "GWCourses launches",
    date: "30 Nov 2026",
    note: "GWCourses is adapted from NTUMods, an open-source planner for NTU students by Dallas Ng. Earlier entries in this changelog belonged to NTUMods and were removed.",
    items: [
      {
        category: "Data",
        content: (
          <>
            Every GW course and section for Fall 2026 and Spring 2027, from
            GW&apos;s public Schedule of Classes, in the{" "}
            <ChangelogLink href="/classes">course browser</ChangelogLink>.
          </>
        )
      },
      {
        category: "New Feature",
        content: (
          <>
            Build a clash-free{" "}
            <ChangelogLink href="/timetable">timetable</ChangelogLink>, with
            each lecture paired with its linked lab or discussion.
          </>
        )
      },
      {
        category: "New Feature",
        content: (
          <>
            The Fall 2026{" "}
            <ChangelogLink href="/exams">final exam schedule</ChangelogLink>,
            with the exam for the section you picked where sections differ.
          </>
        )
      }
    ]
  }
]

export const CHANGELOG: ChangelogRelease[] = CHANGELOG_BASE.map((release) => ({
  ...release,
  id: hashRelease(release)
}))

export const CHANGELOG_IDS = CHANGELOG.map((release) => release.id)
export const LATEST_CHANGELOG_ID = CHANGELOG_IDS[0]
