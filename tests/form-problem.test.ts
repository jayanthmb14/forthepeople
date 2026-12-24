import { describe, expect, it } from "vitest";
import { formProblem } from "@/lib/form-problem";
import en from "@/dictionaries/en/page_site.json";
import hi from "@/dictionaries/hi/page_site.json";
import kn from "@/dictionaries/kn/page_site.json";

describe("why a form was not sent", () => {
  it("tells a limit, forms that are off and a wrong field apart", () => {
    expect(formProblem(429)).toBe("limit");
    expect(formProblem(503)).toBe("off");
    expect(formProblem(400)).toBe("check");
    expect(formProblem(413)).toBe("check");
    expect(formProblem(500)).toBe("failed");
    expect(formProblem(0)).toBe("failed");
  });

  it("has a text for each one in every language", () => {
    for (const words of [en, hi, kn])
      for (const kind of ["limit", "off", "check", "failed", "email"] as const) expect(words.send[kind]).toBeTruthy();
  });
});
