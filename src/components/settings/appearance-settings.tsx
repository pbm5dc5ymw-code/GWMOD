"use client"

import { Check, RotateCcw } from "lucide-react"

import {
  APPEARANCE_DENSITIES,
  CONTRAST_PRESETS,
  DEFAULT_APPEARANCE_SETTINGS,
  INDEX_TYPE_COLOR_KEYS,
  INDEX_TYPE_LABELS,
  TIMETABLE_STYLE_PRESETS,
  withAppearanceDefaults,
  type IndexTypeColorKey,
  type IndexTypeStyleOverride
} from "@/config/appearance-settings"
import { track } from "@/lib/analytics"
import { getIndexTypeStyle } from "@/lib/get-index-type-style"
import { clampOpacity } from "@/lib/index-type-colors"
import { cn } from "@/lib/utils"
import { useGranularNew } from "@/hooks/use-appearance-new"
import { useSettings } from "@/hooks/use-settings"

import { PulseDot } from "../new-dot"
import ColourOverlay from "../timetable/colour-overlay"
import IndexTypeColourPanel from "../timetable/index-type-colour-panel"
import { Button } from "../ui/button"
import { Input } from "../ui/input"
import { Switch } from "../ui/switch"
import { ToggleGroup, ToggleGroupItem } from "../ui/toggle-group"
import GranularControlInfo from "./granular-control-info"

interface IconProps {
  label?: boolean
}

export const LightThemeIcon = (props: IconProps) => {
  return (
    <div className="w-full">
      <div className="items-center rounded-md p-1">
        <div className="space-y-2 rounded-sm bg-[#ecedef] p-2">
          <div className="hidden space-y-2 rounded-md bg-white p-2 shadow-sm md:block">
            <div className="h-2 w-[30%] rounded-lg bg-[#ecedef]" />
            <div className="h-2 w-[50%] rounded-lg bg-[#ecedef]" />
          </div>

          <div className="flex items-center space-x-2 rounded-md bg-white p-2 shadow-sm">
            <div className="size-4 rounded-full bg-[#ecedef]" />
            <div className="h-2 flex-1 rounded-lg bg-[#ecedef]" />
          </div>

          <div className="flex items-center space-x-2 rounded-md bg-white p-2 shadow-sm">
            <div className="size-4 rounded-full bg-[#ecedef]" />
            <div className="h-2 flex-1 rounded-lg bg-[#ecedef]" />
          </div>
        </div>
      </div>

      {props.label && (
        <span className="block w-full p-2 text-center text-sm">Light</span>
      )}
    </div>
  )
}

export const DarkThemeIcon = (props: IconProps) => {
  return (
    <div className="dark w-full">
      <div className="bg-popover items-center rounded-md p-1">
        <div className="space-y-2 rounded-sm bg-slate-900 p-2">
          <div className="hidden space-y-2 rounded-md bg-slate-800 p-2 shadow-sm md:block">
            <div className="h-2 w-[30%] rounded-lg bg-slate-400" />
            <div className="h-2 w-[50%] rounded-lg bg-slate-400" />
          </div>

          <div className="flex items-center space-x-2 rounded-md bg-slate-800 p-2 shadow-sm">
            <div className="size-4 rounded-full bg-slate-400" />
            <div className="h-2 flex-1 rounded-lg bg-slate-400" />
          </div>

          <div className="flex items-center space-x-2 rounded-md bg-slate-800 p-2 shadow-sm">
            <div className="size-4 rounded-full bg-slate-400" />
            <div className="h-2 flex-1 rounded-lg bg-slate-400" />
          </div>
        </div>
      </div>

      {props.label && (
        <span className="block w-full p-2 text-center text-sm">Dark</span>
      )}
    </div>
  )
}

const GroupLabel = ({
  title,
  desc,
  aside,
  small = false
}: {
  title: string
  desc?: string
  aside?: React.ReactNode
  /** Smaller description, for the dialog on phones. */
  small?: boolean
}) => (
  <div className="flex items-start justify-between gap-3">
    <div className="min-w-0 space-y-1">
      <p className="text-sm leading-none font-semibold">{title}</p>
      {desc && (
        <p
          className={cn(
            "text-muted-foreground text-pretty",
            small ? "text-xs sm:text-sm" : "text-sm"
          )}>
          {desc}
        </p>
      )}
    </div>

    {aside}
  </div>
)

