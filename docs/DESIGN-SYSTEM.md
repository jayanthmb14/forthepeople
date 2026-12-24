# Design system v6 "Organised"

One idea: **a citizen finds one answer without reading the rest.**
Page order and devices: `LAYOUT.md`. Topics and groups: `MODULE-MAP.md`.
Words in three languages: `I18N.md`.

## 1. Rules

- White cards on a light grey page, one thin border, 12 px corners, no
  shadow at rest. No gradients, patterns, tinted boxes, coloured edges,
  watermarks or drawings.
- Text is dark or grey. **Blue means "you can press this"** and is the one
  chart colour. Green, amber and red are for status only, always with a word.
  A party colour is a small dot beside the party's name.
- One line-icon set (Lucide), only where an icon helps find something. No
  emoji in menus or titles.
- Nothing moves by itself: no entry animation, no count-up, no growing bars.
  Hover changes a colour in 120 ms.
- No fact twice on one page. A date or a source appears once.
- Nothing to show means nothing drawn: no "—", no zero that stands for "not
  known", no empty chart. One sentence says the data is missing and links to
  the official source.
- Only verified figures, each with its date and source.

## 2. Tokens (`src/app/globals.css`)

Use the tokens; no hex in components.

| For | Token |
|---|---|
| Page, card, quiet fill | `--ftp-bg`, `--ftp-surface`, `--ftp-surface-2` |
| Thin border (cards, lines) | `--ftp-border`, `--ftp-border-strong` |
| Border of a button, chip or field (3:1) | `--ftp-border-control` |
| Text, second text | `--ftp-text`, `--ftp-text-2` |
| Pressable, chart | `--ftp-brand`, `--ftp-brand-deep` (hover) |
| Status words | `--ftp-live-text`, `--ftp-warn`, `--ftp-danger` |
| Corners | `--ftp-radius-tile` (12 px), `--ftp-radius-pill` |
| Page width | `--ftp-page-max` (1120 px) |

### Text sizes

Five sizes, nothing smaller than 13 px.

| Token | Class | For |
|---|---|---|
| `--ftp-fs-28` | `.ftp-h1`, `.ftp-stat-value` | page title, key figure (20 px figures on a phone) |
| `--ftp-fs-20` | `.ftp-h2` | section title |
| `--ftp-fs-16` | `.ftp-title` | card title, headline, the answer |
| `--ftp-fs-14` | `.ftp-body` | text, tables, buttons |
| `--ftp-fs-13` | `.ftp-label` | labels, units, dates, sources |

Lines of text stop at 72 characters (`.ftp-prose`).

The `.ftp-hue-*` classes and the old radius and shadow tokens stay only
because older pages read them. Do not use them in new work.

## 3. Components

All in `src/components/district/`. Older props such as `emoji`, `icon`,
`tinted` or `accent` are still accepted and draw nothing.

| Component | File | For |
|---|---|---|
| `ModulePage` | `ui.tsx` | width and side space of a topic page |
| `PageHeader` | `ui.tsx` | title, `description` (one sentence), one line with date, source and age |
| `StatStrip`, `StatTile` | `ui.tsx` | up to four key figures; a tile without a figure is not drawn |
| `Section`, `Card`, `CardGrid` | `ui.tsx` | a titled part; a white box; boxes in columns |
| `useShowAll`, `ShowAllButton` | `ui.tsx` | first rows of a list, then "Show all N" |
| `DataTable` | `ui.tsx` | a table; on a phone it scrolls sideways in its own box |
| `Chips`, `ToolbarButton`, `PrimaryButton`, `Toolbar` | `ui.tsx` | filters and buttons; one primary button per view |
| `Pill`, `SourcePill`, `AsOfText` | `ui.tsx` | a status word; a source link; a date |
| `Rows`, `Row`, `PhoneRow`, `RowFold` | `../services-2/rows.tsx` | every list of people, places, projects or numbers: name, one grey line, one short value; the whole row is the link |
| `EmptyState`, `ErrorBlock`, `LoadingShell` | `ui.tsx` | no data, failed, loading |
| `Explainer` | `visuals.tsx` | the answer in one or two sentences; the general `description` of the page is then hidden |
| `ChartCard` | `visuals.tsx` | the frame of every chart; with `onCsv`, a CSV button under its table view (`downloadCSV` in `src/lib/csv.ts`) |
| `SectionTabs` | `../common/SectionTabs.tsx` | the one sticky bar under the header: sibling pages, or the sections of a long page (India, About) |
| `Pictogram`, `Gauge`, `CountdownBar`, `HowItWorks` | `visuals.tsx` | a share, a per cent, a wait, numbered steps |
| `ReadingAge`, `PageActions` | `page-kit.tsx` | age of a reading; CSV, Share, Compare |
| `ShareButton` | `ShareButton.tsx` | the one Share button: phone share sheet, or copies the link; its text is the page's answer with its date |
| `CalmNote`, `StaleNote`, `ListCard`, `CardButton`, `SearchBox`, `ThenNowBars` | `calm-parts.tsx` | notes, cards that open a sheet, search |
| `DetailSheet`, `DetailList` | `DetailSheet.tsx` | everything about one item, without leaving the page |
| `NewsList` | `../news/NewsList.tsx` | every list of headlines; 8 first, then "Show all N" |
| `TimeLines`, `PairBars` | `drawings/` | the drawings inside a `ChartCard`; the chart library loads after the page works |
| `CategoryGlyph`, `GlyphBarList` | `../graphics/` | a line icon per category; a ranked list |

