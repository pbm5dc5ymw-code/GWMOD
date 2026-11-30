---
name: gw-course-lookup
description: Look up George Washington University (GW) courses, class sections and final exam times using GWMods public data.
---

# Look up GW courses

1. If the user gives a course code, fetch its record with `GET https://gwmod.gwmods.workers.dev/api/modules/{code}`. Write the code without a space: GW's "CSCI 1111" is `CSCI1111`. The [API reference](https://gwmod.gwmods.workers.dev/developers/api) describes optional semester parameters.
2. If the user gives a title or partial code, use the `search_modules` tool on the [public GWMods MCP server](https://gwmod.gwmods.workers.dev/developers/mcp), or search the [course catalogue](https://gwmod.gwmods.workers.dev/data/api/modules.json).
3. For class times or exams, establish the term first (for example Fall 2026 or Spring 2027). Use `list_semesters` to check available terms, then use `get_module_indexes` or `get_exam`. GW schedules final exams per lecture section, so an exam record may list different times for different sections. The absence of a published exam record does not establish that a course has no exam.
4. Cite the [course page](https://gwmod.gwmods.workers.dev/mods/CSCI1111), substituting the actual course code. GWMods is an unofficial planning tool. Verify official times, rooms and registration details with GW.

The API and MCP server are public and read-only. Section data does not include seat availability.

---

Built and hosted by [GWMods](https://gwmod.gwmods.workers.dev), a free, unofficial timetable planner and course browser for GW students.
