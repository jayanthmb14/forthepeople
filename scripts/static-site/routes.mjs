/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * The pages with a fixed name, read from the page folders themselves. The
 * exporter saves them all, linked or not: a topic without data has no tab, but
 * people keep its address, and the offline page has no link anywhere.
 */
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";

const HERE = "src/app/[locale]";

/**
 * Paths under `dir` that need no parameter, e.g. "crops", "tenders/apply-guide".
 * @returns {string[]}
 */
function fixed(dir, prefix = "") {
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && !e.name.startsWith("[") && !/^admin/.test(e.name))
    .flatMap((e) => {
      const to = path.join(dir, e.name);
      const name = prefix + e.name;
      return [...(existsSync(path.join(to, "page.tsx")) ? [name] : []), ...fixed(to, `${name}/`)];
    })
    .sort();
}

/** Pages of the site: /<language>/<name>. */
export const sitePages = (root = ".") => fixed(path.join(root, HERE));
/** Pages of every live district: /<language>/<state>/<district>/<name>. */
export const districtPages = (root = ".") => fixed(path.join(root, HERE, "[state]/[district]"));
