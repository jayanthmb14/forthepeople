/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

"use client";

import { useSearchParams } from "next/navigation";

// The codes of loginAction and totpAction (actions.ts). The admin is English only.
const REASONS: Record<string, string> = {
  "1": "That did not work. Enter the password again.",
  code: "Wrong or already used code. Wait for the next one.",
  rate: "Too many attempts. Try again in 15 minutes.",
  locked: "Login is locked for 15 minutes after too many wrong attempts.",
  config: "Login is not possible right now: a setting or the database is missing. The server log says which.",
};

/** Why the last attempt was refused. Without it the form came back empty and silent. */
export default function LoginError() {
  const reason = REASONS[useSearchParams()?.get("error") ?? ""];
  if (!reason) return null;
  return (
    <p role="alert" style={{ margin: 0, maxWidth: 320, fontSize: 14, lineHeight: 1.5, textAlign: "center", color: "#B91C1C" }}>
      {reason}
    </p>
  );
}
