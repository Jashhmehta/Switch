# Archived: `profile.honest_gaps`

These twelve lines were the only copy of the "never claim" list. They lived in
`profile.honest_gaps` (text[]), which the `phase2_profile_tables` migration drops
on 2026-11-29. Read out of the live database and recorded verbatim here before
the drop, so nothing was lost.

They are **not** seeded into `career_context`; that content is seeded separately.
Paste them into the career context editor if that is where they belong.

- No prior pre-sales or solution engineer job title
- No RFP, RFI or bid management experience
- No Business Analyst job title
- No formal Agile or Scrum methodology experience
- No BRD or FRD authorship under those names
- No Salesforce, ServiceNow or SAP platform certification
- No AWS certification
- No Docker or Kubernetes
- No Figma or wireframing tools
- No Power BI or Tableau depth
- No MBA
- No BFSI, insurance or healthcare domain specialisation

Six are already encoded in the NEVER block of
`src/app/features/resume/generation-rules.ts`. These six are not, and exist
nowhere else in the codebase:

- No formal Agile or Scrum methodology experience
- No Docker or Kubernetes
- No Figma or wireframing tools
- No Power BI or Tableau depth
- No MBA
- No BFSI, insurance or healthcare domain specialisation

For the record, `profile.years_experience` held `3.5` at the same moment. It is
dropped on purpose; experience is computed from `employment` rows from now on.
