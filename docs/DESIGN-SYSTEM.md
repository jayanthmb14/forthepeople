# Design system v8 "Hybrid, easier to read"

One idea: **see what a block is about before you read it, then find one
answer without reading the rest.** Icons, colours and small pictures say what;
a fixed page order says where. Page order and devices: `LAYOUT.md`. Topics,
emoji and colours: `MODULE-MAP.md`. Words in three languages: `I18N.md`.

A page made from checked facts (`src/components/facts/parts.tsx`; example:
the `groundwater` topic) has this order: the answer in simple words, one
picture beside the comparison with the state and India, why it matters,
questions to ask and whom, one next step, sources and limits. Say "24 of every
100", then compare. Vary the picture with the fact. How to add facts:
`RUNBOOKS/facts-files.md`.

## 1. Rules

- White cards on a light grey page, one thin border, 12 px corners, no shadow.
  No gradients, washes, patterns or waves.
- **Every topic has one emoji and one colour, the same everywhere.** Colour is
  10 to 20 % of a screen: icon chips, key figures, a 2 px line on top of a
  picture card, a 3 px line at the left of the page header and "In simple
  words", bars and charts, the open menu entry.
- Emoji mark topics only: never in a sentence or a section heading. Small line
  icons (Lucide) mark figures and rows.
- **Blue is for buttons and plain links.** Green, amber and red are for a
  status, always with an icon and a word. A party colour is a small dot.
- Draw a picture only where it is easier than words: a dam as a tank, a share
  as a ring, people as cards with initials, a comparison as bars.
- Nothing moves by itself: no entry animation, no count-up. Hover changes a
  colour in 120 ms.
- No fact twice, except the main figure: once in "In simple words" and once in
  the picture. A date or a source appears once.
- Nothing to show means nothing drawn: no "—", no zero for "not known", no
  empty chart. One sentence says so and links to the official source.
- Only verified figures, each with its date and source. No grades, no photos
  of people, no government emblems.

## 2. Tokens (`src/app/globals.css`)

Use the tokens; no hex in components.

| For | Token |
|---|---|
| Page, card, quiet fill | `--ftp-bg`, `--ftp-surface`, `--ftp-surface-2` |
| Thin border; border of a button, chip or field (3:1) | `--ftp-border`; `--ftp-border-control` |
| Text, second text | `--ftp-text`, `--ftp-text-2` |
| Buttons, links | `--ftp-brand`, `--ftp-brand-deep` (hover) |
| Status words | `--ftp-live-text`, `--ftp-warn-text`, `--ftp-danger`, each on its `-tint` |
| Corners, page width | `--ftp-radius-tile`, `--ftp-radius-pill`, `--ftp-page-max` |

**The topic colour** is four tokens, set by a class (`hueClass("water")` in
`src/lib/design/hues.ts`). `ModulePage`, `PageHeader`, `PictureCard` and
`DetailSheet` set it for you.

| Token | For |
|---|---|
| `--hue` | bars, chart fills, icons, edges |
| `--hue-deep` | figures and words in colour |
| `--hue-pop` | the rest of a ring, water, the lighter bar; never text |
| `--hue-tint` | behind an icon, the chosen chip |

Text sizes: 28 (`.ftp-h1`, `.ftp-stat-value`), 20 (`.ftp-h2`), 16
(`.ftp-title`), 14 (`.ftp-body`) and 13 px (`.ftp-label`). Nothing smaller.
Lines of text stop at 72 characters (`.ftp-prose`).

Classes for plain HTML: `ftp-edge-top`, `ftp-edge-left` (with `ftp-card`),
`ftp-icon-chip`, `ftp-initials`, `ftp-more` ("View all"), `ftp-fact` (a small
chip), `ftp-link`, and `ftp-fold` with `ftp-fold-body` on a `<details>`.

## 3. Components

In `src/components/district/` unless a path is given.

