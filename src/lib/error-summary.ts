/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

/**
 * What a log line may say about an error from a route that handles visitors'
 * details: its kind, code and HTTP status, never its text. A Prisma message
 * repeats the values of the query and a Razorpay one the payer's contact.
 */
export function errorSummary(err: unknown): string {
  if (!err || typeof err !== "object") return typeof err;
  const e = err as { name?: unknown; code?: unknown; status?: unknown; statusCode?: unknown; error?: { code?: unknown } };
  const parts = [e.name ?? "Error", e.code ?? e.error?.code, e.status ?? e.statusCode];
  return parts.filter((p) => typeof p === "string" || typeof p === "number").join(" ");
}

/** The same for an answer Razorpay (or another JSON API) refused. */
export async function responseSummary(res: Response): Promise<string> {
  const body = (await res.json().catch(() => null)) as { error?: unknown } | null;
  return errorSummary({ name: "HTTP", status: res.status, error: body?.error ?? undefined });
}
