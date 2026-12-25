# Layout

## The frame

- **Header, 56 px, one bar:** logo, place switcher, "Explore India", search,
  language, "Vote on features", "Support", menu. What does not fit is in the
  menu: "Vote on features" below 1240 px, "Explore India" and "Support" below
  1024 px. The menu always has prices, compare, vote for a district and about.
- **One width for the whole page:** `--ftp-page-max` on `<html>` (1120 px;
  Explore India 1240 px; beside a side menu 1320 px). The footer and "Report a
  problem" use it too, and start beside the side menu (`--ftp-side-menu`).
- **Laptop and PC, from 1024 px, in a district:** a side menu, 232 px, sticky,
  with its own scroll. Six groups; each topic with its emoji and name. The
  open topic has a tinted background and a coloured edge, and is scrolled into
  view. The list fades out while there is more below. It folds to icons.
  No tab bar.
- **Phone and tablet:** a sticky tab bar with the six groups and "All". The
  topics of the open group are icon pills under it; they scroll away.
- **Explore India:** a sticky tab bar at every size.

Topics without data stand once, at the end, under "Not collected yet".
"Independent. Not a government website." stands on the home, district and
India pages and in every footer.

| Device | Width | Side space | Key figures | Cards |
|---|---|---|---|---|
| Phone | under 640 px | 16 px | 2 per row | 1 per row |
| Tablet | 640–1023 px | 16 px, 24 px from 768 px | 2 per row | 2 per row |
| Laptop, PC | 1024 px and up | content at most `--ftp-page-max` | 4 per row | 3 per row, charts 2 |

## A topic page, in this order

1. **Header card** (`PageHeader`): emoji, title, local name, one line about the
   page, date chip and source chip. Old data: an amber chip says how old.
2. **"In simple words"**: the answer in one to three short sentences, its
   figures in bold. Pass it to `PageHeader` as `description`.
3. **Up to four key figures** (`StatStrip`), each with an icon.
4. **One picture or chart**, only where it is easier than words.
5. **The list or cards.** The first 6, then "Show all N" (`useShowAll`).
   Pressing a row opens `DetailSheet`.
6. Buttons (CSV, Share, Compare), then "See also", **"How we know this"**
   (closed) and "Report a problem". The district layout draws the last three.

If there is no data: the header card, one sentence that says so, and a link to
the official source. Nothing else.

## Rules

- Wrap the page in `<ModulePage>`. Use `className="ftp-grid"` for cards and
  change the smallest width with `--ftp-grid-min`; never a fixed number of
  columns on a phone.
- `DataTable` scrolls sideways in its own box; on a phone prefer cards or
  rows. The page itself never scrolls sideways, down to 320 px.
- Touch targets are at least 44 px.
- A jump link must not land under a sticky bar: give the target `data-section`
  or an `id` on `<Section>`.
- Pages do not add their own "See also", sources list or disclaimer.
