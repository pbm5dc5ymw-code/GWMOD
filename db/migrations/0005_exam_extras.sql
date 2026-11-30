-- GW schedules final exams per lecture section, so one row per course can't
-- hold everything. extras is JSON with any of:
--   venue    "FNGR 108", "See instructor" or "Varies by section"
--   varies   true when the course's sections sit at different times
--   sections { "<CRN>": { date, day, start_time, end_time, ... } }
-- NULL when there is nothing beyond the fixed columns.
ALTER TABLE exams ADD COLUMN extras TEXT;
