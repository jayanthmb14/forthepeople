/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Rules about the second login step. Pure: the login action and the routes read
// the stored state and ask here.

/**
 * What must follow a correct password. "broken" means 2FA is on but its secret
 * is gone: nobody may enter on the password alone, so the login stops there.
 */
export function secondStep(auth: { totpEnabled: boolean; totpSecret: string | null } | null): "code" | "none" | "broken" {
  if (!auth?.totpEnabled) return "none";
  return auth.totpSecret ? "code" : "broken";
}

/** POST /api/admin/2fa/setup: never overwrite the secret and backup codes in use. */
export function canStartTotpSetup(totpEnabled: boolean): { ok: true } | { ok: false; status: 409; error: string } {
  return totpEnabled
    ? { ok: false, status: 409, error: "2FA is already on. Disable it first (that needs a current code), then set it up again." }
    : { ok: true };
}
