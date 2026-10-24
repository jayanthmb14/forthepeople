/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// robots.txt rules (src/scraper/lib/robots.ts). The MPSC file is the real
// one served by mpsc.gov.in on 24 Oct 2026.
import { describe, expect, it } from "vitest";
import { parseRobots, robotsAllows } from "@/scraper/lib/robots";

const MPSC = `# https://www.robotstxt.org/robotstxt.html
User-agent: *

Disallow: /mpscadmin/
Disallow: /web/api/

Allow: /
`;

describe("robotsAllows", () => {
  it("applies the real MPSC file: the data API is off limits, the rest is open", () => {
    const rules = parseRobots(MPSC);
    expect(robotsAllows(rules, "/web/api/advertisements")).toBe(false);
    expect(robotsAllows(rules, "/mpscadmin/login")).toBe(false);
    expect(robotsAllows(rules, "/")).toBe(true);
    expect(robotsAllows(rules, "/advertisement")).toBe(true);
  });

  it("allows everything when the file is empty or has no rule for us", () => {
    expect(robotsAllows(parseRobots(""), "/anything")).toBe(true);
    expect(robotsAllows(parseRobots("User-agent: *\nDisallow:\n"), "/anything")).toBe(true);
    expect(robotsAllows(parseRobots("User-agent: Googlebot\nDisallow: /\n"), "/anything")).toBe(true);
  });

  it("lets a group that names us win over the * group", () => {
    const rules = parseRobots("User-agent: *\nDisallow: /\n\nUser-agent: ForThePeople.in\nDisallow: /private/\n");
    expect(robotsAllows(rules, "/notices")).toBe(true);
    expect(robotsAllows(rules, "/private/x")).toBe(false);
  });

  it("uses the longest matching rule and lets Allow win a tie", () => {
    const rules = parseRobots("User-agent: *\nDisallow: /docs/\nAllow: /docs/public/\nDisallow: /*.json$\n");
    expect(robotsAllows(rules, "/docs/secret.pdf")).toBe(false);
    expect(robotsAllows(rules, "/docs/public/a.pdf")).toBe(true);
    expect(robotsAllows(rules, "/data/list.json")).toBe(false);
    expect(robotsAllows(rules, "/data/list.json?x=1")).toBe(true);
    expect(robotsAllows(parseRobots("User-agent: *\nDisallow: /a\nAllow: /a\n"), "/a")).toBe(true);
  });

  it("reads several User-agent lines of one group", () => {
    const rules = parseRobots("User-agent: Bingbot\nUser-agent: *\nDisallow: /x/\n");
    expect(robotsAllows(rules, "/x/1")).toBe(false);
  });
});
