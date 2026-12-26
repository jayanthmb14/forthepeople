/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

import { describe, expect, it, vi } from "vitest";
import en from "@/dictionaries/en.json";
import hi from "@/dictionaries/hi.json";
import kn from "@/dictionaries/kn.json";
import { ERROR_TEXT, errorLang } from "@/i18n/error-text";

describe("error screens outside the language layout", () => {
  it("say the same as the dictionaries", () => {
    for (const [l, d] of Object.entries({ en, hi, kn })) {
      const { tryAgain, ...rest } = ERROR_TEXT[l as "en"];
      expect(d.errors).toMatchObject(rest);
      expect(d.kit.tryAgain).toBe(tryAgain);
    }
  });
  it("take the language from the address", () => {
    expect([errorLang("/kn/karnataka"), errorLang("/xyz"), errorLang("")]).toEqual(["kn", "en", "en"]);
  });
});

describe("error reports", () => {
  it("load and listen to nothing without an address", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_SENTRY_DSN", "");
    const listen = vi.fn();
    vi.stubGlobal("window", { addEventListener: listen });
    const load = vi.fn(() => ({ init: vi.fn(), captureException: vi.fn() }));
    vi.doMock("@sentry/nextjs", load);
    const { reportError, startErrorReports } = await import("@/lib/report-error");
    startErrorReports();
    reportError(new Error("x"));
    await new Promise((r) => setTimeout(r, 10));
    expect(listen).not.toHaveBeenCalled();
    expect(load).not.toHaveBeenCalled();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });
});