Shared classes, for plain HTML: `ftp-fold` with `ftp-fold-body` on a
`<details>` (every "open for more"), `ftp-link` (a link on its own line),
`ftp-page-header`, `-title`, `-desc`, `-meta` and `-back` where `PageHeader`
cannot be used (India pages, error screens).

The end of a topic page is always in this order: buttons (CSV, Share,
Compare) → "See also" → "How we know this" (closed) → "Report a problem". The
shell draws the last three.

A long list:

```tsx
const offices = useShowAll(rows);      // 6 first; pass a second number to change it
<ul>{offices.rows.map(…)}</ul>
{offices.button}
```

## 4. Charts

- Every chart sits in `ChartCard`, with `simple` (the takeaway in one
  sentence), `units` and `table`. `table` feeds the "Table view" button and
  the text version for screen readers, so a chart without it is unfinished.
- `ChartCard` names each Recharts drawing by its title and describes it by
  the takeaway. Links and text beside the drawing stay readable. For a Recharts tree written directly inside it, it also turns off
  the entry animation and the extra keyboard stop. A chart in its own
  component must set `isAnimationActive={false}` on the series and
  `accessibilityLayer={false}` on the chart.
- Only `drawings/` imports `recharts` (163 KB): it loads after the page works,
  in a box of the right height. A new kind of chart is a new file there.
- One series is blue: `url(#ftpHueFill)` with `<ChartGradients />` inside the
  chart. A comparison series is grey: `url(#ftpMutedFill)`. Name both in
  `legend`.
- Axis text is `CHART_AXIS`; the tooltip is `chartTooltipStyle`.
- Fewer than three values read better as figures or a list.

## 5. Old data

`PageHeader` says the date of the data once. Past the topic's limit
(`freshness` in `src/lib/constants/sidebar-modules.ts`) the same line says in
words how old it is. "How we know this" at the end of the page lists sources,
checks and limits; pages do not repeat it.

## 6. Accessible to everyone (WCAG 2.2 AA)

- Text contrast 4.5:1, controls and chart shapes 3:1.
- Targets are 44 px on touch (`.ftp-btn`, `.ftp-chip`, `.ftp-input` do this).
- One `h1`; no heading level is skipped. `Section` gives an `h2`, and a
  `ChartCard` inside it an `h3`.
- Focus is always visible and never under the sticky bars.
- Works at 320 px, at 200 % zoom, by keyboard, and with reduced motion.
- A link inside a sentence is underlined. Status is never colour alone.
- Text in another language than the page carries `lang`.

## 7. Before you ship a page

1. Can a visitor read the answer without scrolling on a phone?
2. Is each fact there once, with its date and source?
3. Does every chart have a takeaway and a table?
4. Does it work in English, Hindi and Kannada, at 1440 and 390 px?
5. `tests/design-tokens.test.ts` and `tests/kit-logic.test.ts` pass.
