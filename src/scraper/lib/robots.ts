/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// ═══════════════════════════════════════════════════════════
// robots.txt — the part of RFC 9309 the collectors need (pure)
//
// parseRobots() picks the rule group that names us (else "*"), and
// robotsAllows() applies the longest matching rule (Allow wins a tie).
// A missing robots.txt (404, empty, unreadable) allows everything, as the
// RFC says for an "unavailable" file. A collector must call this before
// it fetches a path it has not fetched before (Oct 2026: mpsc.gov.in
// Disallows /web/api/, which is the only way to read its notices).
// ═══════════════════════════════════════════════════════════

export interface RobotsRules {
  allow: string[];
  disallow: string[];
}

const OUR_TOKEN = "forthepeople";

/** The rules that apply to us: a group naming "forthepeople" wins over "*". */
export function parseRobots(text: string): RobotsRules {
  type Group = { agents: string[]; allow: string[]; disallow: string[] };
  const groups: Group[] = [];
  let current: Group | null = null;
  let lastWasAgent = false;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, "").trim();
    if (!line) continue;
    const i = line.indexOf(":");
    if (i < 0) continue;
    const field = line.slice(0, i).trim().toLowerCase();
    const value = line.slice(i + 1).trim();
    if (field === "user-agent") {
      if (!current || !lastWasAgent) {
        current = { agents: [], allow: [], disallow: [] };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
      continue;
    }
    lastWasAgent = false;
    if (!current) continue;
    if (field === "allow" && value) current.allow.push(value);
    else if (field === "disallow" && value) current.disallow.push(value);
  }
  const named = groups.filter((g) => g.agents.some((a) => a !== "*" && a.replace(/[^a-z]/g, "").startsWith(OUR_TOKEN)));
  const star = groups.filter((g) => g.agents.includes("*"));
  const chosen = named.length ? named : star;
  return {
    allow: chosen.flatMap((g) => g.allow),
    disallow: chosen.flatMap((g) => g.disallow),
  };
}

/** robots.txt pattern → RegExp ("*" any run, "$" end of path). */
function patternToRegExp(pattern: string): RegExp {
  const body = pattern
    .replace(/[.+?^{}()|[\]\\]/g, "\\$&")
    .replace(/\*/g, ".*")
    .replace(/\\\$$/, "$")
    .replace(/\$$/, "$");
  return new RegExp("^" + body);
}

/** True when `path` (with query) may be fetched under these rules. */
export function robotsAllows(rules: RobotsRules, path: string): boolean {
  let best: { len: number; allow: boolean } | null = null;
  const consider = (patterns: string[], allow: boolean) => {
    for (const p of patterns) {
      if (!patternToRegExp(p).test(path)) continue;
      const len = p.replace(/\*/g, "").length;
      if (!best || len > best.len || (len === best.len && allow)) best = { len, allow };
    }
  };
  consider(rules.disallow, false);
  consider(rules.allow, true);
  return best ? (best as { allow: boolean }).allow : true;
}
