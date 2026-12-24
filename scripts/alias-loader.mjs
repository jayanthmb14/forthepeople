// Node module-resolution hook for running src/ TypeScript from a script:
// maps "@/x" to src/x and adds .ts to extensionless relative imports.
// Used only by scripts/register-alias.mjs (tenders-dry-run.ts).
import { existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function withExtension(base) {
  for (const candidate of [base, `${base}.ts`, path.join(base, "index.ts")]) {
    if (existsSync(candidate) && !candidate.endsWith(path.sep) && /\.[a-z]+$/.test(candidate)) return candidate;
  }
  return null;
}

export async function resolve(specifier, context, next) {
  let base = null;
  if (specifier.startsWith("@/")) base = path.join(root, "src", specifier.slice(2));
  else if ((specifier.startsWith("./") || specifier.startsWith("../")) && context.parentURL?.startsWith("file:")) {
    base = path.resolve(path.dirname(fileURLToPath(context.parentURL)), specifier);
  }
  if (base) {
    const found = withExtension(base);
    if (found) return next(pathToFileURL(found).href, context);
  }
  return next(specifier, context);
}