const TOGGLE_GROUP_CLASS =
  "bg-background mt-auto w-full min-w-0 gap-1 rounded-xl p-1"
const TOGGLE_ITEM_CLASS =
  "h-9 min-w-0 flex-1 rounded-lg px-1 text-xs whitespace-nowrap sm:px-2 sm:text-sm data-[state=on]:bg-muted data-[state=on]:text-foreground"

interface AppearanceProps {
  /** Two columns on wide screens (settings, then palettes), for a modal. */
  compact?: boolean
}

const AppearanceSettings = ({ compact = false }: AppearanceProps) => {
  const { settings, updateSettings } = useSettings()
  const appearance = withAppearanceDefaults(settings.appearance)

  const updateAppearance = (next: Partial<typeof appearance>) => {
    updateSettings({
      appearance: {
        ...appearance,
        ...next
      }
    })
  }

  const { isNew: granularNew, markSeen: markGranularSeen } = useGranularNew()

  const updateTypeOverride = (
    key: IndexTypeColorKey,
    next: IndexTypeStyleOverride | undefined
  ) => {
    const typeOverrides = { ...appearance.typeOverrides }

    if (!next) delete typeOverrides[key]
    else typeOverrides[key] = next

    updateAppearance({ typeOverrides })
  }

  const densityContrast = (
    <div className={cn("grid gap-6", !compact && "sm:grid-cols-2")}>
      <section className="flex flex-col gap-3">
        <GroupLabel
          small={compact}
          title="Density"
          desc={compact ? undefined : "Adjusts timetable and table spacing."}
        />

        <ToggleGroup
          type="single"
          value={appearance.density}
          onValueChange={(v) => {
            if (!v) return
            updateAppearance({
              density: v as keyof typeof APPEARANCE_DENSITIES
            })
            track("settings_appearance_changed", {
              setting: "density",
              value: v
            })
          }}
          className={TOGGLE_GROUP_CLASS}>
          {Object.entries(APPEARANCE_DENSITIES).map(([key, value]) => (
            <ToggleGroupItem
              key={key}
              value={key}
              className={TOGGLE_ITEM_CLASS}>
              {value.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </section>

      <section className="flex flex-col gap-3">
        <GroupLabel
          small={compact}
          title="Contrast"
          desc={
            compact
              ? undefined
              : "Lifts secondary text when you want a crisper interface."
          }
        />

        <ToggleGroup
          type="single"
          value={appearance.contrast}
          onValueChange={(v) => {
            if (!v) return
            updateAppearance({
              contrast: v as keyof typeof CONTRAST_PRESETS
            })
            track("settings_appearance_changed", {
              setting: "contrast",
              value: v
            })
          }}
          className={TOGGLE_GROUP_CLASS}>
          {Object.entries(CONTRAST_PRESETS).map(([key, value]) => (
            <ToggleGroupItem
              key={key}
              value={key}
              className={TOGGLE_ITEM_CLASS}>
              {value.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </section>
    </div>
  )

  const previewBlock = (
    <div
      className={cn(
        "bg-background space-y-3 rounded-xl",
        compact ? "p-3 shadow-md" : "p-4"
      )}>
      <div
        className={cn(
          "flex items-center justify-between gap-2",
          compact ? "h-7" : "h-9"
        )}>
        <p className="text-sm font-semibold">Preview</p>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => {
            updateSettings({ appearance: DEFAULT_APPEARANCE_SETTINGS })
            track("settings_reset")
          }}
          aria-label="Reset appearance">
          <RotateCcw className="size-4" />
        </Button>
      </div>

      {appearance.granularColors && (
        <p className="text-muted-foreground text-xs">
          Tap a class box to change its colour.
        </p>
      )}

      <div
        className={cn(
          "grid gap-2 text-xs",
          compact ? "grid-cols-6" : "grid-cols-2 sm:grid-cols-3"
        )}>
        {INDEX_TYPE_COLOR_KEYS.map((key) => {
          const label = INDEX_TYPE_LABELS[key]
          const typeStyle = getIndexTypeStyle(label)
          const override = appearance.typeOverrides[key]
          const opacity = appearance.granularColors
            ? clampOpacity(override?.opacity ?? 100)
            : 100

          const box = (
            <div
              className={cn(
                "rounded-md p-[var(--cell-padding)]",
                // Miniature timetable cells: grid exception to the type scale.
                compact &&
                  "min-w-0 p-1.5 text-center text-[10px] sm:p-2 sm:text-left sm:text-xs",
                typeStyle.background
              )}
              style={opacity < 100 ? { opacity: opacity / 100 } : undefined}>
              <p className={cn("font-bold", typeStyle.text)}>{label}</p>
              <p
                className={cn(
                  "text-muted-foreground",
                  compact && "hidden sm:block"
                )}>
                Section 00000
              </p>
            </div>
          )

          // Off, the six boxes are the palette's preview. On, each box is the
          // way into that class type's colour.
          if (!appearance.granularColors) return <div key={key}>{box}</div>

          return (
            <ColourOverlay
              key={key}
              title={`${label} colour`}
              trigger={
                <button
                  type="button"
                  aria-label={`Edit ${label} colour`}
                  className="focus-visible:ring-ring hover:ring-ring/40 min-w-0 rounded-md text-left transition-shadow outline-none hover:ring-2 focus-visible:ring-2 focus-visible:ring-offset-2">
                  {box}
                </button>
              }>
              <IndexTypeColourPanel
                type={key}
                appearance={appearance}
                override={override}
                onChange={(next) => updateTypeOverride(key, next)}
              />
            </ColourOverlay>
          )
        })}
      </div>
    </div>
  )

  const coloursBlock = (
    <section className="flex items-start justify-between gap-3">
      <div className="min-w-0 space-y-1">
        <div className="flex items-center gap-1.5">
          <p className="relative text-sm leading-none font-semibold">
            Granular control
            {granularNew && <PulseDot className="-top-1 -right-3" />}
          </p>
          <GranularControlInfo onOpen={markGranularSeen} />
        </div>
        <p className="text-muted-foreground text-xs">
          Set the colour and opacity of each class type from the boxes above, or
          of one course from its palette button in the timetable.
        </p>
      </div>

      <Switch
        checked={appearance.granularColors}
        onCheckedChange={(checked) => {
          updateAppearance({ granularColors: checked })
          markGranularSeen()
          track("settings_appearance_changed", {
            setting: "granular_colors",
            value: checked
          })
        }}
        aria-label="Granular control"
      />
    </section>
  )

  const radiusBlock = (
    <section className="space-y-3">
      <GroupLabel
        small={compact}
        title="Radius"
        desc="Controls the roundness of buttons, cards, inputs, and cells."
        aside={
          <span className="bg-background rounded-md px-2 py-1 text-xs whitespace-nowrap tabular-nums">
            {appearance.radius}px
          </span>
        }
      />

      <Input
        type="range"
        aria-label="Corner radius"
        min={0}
        max={16}
        step={1}
        value={appearance.radius}
        onChange={(event) =>
          updateAppearance({ radius: Number(event.target.value) })
        }
        onMouseUp={(event) =>
          track("settings_appearance_changed", {
            setting: "radius",
            value: Number((event.target as HTMLInputElement).value)
          })
        }
        className="h-9 border-0 bg-transparent px-0 shadow-none"
      />
    </section>
  )

  if (compact)
    return (
      <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-start">
        {/* The preview stays put while the settings below it scroll. The 8px of
            padding above it sticks too, so it keeps its margin from the edge. */}
        <div className="bg-muted sticky top-0 z-10 -mt-2 pt-2 pb-3 lg:col-span-2">
          {previewBlock}
        </div>
        <div className="min-w-0 space-y-6">
          {radiusBlock}
          {densityContrast}
          {coloursBlock}
        </div>
        <div className="space-y-6">
          <section className="space-y-3">
            <GroupLabel
              small={compact}
              title="Timetable colours"
              desc="Pick a palette. LEC, LAB, SEM, TUT, DES, and PRJ stay mapped."
            />

            <div
              className={cn(
                "grid gap-2",
                compact ? "grid-cols-2" : "sm:grid-cols-2"
              )}>
              {Object.entries(TIMETABLE_STYLE_PRESETS).map(([key, value]) => {
                const selected = appearance.timetableStyle === key

                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      updateAppearance({
                        timetableStyle:
                          key as keyof typeof TIMETABLE_STYLE_PRESETS
                      })
                      track("settings_timetable_style_changed", {
                        preset_name: key
                      })
                    }}
                    className={cn(
                      "bg-background hover:bg-accent relative flex min-w-0 flex-col gap-3 rounded-xl text-left ring-2 transition-colors",
                      compact ? "p-3 sm:min-h-24 sm:p-4" : "min-h-28 p-4",
                      selected ? "ring-foreground" : "ring-transparent"
                    )}>
                    <div className="flex gap-1">
                      {INDEX_TYPE_COLOR_KEYS.map((type) => (
                        <span
                          key={type}
                          className="h-2 flex-1 rounded-full"
                          style={{
                            backgroundColor: `hsl(${value.colors[type].bg})`
                          }}
                        />
                      ))}
                    </div>

                    <div className="min-w-0 space-y-1">
                      <p className="text-sm leading-none font-semibold">
                        {value.label}
                      </p>
                      <p
                        className={cn(
                          "text-muted-foreground text-pretty",
                          compact
                            ? "text-xs leading-snug break-words sm:text-sm"
                            : "text-sm"
                        )}>
                        {value.description}
                      </p>
                    </div>
                    {selected && (
                      <span className="bg-foreground text-background absolute -top-1.5 -right-1.5 flex size-5 items-center justify-center rounded-full">
                        <Check className="size-3" />
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          </section>
        </div>
      </div>
    )

  return (
    <div className="space-y-8">
      {previewBlock}
      {radiusBlock}
      {densityContrast}

      <section className="space-y-3">
        <GroupLabel
          small={compact}
          title="Timetable colours"
          desc="Pick a palette. LEC, LAB, SEM, TUT, DES, and PRJ stay mapped."
        />

        <div
          className={cn(
            "grid gap-2",
            compact ? "grid-cols-2" : "sm:grid-cols-2"
          )}>
          {Object.entries(TIMETABLE_STYLE_PRESETS).map(([key, value]) => {
            const selected = appearance.timetableStyle === key

            return (
              <button
                key={key}
                type="button"
                aria-pressed={selected}
                onClick={() => {
                  updateAppearance({
                    timetableStyle: key as keyof typeof TIMETABLE_STYLE_PRESETS
                  })
                  track("settings_timetable_style_changed", {
                    preset_name: key
                  })
                }}
                className={cn(
                  "bg-background hover:bg-accent relative flex flex-col gap-3 rounded-xl p-4 text-left ring-2 transition-colors",
                  compact ? "min-h-24" : "min-h-28",
                  selected ? "ring-foreground" : "ring-transparent"
                )}>
                <div className="flex gap-1">
                  {INDEX_TYPE_COLOR_KEYS.map((type) => (
                    <span
                      key={type}
                      className="h-2 flex-1 rounded-full"
                      style={{
                        backgroundColor: `hsl(${value.colors[type].bg})`
                      }}
                    />
                  ))}
                </div>

                <div className="min-w-0 space-y-1">
                  <p className="text-sm leading-none font-semibold">
                    {value.label}
                  </p>
                  <p
                    className={cn(
                      "text-muted-foreground text-pretty",
                      compact
                        ? "text-xs leading-snug break-words sm:text-sm"
                        : "text-sm"
                    )}>
                    {value.description}
                  </p>
                </div>
                {selected && (
                  <span className="bg-foreground text-background absolute -top-1.5 -right-1.5 flex size-5 items-center justify-center rounded-full">
                    <Check className="size-3" />
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </section>

      {coloursBlock}
    </div>
  )
}

export const AppearanceSettingsLoading = () => {
  return (
    <div className="space-y-8">
      <div className="bg-background h-60 rounded-xl sm:h-44" />
    </div>
  )
}

export default AppearanceSettings
