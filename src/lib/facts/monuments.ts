/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// The old places that the Archaeological Survey of India protects, ready for
// a page: a key for each name (its words are in page_places "names.*" and
// "localities.*") and what kind of building the name says it is, for its icon.
// Server only, like the facts themselves.
import { factRows, type FactLevel, type FactRow } from ".";

export const MONUMENTS_ID = "asi-protected-monuments";

export type PlaceKind = "temple" | "dome" | "cave" | "fort" | "gate" | "church" | "bridge" | "steps" | "building" | "site";

export interface OldPlace {
  key: string;
  kind: PlaceKind;
  /** Key of the locality that the list prints. */
  at: string;
}

/** Name as the list prints it → key and kind. Every name in the data must be here (tests/fact-games.test.ts). */
export const PLACE_KEYS: Record<string, [key: string, kind: PlaceKind]> = {
  "Jantar Mantar": ["jantar-mantar", "steps"],
  "Uggar Sain's Baoli": ["uggar-sain-baoli", "steps"],
  "Tomb of Safdarjang": ["safdarjang", "dome"],
  "Purana Qila (Inderpat)": ["purana-qila", "fort"],
  "Tomb of Sikandar Lodi": ["sikandar-lodi", "dome"],
  "Old Lodi Bridge": ["lodi-bridge", "bridge"],
  "Sher Shah's gate": ["sher-shah-gate", "gate"],
  "Khair-ul-Manazil": ["khair-ul-manazil", "building"],
  "Delhi fort or Lal Qila": ["red-fort", "fort"],
  "Humayun's tomb": ["humayun", "dome"],
  "The Qutb Archaeological area": ["qutb", "site"],
  "Tughlaqabad Fort": ["tughlaqabad", "fort"],
  "Iron Pillar": ["iron-pillar", "site"],
  "Old Dungeon Fort and Gates": ["bengaluru-fort", "fort"],
  "Tipu Sultan's Palace": ["tipu-palace", "building"],
  "Daria Daulat Bagh": ["daria-daulat", "building"],
  "Gumbaz containing tomb of Tipu Sultan": ["gumbaz", "dome"],
  "Sri Ranganathasvami Temple": ["ranganathaswamy", "temple"],
  "Colonel Bailey's Dungeon": ["bailey-dungeon", "gate"],
  "Jumma Masjid": ["jumma-masjid", "dome"],
  "Lakshminarayana Temple (Hosaholalu)": ["lakshminarayana", "temple"],
  "Narayanaswami Temple (Melkote)": ["narayanaswami", "temple"],
  "Panchakuta Basti": ["panchakuta-basti", "temple"],
  "Ancient Jaina Vestiges": ["jaina-aratipura", "site"],
  "Mallikarjuna Temple (Basaral)": ["mallikarjuna-basaral", "temple"],
  "Panchlingesvara Temple": ["panchalingeshwara", "temple"],
  "Lakshminarasimha Temple (Marehalli)": ["lakshminarasimha", "temple"],
  "Kesava Temple (Nagamangala)": ["kesava", "temple"],
  "Lakshminarayana Temple (Sindhaghatta)": ["lakshminarayana", "temple"],
  "Ancient Palace site": ["palace-site", "site"],
  "Obelisk Monuments and Fort walls near the Breach": ["obelisk-walls", "fort"],
  "Spot where Tipu's Body was found": ["tipu-spot", "site"],
  "Sri Kanthirava Statue in Narasimha Temple": ["kanthirava-statue", "temple"],
  "T. Innman's Dungeon": ["inman-dungeon", "gate"],
  "Temples (Tonnur)": ["tonnur-temples", "temple"],
  "Kesava Temple (Somanathapur)": ["kesava", "temple"],
  "Srikantesvara Temple": ["srikantesvara", "temple"],
  "Kirtinarayana Temple": ["kirtinarayana", "temple"],
  "Vaidyeswara Temple": ["vaidyeswara", "temple"],
  "Sidlu Mallikarjuna Temple": ["sidlu-mallikarjuna", "temple"],
  "Lakshmikantha Swamy Temple": ["lakshmikantha", "temple"],
  "Prehistoric Site (Kittur)": ["prehistoric-kittur", "site"],
  "Baradeva, seven forms of Siva carved in one stone (Parel village)": ["baradeva", "temple"],
  "Hill fort of Sion": ["sion-fort", "fort"],
  "The Buddhist Caves (Kaneri)": ["buddhist-caves", "cave"],
  "Jogeshwari Caves": ["jogeshwari", "cave"],
  "Caves (Kondiote)": ["kondiote-caves", "cave"],
  "Caves (Mandapeshwar)": ["mandapeshwar-caves", "cave"],
  "Old citadel known as Shanwar Wada": ["shaniwar-wada", "fort"],
  "Aga Khan Palace Building": ["aga-khan-palace", "building"],
  "Fort of Shivneri": ["shivneri", "fort"],
  "Fort (Lohogad)": ["lohagad", "fort"],
  "The Cave Temple of Bhamburda (Pataleshwar)": ["pataleshwar", "cave"],
  "Cave Temples and inscriptions (Karla)": ["karla", "cave"],
  "Cave temples and Inscriptions (Bhaja)": ["bhaja", "cave"],
  "Fort (Rajmachi)": ["rajmachi", "fort"],
  "Small Dargah near Habsi Gumaz (near Junnar)": ["small-dargah", "dome"],
  "Cave Temples and Inscriptions (Bedsa)": ["bedsa", "cave"],
  "Caves and inscription at the Nana Pass (Naneghat)": ["naneghat", "cave"],
  "Cave Temples and Inscriptions (Junnar)": ["junnar-caves", "cave"],
  "Habshi Gumbaz": ["habshi-gumbaz", "dome"],
  "Ancient dam with lock and sluice gates": ["khed-dam", "bridge"],
  "Dilawar Khan's Masjid": ["dilawar-masjid", "dome"],
  "Dilawar Khan's Tomb": ["dilawar-tomb", "dome"],
  "Bhuleshwar Mahadeo Temple": ["bhuleshwar", "temple"],
  "Old European Tombs": ["european-tombs", "site"],
  "Excavations & Inscriptions (Shelarwadi)": ["shelarwadi", "cave"],
  "Fort (Visapur)": ["visapur", "fort"],
  "St. Mary's Church": ["st-mary", "church"],
  "Clive's House": ["clive-house", "building"],
  "Wellesley House": ["wellesley-house", "building"],
  "King's Barracks": ["kings-barracks", "building"],
  "Tomb of Elihu Yale and Joseph Hymmners": ["yale-tomb", "site"],
  "Old Town Wall": ["town-wall", "fort"],
  Charminar: ["charminar", "gate"],
  "Golkonda Fort, Fortifications": ["golkonda", "fort"],
  "Residency Buildings": ["residency", "building"],
  "Rumi Darwaza": ["rumi-darwaza", "gate"],
  "Imambara of Asaf-ud-daula": ["imambara", "dome"],
  "Kaiser Bagh Gates": ["kaiser-bagh", "gate"],
  "Sikander Bagh Building": ["sikander-bagh", "building"],
  "Nadan Mahal": ["nadan-mahal", "building"],
  "Dargah Hazrat Abbas": ["dargah-abbas", "dome"],
  "Tomb of Saadat Ali Khan": ["saadat-ali", "dome"],
  "Currency Building": ["currency-building", "building"],
  "St. John's Church": ["st-john", "church"],
  "Metcalfe Hall": ["metcalfe-hall", "building"],
  "Old Building of the Asiatic Society": ["asiatic-society", "building"],
  "Beth-el-Synagogue": ["beth-el", "building"],
  "Maghen David Synagogue": ["maghen-david", "building"],
};

/** Name of a locality as the list prints it → its key ("Park Street" → "park-street"). */
export const localityKey = (name: string): string => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** The named places of a district or a state, in the order of our list, with the area the list prints. */
export function oldPlaces(level: FactLevel, slug: string): (OldPlace & { area: string })[] {
  return factRows(MONUMENTS_ID, level, slug, "monument-name").map((r: FactRow) => {
    const known = PLACE_KEYS[String(r.value)];
    if (!known || !r.locality) throw new Error(`no words for the monument "${r.value}"`);
    return { key: known[0], kind: known[1], at: localityKey(r.locality), area: r.area };
  });
}
