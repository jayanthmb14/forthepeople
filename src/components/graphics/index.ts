/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// One line icon per category: news topics, crime types, kinds of project,
// India topics. Design v6: icons take the colour of the text around them.
//
//    <CategoryGlyph pick={newsStoryGlyph(story)} size={20} />
//    <GlyphBarList rows={…} />   "how many of each kind"
//    <GlyphChips items={…} />    filter chips
//
// To add one: draw it in glyph-data.ts (24 × 24 grid), map the category
// words to it in category-map.ts and extend tests/category-glyph.test.ts.

export { GLYPHS, GLYPH_NAMES, glyphParts, type GlyphName, type GlyphPart, type GlyphTone } from "./glyph-data";
export {
  GLYPH_HUE,
  NEWS_TOPIC_GLYPH,
  MODULE_GLYPH,
  PROJECT_KIND_GLYPH,
  categoryGlyph,
  crimeGlyph,
  glyphPick,
  isGlyphName,
  moduleGlyph,
  newsStoryGlyph,
  newsTopicGlyph,
  projectKindGlyph,
  type GlyphDomain,
  type GlyphPick,
} from "./category-map";
export { CategoryGlyph, Glyph, glyphStroke } from "./CategoryGlyph";
export { GlyphChips, type GlyphChipItem } from "./GlyphChips";
export { GlyphBarList, type GlyphBarRow } from "./GlyphBarList";
export { GlyphEmptyState } from "./GlyphEmptyState";
