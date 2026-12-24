# Layout

## The frame

1. **Header, 56 px:** logo, one place switcher (state, district, taluk),
   search, language, menu.
2. **Tab bar, 48 px, sticky** (`src/components/common/SectionTabs.tsx`): the
   six groups of a district and "All topics". It scrolls sideways on a phone.
   Under it, a quiet row shows the topics of the open group.

There is no third bar and no side menu. Content is centred, at most 1120 px.
"Independent. Not a government website." stands under the title on the home,
district and India pages, and in every footer.

| Device | Width | Side space | Key figures | Cards |
|---|---|---|---|---|
| Phone | under 640 px | 16 px | 2 per row | 1 per row |
| Tablet | 640–1023 px | 16 px, 24 px from 768 px | 2 per row | 2 per row |
| Laptop, PC | 1024 px and up | centred, 1120 px | 4 per row | 3 per row, charts 2 |

## A topic page, in this order

1. **Title, the answer in one sentence, then one line** with the date of the
   data and the source link (`PageHeader`).
2. **Up to four key figures** (`StatStrip`): label, value with unit, year.
3. **The main list or table.** The first 5 to 8 rows, then "Show all N"
   (`useShowAll`). Pressing a row opens `DetailSheet`.
4. **Charts** (`ChartCard`), one colour, each with a takeaway and a table.
5. **"How we know this"**, closed: source, checks, limits. The district
   layout adds it, with the report link after it.

If there is no data: the title, one sentence that says so, and a link to the
official source. Nothing else.

## Rules

- Wrap the page in `<ModulePage>`. Use `className="ftp-grid"` for cards and
  change the smallest width with `--ftp-grid-min`; never a fixed number of
  columns on a phone.
- On a phone show a wide table as cards or a two-column list. `DataTable`
  does not do this: it scrolls sideways in its own box.
- Nothing scrolls sideways at 320 px. Touch targets are at least 44 px.
- A jump link must not land under the two bars: give the target
  `data-section` or an `id` on `<Section>`.
- Pages do not add their own "See also", sources list or disclaimer.
