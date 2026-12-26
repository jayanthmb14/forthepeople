# The checked facts files

Facts that change once a year or less live in the repository, not in the
database: `src/data/facts/*.json`, read through `src/lib/facts`. They feed 12
district topics, all 36 state pages, "Did you know?" and the quiz, and the
India topics Jobs and Schools (`src/lib/india/fact-rows.ts`). No collector
updates them: a person reads the official document **twice** and changes the
row. The reading notes are in the owner's Obsidian vault, notes 83 to 86.

The files are for the server only (about 700 KB). A page picks the few figures
it shows; a `"use client"` file may import types from `src/lib/facts`, never
values.

## What is inside, and when to look again

| File | Data (dataset id) | Source | Used by | Look again |
|---|---|---|---|---|
| `environment.json` | ground water 2025 (`groundwater-extraction-2025`) | Central Ground Water Board | groundwater | yearly, new assessment year |
| | forest 2023 (`forest-cover-2023`) | Forest Survey of India, ISFR | trees | every second year |
| | then and now (`heat-and-rain-since-1961`) | ERA5 via Open-Meteo | climate | each January, with the file below |
| `climate-years.json` | every year since 1960, ten districts | ERA5 via Open-Meteo | climate | each January, add the year that ended |
| `family.json` | homes, mothers, children (`nfhs5-*` districts, `nfhs6-*` states) | National Family Health Survey, IIPS | family-health, scorecard, states | when the NFHS-6 **district** sheets come out |
| | schools 2025-26 (`schools-with-*`, `school-dropout-secondary`, `pupils-per-teacher-secondary`) | UDISE+ | states, India | yearly |
| | road deaths and accidents 2024 (`road-*`) | Ministry of Road Transport | road-safety | yearly |
| `money.json` | jobs 2025 (`unemployment-rate`, `youth-*`, `worker-*`) | PLFS annual report, MoSPI | find-work, states, India | yearly, about March |
| | income per person (`income-per-person-*`) | Economic Surveys | income, states | yearly, February to July |
| | bank deposits and loans | state bankers' committees, RBI | income | each quarter if possible |
| | state budgets 2026-27 (`state-budget-2026-27`) | PRS | states | **ends 31 March 2027** |
| | what a district makes (`made-here`) | ODOP lists, GI list | made-here | yearly |
| | job portals (`where-to-look-for-work`) | the portals | find-work | open each link twice a year |
| `state.json` | holidays (`public-holidays-2027`) | state notifications, DoPT | holidays, states | **ends 31 December 2027**; lists for 2028 come out from about October 2027 |
| | governor, chief minister (`who-runs-the-state`) | Lok Bhavan and state portals | states | after every change of office |
| | seats, symbols, help links, Census 2011 | see each `source` | states | when a source changes |
| | protected monuments (`asi-protected-monuments`) | ASI | places | yearly |

Two things run out by themselves: the holidays and the state budgets. Their
names carry the year, so a search for the old id finds every place to change.

## To add a year

1. Download the document from the official site. Note the page, table and
   column of every figure.
2. Change the rows: `value`, `ref` (page, table, row), and `url` when a row
   comes from another file than the dataset. Then the dataset's `asOf`,
   `source`, and `caution` or `missing` when they changed.
3. Read every changed figure a second time from the document.
4. A place without a figure gets **no row** and a line in `missing`. Never
   write 0 or a guess. `level` is `district`, `state` or `india`; `slug` is
   ours, `area` is the name as printed.
5. When a year is part of the id or the words ("Holidays 2027",
   `INCOME_YEAR`), change it there too, in English, Hindi and Kannada. For the
   India topics also change `source` and `asOf` in `src/lib/india/fact-rows.ts`.
6. Do not compare two surveys as if they were one: NFHS-5 is for districts,
   NFHS-6 for states. Mumbai City and Mumbai Suburban are never added up.
7. Run:

   ```bash
   npx vitest run tests/facts.test.ts tests/state-facts.test.ts tests/fact-games.test.ts \
     tests/did-you-know.test.ts tests/holidays.test.ts tests/made-here.test.ts tests/india-fact-rows.test.ts
   npx tsc --noEmit
   ```

   `tests/facts.test.ts` holds a few printed figures on purpose. Update them
   with the new report.
