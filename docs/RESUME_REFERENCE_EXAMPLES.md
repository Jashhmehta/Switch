# Resume reference examples

Few-shot material for resume generation. These are drawn from five resumes that
were written by hand for real applications, reviewed by Jash, and corrected
against his feedback. They are the quality bar.

**Embed these in the generation prompt as worked examples.** A model shown two
real examples of the same person re-angled for different roles produces far
better output than one given rules alone.

---

## What makes these good, and what the model must copy

### 1. Same facts, different angle. Never different facts.

All three examples below describe the **same job** at Saint-Gobain. Nothing is
added or removed between them. What changes is which true aspect leads:

| Target role | What leads |
|---|---|
| Business Analyst | Requirement elicitation, documentation, stakeholder sign-off |
| Technical Business Analyst | The same, plus explicit technical depth as a differentiator |
| Solution Engineer | Proof of concept, solution architecture, tailored demos |

If a generated resume contains a fact that is not in the profile or the career
context, it is wrong, regardless of how well it fits the job description.

### 2. The headline mirrors the job title, the designation never changes

The top line is a **positioning line**, not a job title:
`Business Analyst | Technical Business Analyst`

The employment entry underneath keeps the real designation, **Associate Software
Engineer**, exactly as the profile states it. These are two different fields and
the model must not confuse them.

### 3. The summary states the bridge, then proves it

Every strong version of this resume opens the same way: he sits between
non-technical business users and the engineers who build for them. Then one
concrete proof. Never "passionate about technology".

### 4. The client is named when the domain matches

`Client: Higgins Grinding Technology Center, Norton | Saint-Gobain Abrasives`
appears for industrial and manufacturing targets. `Client: TransUnion, US credit
bureau` leads for financial services targets. Both are true; which one surfaces
depends on the job description.

### 5. Skills are grouped, and the first group matches the target

For a BA role the first group is **Business Analysis**. For a Solution Engineer
role it is **Solutions Engineering**. The technical group follows. A single flat
list of skills reads as a developer resume whatever the heading says.

---

## Example 1 — Business Analyst (Johnson Controls)

**Job description signals:** requirement gathering, business process analysis,
stakeholder management, functional specifications, no heavy tooling mandate.

**Headline:** `Business Analyst | Technical Business Analyst`

**Summary:**
> Business Analyst with 3+ years acting as the bridge between business
> stakeholders and the development team on enterprise web application projects.
> Runs requirement elicitation workshops with non-technical users, analyses the
> existing business process, and documents the business and functional
> requirements the delivery team builds from. Conducts stakeholder
> demonstrations and walkthroughs, and owns scope through to sign-off.

**Skills, first group:**
> **Business Analysis:** Requirement Gathering, Requirement Elicitation
> Workshops, Business and Functional Requirements, Business Process Analysis,
> Process Improvement, Solution Definition, Scope Definition and Control

**Experience bullets, Saint-Gobain:**
- Act as the bridge between the client's business team and the development team. The business users have no technical background, so every requirement has to be drawn out, challenged and written down in language both sides accept.
- Run the requirement elicitation sessions directly with those stakeholders, analyse how their current process actually works, and document the business and functional requirements the team delivers against.
- Built the proof of concept that secured business sign off, then defined the solution and delivered the web application using Angular 18, NestJS, GraphQL and SQL Server.
- Analysed the client's manual data entry process and specified the improvement: an ingestion capability that replaced it.
- Push back on out-of-scope requests, explain the trade off, and record the decision in minutes of meeting issued to stakeholders.
- Conduct stakeholder demonstrations and walkthroughs of delivered features, run client training workshops, and write the user documentation that lets the client configure their own templates unaided.
- Handle client queries, defects and escalations through to resolution, and produce monthly status reports for stakeholders.

**Experience bullets, TCS:**
- Gathered requirements from the Product Owner, ran the requirement analysis, and produced the minutes of meeting.
- Demonstrated each release to stakeholders, owned functional testing and UAT alongside development.

**Experience bullets, Simple Logic:**
- First point of contact for the client's business users. Qualified incoming queries, established the business need behind each one, and passed structured requirements to the development team.
- Managed requirement changes end to end, from the first client conversation through to delivery.

---

## Example 2 — Technical Business Analyst (Endava)

