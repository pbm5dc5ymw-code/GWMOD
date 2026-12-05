// Where browser analytics run by default, before a visitor chooses. NTUMods
// turned them on by default in Singapore; GWCourses asks everyone first, so
// analytics always wait for an explicit Accept. Kept as a function so a region
// rule can be added back here if a future policy calls for one.
export function defaultsToAnalytics(_country?: string | null) {
  return false
}
