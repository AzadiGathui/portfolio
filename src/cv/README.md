# The CV's entries

Every `.md` file in this folder is part of /resume/. The page builds itself
from them, so **to change the CV, edit these files**. You don't need to
touch `src/pages/resume.njk`. This folder publishes no pages of its own
(`cv.json` sees to that), and this README is not an entry.

The file name is the entry's id: `jireh.md` is `/resume/#jireh`. Rename
a file and links to it change too.

## Cards and rows

Every card answers two questions, always in the same place:

- **Left, the card: who was I, where, when.** Two lines, one square: your
  role ("UX researcher"), then where and when ("Jireh Health · 2025–2026";
  without an `org`, the `type`: "Freelance · 2020–2024").
- **Right, the rows: what did I make.** One row per *deliverable*, each one
  square tall: one picture, its name (`title`) and, only if it has a case
  study (`link`), an arrow. That whole row is the link. Rows show no years
  on screen (they are on the left); the PDF prints a row's year when it
  differs from the card's.

Nothing on screen opens or folds. The longer story (`about`, roles, skills
and tools, the Markdown text) is printed in the "Save as PDF" CV only. A
card with no rows (Education) shows its details on screen too.

Write in sentence case ("UX researcher", "User research"). Write tools as
their makers do: U-Net, GeoPandas, iOS, MUI, scikit-learn. The page shows
them exactly as written.

So a card's file describes the job, and each row's file one thing you
made in it. **A job gets one row per role**: one, unless you changed role
there (Leja, where you were promoted, has two). A card of projects gets one
row per project.

| You want…                             | Do this |
|---------------------------------------|---------|
| A job (Jireh)                         | A card file (`title` is your role) and one row file, `parent: jireh`, named for what you made. |
| A promotion at one org (Leja)         | Put the roles in the card's `roles:` list (newest first) instead of `title`, and give each role its own row (newest first, with its dates). |
| A set of projects (Data science, under Education) | A card file, and one file per project. |
| Many small jobs (Freelance)           | A card file with `rollup: true`, and one file per deliverable. Name it for what it was *and* who it was for ("UNFCCC Champions position paper"); `org` is the client. Projects for the same client stay together. |

Headings: your name is the page's `h1`; Experience and
Education are `h2`; each card's role is an `h3`; each row an `h4`.

Cards are listed by when they ended (current ones first); one dated by a
year alone counts as ending that December. Rows are listed
newest first; two that start in the same month (or rows without dates) are
ordered by `order:` (lower first). **A row without dates shows its card's
years**, except in a roll-up, where each project needs its own.

**Name each row for what you did**, starting with a verb or the
discipline: "Built a satellite land-cover change monitor", "UI/UX design for
CarNayo's driver and passenger apps", "Laid out the 300-page Kenya Energy
Atlas for SID". Aim for two lines (about 75 characters): longer shows in
full, but makes its row taller. Outcomes and numbers go in the text below it (printed).

**The picture** is one per row, made for its slot: wide, short and small, so
a whole mockup shrunk into it can't be read. `scripts/cv-thumbs.py` builds
each one from the project's artwork (on its own colour, with the same margin
left, top and right, running off the bottom) into `src/assets/images/resume/thumbs/`. For a new
row, add a recipe there, run `python scripts/cv-thumbs.py` (needs Pillow)
and set `thumb:`. Without `thumb`, the first of `images` is cropped to fit;
a row with no image shows an empty frame.

**On the grid.** Everything lines up with the mat's squares by itself:
lines, frames, buttons and blocks of text are rounded up to whole squares.
Nothing in these files needs adjusting for it.

## The fields

```yaml
---
# A card (a job)
type: Full-time               # the small label above the title (Freelance, Volunteer…)
title: UX researcher          # your role (or `roles:` for several, below)
roles:                        # several roles at one org, newest first
  - { title: Lead product designer, start: 2022-11, end: 2025-04 }
  - { title: Design associate, start: 2022-02, end: 2022-10 }
org: Jireh Health             # who it was for: the line under the role reads "Jireh Health · 2025–2026"
short: Jireh                  # optional: a shorter name, used to group a roll-up's rows
start: 2025-04                # YYYY-MM
end: 2026-09                  # YYYY-MM, or `present`; leave out for one month
about: One line on the job or the product.      # optional (printed)
tags: [User research, Prototyping]              # optional (printed)
section: education            # optional: put the card under Education instead
rollup: true                  # optional: a card of many small jobs
---

---
# A row (a deliverable)
parent: jireh                 # the card's file name
title: "Research and UI/UX design for a healthcare-financing web app"   # what you did: aim for two lines
start: 2025-04                # optional: else the card's years
end: 2026-09
link: /projects/jireh-health/ # optional: its case study (adds the arrow)
thumb: /assets/images/resume/thumbs/jireh-app.jpg   # the row's picture (above)
tags: [Figma]                 # optional
images:                       # optional; the first is the picture unless `thumb` is set
  - { src: /assets/images/resume/jireh/jireh-phone-1.png, phone: true, alt: "What the image shows" }
---
Worked from PM-defined acceptance criteria through to engineering handoff.

- Redesigned signup, cutting median signup time from 5.2 to 2.1 mins (−59%).
```

Below the `---` lines, write ordinary Markdown: a paragraph, `- bullets`,
two-space indented `- sub-bullets`, and `[links](https://…)`.

The dates are written once, and the page works the rest out from them:
"2025–2026", "Apr ’25 – Sep ’26" for screen readers, and how long (printed).

- **Quotes.** Put a value in `"double quotes"` if it contains a colon
  (`alt: "Karura Forest: reference map"`). Apostrophes are fine inside them.
- **`phone: true`** puts a screenshot in the phone mockup.
- **To hide an entry** without deleting it, add `published: false`. The
  Education section shows only if it has an entry that isn't hidden.

## On paper

"Save as PDF" (and printing) uses `src/assets/css/cv-print.css`: black on
white, no images, the full story under each row, case-study links printed
as addresses.

## Motion

Sections fade in as they scroll into view, and pages slide like sheets of
paper being swapped on the mat. All of it is in `src/assets/css/style.css`
(search "Motion"), and none of it happens for visitors who've asked their
device for reduced motion.
