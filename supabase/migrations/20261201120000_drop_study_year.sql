-- Nav/UX Phase 1: stop collecting the year of degree ("Curso"). Path never segments by year of
-- degree (AGENTS.md fixed rules), so the column has no use and is minimum-data noise (rule 5).
-- Destructive on purpose and approved by the owner: only test data exists. The check constraint
-- on the column goes with it. No policy, grant, function or index refers to the column (profiles
-- grants are table-level), so nothing else needs to change.
alter table public.profiles drop column study_year;
