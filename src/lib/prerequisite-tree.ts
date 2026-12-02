import type { DbPrerequisiteNode } from "@/lib/server/db/types"

/** One course in a prerequisite tree, trimmed to what the tree draws. */
export interface TreeNode {
  /** Title. */
  t: string
  /**
   * Prerequisites as groups: every group is needed, any one code in a group
   * will do.
   */
  g: string[][]
  /** Courses that list this one as a prerequisite. */
  u: string[]
}

/**
 * The part of the prerequisite graph reachable from `root`, both ways: what it
 * needs (and what those need), and what it unlocks (and what those unlock), up
 * to `depth` steps each way and `max` courses in all. Codes without a node in
 * the graph (old courses with no page) are left out.
 */
export function prerequisiteSubgraph(
  root: string,
  graph: Record<string, DbPrerequisiteNode>,
  { depth = 6, max = 250 } = {}
): Record<string, TreeNode> {
  const groupsOf = (code: string) => {
    const n = graph[code]
    const groups = n.groups ?? n.requires.map((c) => [c])
    return groups
      .map((g) => g.filter((c) => graph[c]))
      .filter((g) => g.length > 0)
  }
  const out: Record<string, TreeNode> = {}
  const add = (code: string) => {
    if (out[code] || !graph[code]) return
    out[code] = {
      t: graph[code].title,
      g: groupsOf(code),
      u: graph[code].requiredBy.filter((c) => graph[c])
    }
  }
  add(root)
  for (const next of [(n: TreeNode) => n.g.flat(), (n: TreeNode) => n.u]) {
    // Each direction keeps its own visited set: a course can be both needed
    // and unlocked along different paths.
    const seen = new Set([root])
    let level = [root]
    for (let d = 0; d < depth && level.length; d++) {
      const nextLevel: string[] = []
      for (const code of level)
        for (const child of out[code] ? next(out[code]) : []) {
          if (seen.has(child)) continue
          if (!out[child] && Object.keys(out).length >= max) return out
          seen.add(child)
          add(child)
          nextLevel.push(child)
        }
      level = nextLevel
    }
  }
  return out
}
