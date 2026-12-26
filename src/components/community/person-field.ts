/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// The saved field of a famous person ("ARTS", "Sportsperson", "Cinema") as
// one of the translated fields in page_famous-personalities `fields`. The
// rows were typed at different times, so one field has several spellings.
// Returns null for a word we do not know: the page then leaves it out.

const FIELDS: Record<string, string> = {
  politician: "Politician",
  politics: "Politician",
  scientist: "Scientist",
  science: "Scientist",
  artist: "Artist",
  arts: "Artist",
  writer: "Writer",
  literature: "Writer",
  athlete: "Athlete",
  sports: "Athlete",
  sportsperson: "Athlete",
  activist: "Activist",
  social: "Activist",
  "social reformer": "Activist",
  business: "Business",
  entrepreneur: "Business",
  military: "Military",
  spiritual: "Spiritual",
  educator: "Educator",
  film: "Film",
  cinema: "Film",
  music: "Music",
  historical: "Historical",
  ruler: "Historical",
  "royalty / musician": "Historical",
  "royalty / statesman": "Historical",
};

export function personField(category: string | null | undefined): string | null {
  return FIELDS[(category ?? "").trim().toLowerCase()] ?? null;
}
