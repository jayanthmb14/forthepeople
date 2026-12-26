/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * What went wrong when a form was sent, from the HTTP status. The route
 * handlers and the Worker answer in English; the visitor reads the matching
 * message in their own language. (No namespace in quotes here: the header
 * reads this file, and gen-client-namespaces.mjs would send it to every page.)
 */
export type FormProblem = "limit" | "off" | "check" | "failed";

export function formProblem(status: number): FormProblem {
  if (status === 429) return "limit";
  // The Worker's answer while the forms have no database: asking again at once does not help.
  if (status === 503) return "off";
  if (status === 400 || status === 413) return "check";
  return "failed";
}
