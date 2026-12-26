/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

/**
 * The fields a visitor sent as JSON, or null when the body is not a JSON object
 * (the caller answers 400). NUL characters are taken out of every text: Postgres
 * refuses them, which used to end in a 500.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- a visitor's fields: each route checks the ones it uses, as with req.json()
export async function readBody(req: Request): Promise<Record<string, any> | null> {
  try {
    const body = JSON.parse(await req.text(), (_key, v) => (typeof v === "string" ? v.replaceAll("\0", "") : v));
    return body && typeof body === "object" && !Array.isArray(body) ? body : null;
  } catch {
    return null;
  }
}

export const NOT_A_FORM = "The request could not be read.";
