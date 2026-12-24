import { afterEach, describe, expect, it, vi } from "vitest";
import { shareLink } from "@/lib/share-link";

const page = { title: "Mandya", url: "https://forthepeople.in/en/karnataka/mandya" };

describe("shareLink", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("uses the phone's share sheet when there is one", async () => {
    const share = vi.fn(async () => {});
    vi.stubGlobal("navigator", { share, clipboard: { writeText: vi.fn() } });
    expect(await shareLink(page)).toBe("shared");
    expect(share).toHaveBeenCalledWith(page);
  });

  it("copies the address where there is no share sheet", async () => {
    const writeText = vi.fn(async () => {});
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    expect(await shareLink(page)).toBe("copied");
    expect(writeText).toHaveBeenCalledWith(page.url);
  });

  it("says nothing happened when the reader closes the sheet or the clipboard is blocked", async () => {
    vi.stubGlobal("navigator", { share: async () => { throw new Error("AbortError"); } });
    expect(await shareLink(page)).toBe("none");
    vi.stubGlobal("navigator", {});
    expect(await shareLink(page)).toBe("none");
  });
});
