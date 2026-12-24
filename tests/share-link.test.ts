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

  it("copies when the browser's own share sheet fails", async () => {
    const writeText = vi.fn(async () => {});
    vi.stubGlobal("navigator", { share: async () => { throw new DOMException("no", "NotAllowedError"); }, clipboard: { writeText } });
    expect(await shareLink(page)).toBe("copied");
  });

  it("does nothing more when the reader closes the sheet", async () => {
    const writeText = vi.fn(async () => {});
    vi.stubGlobal("navigator", { share: async () => { throw new DOMException("closed", "AbortError"); }, clipboard: { writeText } });
    expect(await shareLink(page)).toBe("none");
    expect(writeText).not.toHaveBeenCalled();
  });

  it("gives up quietly when the clipboard is blocked", async () => {
    vi.stubGlobal("navigator", {});
    expect(await shareLink(page)).toBe("none");
  });
});
