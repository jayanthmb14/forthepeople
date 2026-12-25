/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// What a story is about, read from its headline, for its picture and for the
// filter on the news page. The stored category is "general" for most stories
// and sometimes wrong, so the headline's own words speak first; then the
// category; then the module tag. Only a picture and a group: the story, its
// words and its place on the site are not touched. Pure, tested in
// tests/news-subject.test.ts.

export const NEWS_SUBJECTS = [
  "politics", "protest", "government", "crime", "accident", "courts", "weather", "water", "farming", "health",
  "education", "transport", "infrastructure", "business", "sport", "nature", "culture", "general",
] as const;
export type NewsSubject = (typeof NEWS_SUBJECTS)[number];

/** Checked in order: the first rule whose words appear wins. */
const RULES: Array<[NewsSubject, RegExp]> = [
  ["sport", /\b(championship|kabaddi|cricket|tournament|athletes?|cyclists?|marathon|sporting|medals|runs for fitness|yoga)\b/i],
  ["nature", /\b(elephants?|tigers?|leopards?|birds?|wildlife|forests?|saplings|trees? affected)\b/i],
  ["protest", /\b(protests?|protesting|bandh|dharna|hit streets|workers march)\b/i],
  ["weather", /\b(heatwave|fog|rains?|rainfall|monsoon|imd|flood(s|ing)?|cyclone|cold (wave|day)|thunderstorms?)\b/i],
  ["courts", /\b((high|supreme|sessions|consumer) court|hc|tribunal|bail)\b/i],
  ["crime", /\b(arrest(s|ed)?|two held|bust(s|ed)?|booked?|fraud|fake|extort(ion)?|murder(ed)?|robber(y|s)|theft|stolen|loot(ed)?|drugs?|illegal|smuggl\w+|scam|assault(ed)?|slaps|vandalis\w+|rape|seized|adulterat\w+|desecrated|celebratory firing|kills|stabbed|road rage|bomb threat|abuse|crime branch)\b/i],
  ["accident", /\b(accidents?|dies|killed|injured|crash(es|ed)?|collision|collides?|run over|drown(s|ed)?|electrocuted|derail\w*)\b/i],
  ["politics", /\b(bjp|congress|jd\(?s\)?|ncp(-sp)?|shiv sena|mns|navnirman sena|aap|samajwadi|rahul gandhi|akhilesh|delimitation|polls?|elections?|kumaraswamy(?! on))\b/i],
  ["health", /\b(hospitals?|cardiac|blood bank|diseases?|doctors?|clinics?|vaccin\w+|dengue|mtp)\b/i],
  ["education", /\b(schools?|colleges?|students?|teachers?|universit(y|ies)|convocation|exams?|graduates?)\b/i],
  ["transport", /\b(trains?|railways?|metro|bus(es)?(?! shelters)|airport|flights?|rakes|taxi|expressway toll|local (network|line)|rail)\b/i],
  ["farming", /\b(farmers?|crops?|milk price|paddy|mandi|cattle|sugarcane|sugar (unit|factory|mill)|harvest)\b/i],
  ["water", /\b(water security|dams?|mekedatu|cauvery|reservoirs?|irrigation|drinking water|backwaters)\b/i],
  ["infrastructure", /\b(expressway|highways?|roads?|bridges?|flyover|infrastructure|housing|skyline|under ?bridge|rub)\b/i],
  ["business", /\b(industr(y|ial|ies)|crore industrial|testing cent(re|er)s?|arai|gcc|compan(y|ies)|bond|investments?|market|silk|property growth)\b/i],
  ["culture", /\b(temples?|festivals?|fest|jayanti|rajyotsava|utsava?|sultan|weddings?|marries|awards?|honours?|literary|kannada|sahitya|palace|holiday|autobiography|concert|christmas|singer|flower show)\b/i],
  ["government", /\b(govt|government|bmc|municipal|corporation|officers?|deputy commissioner|dc|cm|chief minister|minister|cabinet|mla|yojana|schemes?|waste|garbage|postal|lokayukta|police)\b/i],
];

const OF_CATEGORY: Record<string, NewsSubject> = {
  politics: "politics", agriculture: "farming", farming: "farming", crime: "crime", health: "health", education: "education",
  infrastructure: "infrastructure", weather: "weather", accident: "accident", accidents: "accident", business: "business", economy: "business",
};

const OF_MODULE: Record<string, NewsSubject> = {
  leaders: "politics", leadership: "politics", elections: "politics", courts: "courts", police: "crime", weather: "weather", water: "water", jjm: "water",
  infrastructure: "infrastructure", housing: "infrastructure", transport: "transport", industries: "business", "sugar-factory": "business", schemes: "government",
  budget: "government", services: "government", offices: "government", "gram-panchayat": "government", education: "education", schools: "education",
  exams: "education", health: "health", crops: "farming", farm: "farming", soil: "farming",
};

export function newsSubject(story: { headline?: string | null; category?: string | null; targetModule?: string | null }): NewsSubject {
  const text = story.headline ?? "";
  for (const [subject, words] of RULES) if (words.test(text)) return subject;
  return OF_CATEGORY[(story.category ?? "").trim().toLowerCase()] ?? OF_MODULE[(story.targetModule ?? "").trim()] ?? "general";
}