**Job description signals:** BA who can talk to engineers, REST APIs, SQL,
As-Is / To-Be analysis, functional specifications.

**Headline:** `Technical Business Analyst | Business Analyst`

**Summary:**
> Business-facing engineer with 3+ years acting as the requirements owner
> between a non-technical client team and the engineers who build for them. Runs
> requirements elicitation sessions, performs business process analysis on how
> the client works today, defines the target solution, and reports status to
> stakeholders monthly. Technical enough to sit with engineering directly: REST
> APIs, GraphQL, SQL.

**Skills, first group:**
> **Business Analysis:** Requirements Elicitation, Business Process Analysis,
> As-Is / To-Be Analysis, Solution Definition, Functional Specifications, Scope
> Definition and Control

**Note the difference from Example 1.** Same job, same facts. The phrasing moves
to the job description's vocabulary (*requirements elicitation* rather than
*requirement gathering*, *As-Is / To-Be* because the JD used it), and the
technical line is promoted into the summary because this JD asked for it.

---

## Example 3 — Solution Engineer (DevRev)

**Job description signals:** technical discovery, proof of concept, demos,
solution architecture, industrial or enterprise customers.

**Headline:** `Solutions Engineer | Technical Consultant`

**Summary opening:**
> Took a Saint-Gobain Abrasives R&D grinding-test operation from spreadsheets to
> a working platform: ran the discovery with non-technical stakeholders, built
> the proof of concept that won buy-in, designed the architecture, and shipped
> the data ingestion pipeline.

**Skills, first group:**
> **Solutions Engineering:** Solution Design, Solution Architecture, Technical
> Discovery, Requirement Gathering, Proof of Concept (POC), Tailored Product
> Demos, Solution Walkthroughs, Technical Advisory

**Experience bullets, Saint-Gobain:**
- Technical advisor and main point of contact for the client's business team at an industrial R&D test facility.
- Built the initial proof of concept that secured client buy-in, then designed the solution architecture and delivered the application end to end with Angular 18, NestJS, GraphQL/Apollo and SQL Server in an NX monorepo.
- Delivered tailored demos and training sessions for the client team and wrote the enablement documentation that let them configure their own test templates without coming back to the delivery team.
- Evaluated competing reporting and charting technologies against the client's requirements and presented a recommendation management adopted.

---

## Rules the generated JSON must satisfy

These are checkable in code. Validate the model's output before rendering and
surface any violation in the warnings array rather than silently shipping it.

| # | Rule | How to check |
|---|---|---|
| 1 | No em dash anywhere | Reject on U+2014 in any string |
| 2 | Designation unchanged | Every `experience[].title` must exactly match an `employment.title` from the profile |
| 3 | Companies unchanged | Every `experience[].company` must match an `employment.company` |
| 4 | Dates unchanged | Every date must match the profile's dates |
| 5 | No invented skills | Every item in `skills[].items` must appear in the profile skills, the career context, or the employment descriptions. Flag anything else by name |
| 6 | No invented numbers | Any digit-bearing claim not present in the profile or context gets flagged |
| 7 | Banned claims | Reject any of: "Business Analyst" or "Solution Engineer" as a held title, RFP, RFI, bid, tender, BRD, FRD, CBAP, ECBA, PMI-PBA, Scrum Master, AWS Certified, MBA |
| 8 | Bullet length | 1 to 2 lines each; flag anything over 320 characters |
| 9 | Summary length | 3 to 5 sentences |

Rule 5 and rule 7 are the ones that matter most. They are the mechanical form of
*never add anything extra just to match the keywords*.

If a rule fails, retry once with the violations appended to the prompt. If the
retry also fails, render anyway but show the violations prominently in the
coverage panel, so Jash sees what to fix by hand rather than discovering it
after sending.

---

## ATS layout, which is the renderer's job and not the model's

The model never decides layout. The PDF renderer enforces:

- No tables anywhere. Each role is three stacked lines: title, then company and
  location, then the date range
- Single column, linear reading order
- Real text, never an image
- Section headings exactly: Experience, Education, Skills, Certifications
- Dates as `Mon YYYY - Mon YYYY`, `Present` for current
- Contact details as plain text lines at the top of the body, never in a PDF
  header or footer

These came from a real failure: an earlier version used tables and company
autofill parsers could not read it.
