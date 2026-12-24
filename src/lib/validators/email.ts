/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * An e-mail address typed by a visitor, before it is stored, sent to Razorpay
 * or written to: text, at most 254 characters (the longest a mail server
 * takes), one @, and nothing that could start a second header or a tag.
 */
const EMAIL = /^[^\s@<>"',;:()[\]\\]+@[^\s@<>"',;:()[\]\\]+\.[^\s@<>"',;:()[\]\\]{2,}$/;

/** `email` is null when the field was left empty. */
export function checkEmail(input: unknown): { ok: true; email: string | null } | { ok: false; reason: string } {
  if (input === undefined || input === null || input === "") return { ok: true, email: null };
  const email = typeof input === "string" ? input.trim() : null;
  if (email === "") return { ok: true, email: null };
  if (email === null || email.length > 254 || !EMAIL.test(email)) {
    return { ok: false, reason: "Please check the e-mail address, or leave it empty." };
  }
  return { ok: true, email };
}