| Component | File | For |
|---|---|---|
| `ModulePage`, `PageHeader` | `ui.tsx` | the frame; the header card: emoji, title, line, date and source |
| `SimpleWords` | `ui.tsx` | "In simple words". `PageHeader` draws it from `description`; figures become bold, dates and years do not |
| `StatStrip`, `StatTile` | `ui.tsx` | up to four figures: `icon`, `label`, `value`, `unit`, `sub`. All tiles of a row have an icon, or none |
| `PictureCard` | `ui.tsx` | coloured top line, icon, title, "View all", then one picture: `topic`, `title`, `href` |
| `PersonCard`, `Initials` | `ui.tsx` | one person: `role`, `name`, `line`, `onOpen` or `href` |
| `IconChip`, `MoreLink` | `ui.tsx` | a small icon on a tile; "View all →" |
| `Pill` | `ui.tsx` | a status or tag; `live`, `warn`, `danger` bring their icon, `brand` is the topic colour |
| `Section`, `Card`, `CardGrid`, `useShowAll`, `DataTable` | `ui.tsx` | a titled part, a box, boxes in columns, first rows then "Show all N", a table |
| `Chips`, `ToolbarButton`, `PrimaryButton`, `SourcePill`, `AsOfText` | `ui.tsx` | filters, buttons (one primary per view), a source link, a date |
| `EmptyState`, `ErrorBlock`, `LoadingShell` | `ui.tsx` | no data, failed, loading |
| `Ring` | `visuals.tsx` | a share: `pct`, `label`, `beside` for the text at its side |
| `CompareBars` | `visuals.tsx` | two or more values: `rows=[{ label, value, text }]` |
| `WaterTank`, `Pictogram`, `WeatherGlyph` | `visuals.tsx` | a dam, "8 of every 10", the sky |
| `ChartCard`, `HowItWorks`, `CountdownBar` | `visuals.tsx` | the frame of every chart, numbered steps (white cards on a page, plain inside a card or sheet), a wait |
| `Pair`, `ClassRoom`, `Stairs` | `services-1/pictures.tsx` | two bars side by side, one teacher and N students, levels of care |
| `ThenNowBars`, `CalmNote`, `CardButton`, `ListCard` | `calm-parts.tsx` | then and now, a note, cards that open a sheet |
| `DetailSheet`, `DetailList` | `DetailSheet.tsx` | everything about one item; `icon`, or `media={<Initials …/>}` for a person |
| `Rows`, `Row`, `PhoneRow`, `RowFold` | `../services-2/rows.tsx` | lists; `media={<IconChip …/>}` before the name, `aside` for one short value |
| `NewsList` | `../news/NewsList.tsx` | headlines; `pick: newsStoryGlyph(story)` where topics are mixed |
| `GlyphBarList`, `CategoryGlyph`, `GlyphChips` | `../graphics/` | a ranked list with pictures, one picture per category, filters |
| `TimeLines`, `PairBars` | `drawings/` | drawings inside a `ChartCard`; the chart library loads late |
| `PageActions`, `ShareButton`, `SectionTabs` | `page-kit.tsx`, `ShareButton.tsx`, `../common/` | CSV, Share, Compare; the tab bar |

Props such as `tinted`, `countUp` or `accent` from older pages are accepted
and draw nothing.

## 4. Charts

- Every chart sits in `ChartCard`, with `simple` (the takeaway in one
  sentence), `units` and `table`. `table` feeds "Table view" and the text for
  screen readers; a chart without it is unfinished.
- Only `drawings/` imports `recharts` (163 KB). A new kind of chart is a new
  file there. In a chart component set `isAnimationActive={false}` on the
  series and `accessibilityLayer={false}` on the chart.
- The series is `var(--hue)`, what it is compared with is grey. Two lines also
  differ in dash. Name both in `legend`.
- Fewer than three values: `CompareBars`, `Ring` or figures.

## 5. Old data

Past the limit of the topic (`freshness` in
`src/lib/constants/sidebar-modules.ts`, or `maxAgeDays` of the page) an amber
chip in the header says how old the data is. No other banner. "How we know
this" at the end of the page lists sources, checks and limits.

## 6. Accessible to everyone (WCAG 2.2 AA)

- Text contrast 4.5:1, controls and chart shapes 3:1. Meaning is never colour
  alone, and never an icon alone: the words stand beside it.
- Emoji, chips, initials and drawings are hidden from screen readers when the
  words beside them say the same.
- Targets are 44 px on touch. Focus is always visible, also under sticky bars.
- One `h1`, no heading level skipped. Works at 320 px, at 200 % zoom, by
  keyboard and with reduced motion.
- Text in another language than the page carries `lang`.

## 7. Before you ship a page

1. Can a child say what each block is about from its icon and colour?
2. Can a visitor read the answer without scrolling on a phone?
3. Is each fact there once, with its date and source?
4. Does it work in English, Hindi and Kannada, at 1440, 1024 and 390 px?
5. `tests/design-tokens.test.ts` and `tests/kit-logic.test.ts` pass.
