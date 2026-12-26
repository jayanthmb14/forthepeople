/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// The post inside a stored English role ("Deputy Commissioner, Mandya"), so
// a Hindi or Kannada page can name it in its own language. Only a role that
// is wholly understood is translated: anything else stays English, marked
// as English by the caller. Pure, tested in tests/role-title.test.ts.

/** Keys of page_leadership.json → posts. */
export type PostId =
  | "president" | "pm" | "governor" | "lieutenantGovernor" | "cm" | "deputyCm" | "ministerInCharge"
  | "mp" | "mla" | "dc" | "collector" | "dm" | "sp" | "cp" | "mc" | "mayor" | "deputyMayor" | "ceoZp";

export interface RolePiece {
  /** The post, or null when this piece stays as it is stored. */
  post: PostId | null;
  /** The stored words (post null), or the place the post is for. */
  text: string | null;
}

/** A place after the comma that the card shows elsewhere or the page implies. */
const RULES: [RegExp, PostId, "place" | "implied"][] = [
  [/^president of india$/i, "president", "implied"],
  [/^prime minister(?: of india)?$/i, "pm", "implied"],
  [/^lieutenant governor of [\w ]+$/i, "lieutenantGovernor", "implied"],
  [/^governor of [\w ]+$/i, "governor", "implied"],
  [/^deputy chief minister of [\w ]+$/i, "deputyCm", "implied"],
  [/^chief minister of [\w ]+$/i, "cm", "implied"],
  [/^(?:minister in charge of [\w ]+ district|guardian minister, [\w ]+)$/i, "ministerInCharge", "implied"],
  [/^(?:mp|member of parliament(?: \(lok sabha\))?)(?:, .+)?$/i, "mp", "implied"],
  [/^mla, .+$/i, "mla", "implied"],
  [/^deputy commissioner, ([\w -]+)$/i, "dc", "place"],
  [/^(?:district collector|collector(?: & district magistrate)?), ([\w -]+)$/i, "collector", "place"],
  [/^district magistrate, ([\w -]+)$/i, "dm", "place"],
  [/^superintendent of police, ([\w -]+)$/i, "sp", "place"],
  [/^commissioner of police, ([\w -]+)$/i, "cp", "place"],
  [/^municipal commissioner, ([\w -]+)$/i, "mc", "place"],
  [/^mayor(?:,| of) ([\w -]+)$/i, "mayor", "place"],
  [/^deputy mayor, ([\w -]+)$/i, "deputyMayor", "place"],
  [/^chief executive officer, (?:zilla panchayat [\w ]+|[\w ]+ zilla parishad)$/i, "ceoZp", "implied"],
];

const slug = (s: string) => s.toLowerCase().replace(/ district$/, "").trim().replace(/\s+/g, "-");

/** The posts of a role, in order. `district` is the page's slug: its own name is not repeated. */
export function rolePieces(role: string, district?: string): RolePiece[] {
  return role
    .replace(/ \((?:IAS|IPS|BMC|MCC)\)/g, "")
    .replace(/ \((Guardian Minister, [^)]+)\)$/i, "; $1")
    .split(/\s*;\s*|\s+—\s+/)
    .filter(Boolean)
    .map((part) => {
      for (const [re, post, kind] of RULES) {
        const m = part.trim().match(re);
        if (m) return { post, text: kind === "place" && slug(m[1]) !== district ? m[1].trim() : null };
      }
      return { post: null, text: part.trim() };
    });
}
