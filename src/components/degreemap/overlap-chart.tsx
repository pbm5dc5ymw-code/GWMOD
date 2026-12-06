"use client"

import { useRef, useState } from "react"

import type { AllModule } from "@/types/mods"
import type { Block } from "@/lib/programs"
import { cn } from "@/lib/utils"

const STEPS = [
  "bg-chart-1 text-chart-1-foreground",
  "bg-chart-2 text-chart-2-foreground",
  "bg-chart-3 text-chart-3-foreground",
  "bg-chart-4 text-chart-4-foreground"
]

/** Four even bins from 1 to the largest overlap; 0 stays the card colour. */
const step = (value: number, max: number) =>
  Math.min(3, Math.floor(((value - 1) / Math.max(1, max)) * 4))

interface Props {
  blocks: (Block & { school?: string })[]
  /** The classes that count toward each block, in the same order. */
  classes: AllModule[][]
  selected: [number, number] | null
  onSelect: (pair: [number, number]) => void
}

/**
 * How many classes count toward both of two programs, for every pair: a
 * lower-triangle heatmap (each pair once). The diagonal holds each program's
 * own total in a neutral cell, since it is a different measure. A dot marks a
 * pair from different schools.
 */
export function OverlapChart({ blocks, classes, selected, onSelect }: Props) {
  const [tip, setTip] = useState<{
    a: number
    b: number
    x: number
    y: number
  } | null>(null)
  const box = useRef<HTMLDivElement>(null)
  const sets = classes.map((list) => new Set(list.map((m) => m.code)))
  const shared = (a: number, b: number) =>
    a === b
      ? classes[a].length
      : classes[a].filter((m) => sets[b].has(m.code)).length
  let max = 0
  for (let a = 0; a < blocks.length; a++)
    for (let b = 0; b < a; b++) max = Math.max(max, shared(a, b))
  const crossSchool = (a: number, b: number) =>
    !!blocks[a].school &&
    !!blocks[b].school &&
    blocks[a].school !== blocks[b].school
  const n = blocks.length

  return (
    <div className="space-y-3">
      <div ref={box} className="relative">
        <div className="overflow-x-auto pb-1">
          <table className="w-auto! border-separate! border-spacing-0.5 border-0! bg-transparent! [&_td]:border-0! [&_td]:p-0! [&_th]:border-0! [&_th]:p-0!">
            <caption className="sr-only">
              Classes that count toward both programs, for each pair
            </caption>
            <thead>
              <tr>
                <th />
                {blocks.map((_, i) => (
                  <th
                    key={i}
                    scope="col"
                    className="text-muted-foreground w-12 pb-1! text-center text-xs font-medium">
                    {i + 1}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {blocks.map((row, a) => (
                <tr key={row.id}>
                  <th
                    scope="row"
                    className="max-w-[16rem] pr-3! text-left text-sm font-normal">
                    <span className="text-muted-foreground mr-1.5 text-xs">
                      {a + 1}
                    </span>
                    {row.name}
                    {row.school && (
                      <span className="text-muted-foreground ml-1.5 text-xs">
                        {row.school}
                      </span>
                    )}
                  </th>
                  {blocks.map((_, b) => {
                    if (b > a) return <td key={b} />
                    const value = shared(a, b)
                    const diagonal = a === b
                    const isSelected =
                      !!selected &&
                      ((selected[0] === a && selected[1] === b) ||
                        (selected[0] === b && selected[1] === a))
                    const label = diagonal
                      ? `${row.name}: ${value} classes count toward it`
                      : `${blocks[b].name} and ${row.name}: ${value} shared ${value === 1 ? "class" : "classes"}${crossSchool(a, b) ? ", different schools" : ""}`
                    return (
                      <td key={b} className="p-0">
                        <button
                          type="button"
                          aria-disabled={diagonal || value === 0}
                          aria-label={label}
                          aria-pressed={diagonal ? undefined : isSelected}
                          onClick={() => {
                            if (!diagonal && value > 0) onSelect([b, a])
                          }}
                          onPointerEnter={(e) => {
                            const cell = e.currentTarget.getBoundingClientRect()
                            const frame = box.current!.getBoundingClientRect()
                            setTip({
                              a,
                              b,
                              x: cell.left - frame.left + cell.width / 2,
                              y: cell.top - frame.top
                            })
                          }}
                          onPointerLeave={() => setTip(null)}
                          onFocus={(e) => {
                            const cell = e.currentTarget.getBoundingClientRect()
                            const frame = box.current!.getBoundingClientRect()
                            setTip({
                              a,
                              b,
                              x: cell.left - frame.left + cell.width / 2,
                              y: cell.top - frame.top
                            })
                          }}
                          onBlur={() => setTip(null)}
                          className={cn(
                            "relative flex size-12 items-center justify-center rounded text-sm font-semibold tabular-nums",
                            diagonal
                              ? "bg-background text-muted-foreground font-normal"
                              : value === 0
                                ? "bg-background text-muted-foreground font-normal"
                                : STEPS[step(value, max)],
                            isSelected &&
                              "ring-foreground ring-offset-muted ring-2 ring-offset-2"
                          )}>
                          {value}
                          {!diagonal && crossSchool(a, b) && (
                            <span
                              aria-hidden
                              className="absolute top-1 right-1 size-1.5 rounded-full bg-current"
                            />
                          )}
                        </button>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {tip && (
          <div
            role="tooltip"
            style={{ left: tip.x, top: tip.y }}
            className="bg-popover text-popover-foreground pointer-events-none absolute z-10 w-max max-w-64 -translate-x-1/2 -translate-y-full rounded-lg px-3 py-2 text-xs shadow-md">
            {tip.a === tip.b ? (
              <>
                <p className="font-medium">{blocks[tip.a].name}</p>
                <p className="text-muted-foreground">
                  {shared(tip.a, tip.a)} classes count toward it
                </p>
              </>
            ) : (
              <>
                <p className="font-medium">
                  {blocks[tip.b].name} + {blocks[tip.a].name}
                </p>
                <p className="text-muted-foreground">
                  {shared(tip.a, tip.b)} shared classes
                  {crossSchool(tip.a, tip.b) && " · different schools"}
                  {shared(tip.a, tip.b) > 0 && " · click to list them"}
                </p>
              </>
            )}
          </div>
        )}
      </div>
      {n > 1 && (
        <div className="text-muted-foreground flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
          <span className="flex items-center gap-1.5">
            Fewer
            {STEPS.map((s, i) => (
              <span key={i} className={cn("size-3.5 rounded-sm", s)} />
            ))}
            More shared classes
          </span>
          <span className="flex items-center gap-1.5">
            <span className="bg-foreground size-1.5 rounded-full" />
            Different schools
          </span>
          <span>Diagonal: classes for that program alone</span>
        </div>
      )}
    </div>
  )
}
