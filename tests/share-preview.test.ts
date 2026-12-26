// Link previews: every page has its own title and sentence, and all of them
// share one picture. A page that writes `openGraph` by hand loses it.
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { SHARE_IMAGE, sharePreview } from "@/lib/share-preview";

const APP = path.join(__dirname, "../src/app");
const files = readdirSync(APP, { recursive: true }) as string[];

describe("sharePreview", () => {
  const p = sharePreview({ locale: "kn", path: "/karnataka/mandya", title: "Mandya", description: "One sentence." });

  it("gives the page's own address, title, sentence and the shared picture", () => {
    expect(p.openGraph).toMatchObject({ title: "Mandya", description: "One sentence.", locale: "kn_IN", siteName: "ForThePeople.in", images: [SHARE_IMAGE] });
    expect(String(p.openGraph?.url)).toMatch(/\/kn\/karnataka\/mandya$/);
    expect(p.alternates?.canonical).toBe(p.openGraph?.url);
    expect(p.twitter).toMatchObject({ card: "summary_large_image", images: [SHARE_IMAGE.url] });
  });
});

describe("pages", () => {
  const withMetadata = files.filter((f) => /(page|layout)\.tsx$/.test(f) && !/admin|offline/.test(f)).map((f) => ({ f, src: readFileSync(path.join(APP, f), "utf8") })).filter(({ src }) => src.includes("generateMetadata"));

  it("all build their preview from the shared helper", () => {
    expect(withMetadata.length).toBeGreaterThan(40);
    const own = withMetadata.filter(({ src }) => !/sharePreview|@\/lib\/seo/.test(src) || /openGraph:/.test(src));
    expect(own.map((x) => x.f)).toEqual([]);
  });

  it("have no picture of their own, so the published folder stays small", () => {
    expect(files.filter((f) => /(opengraph|twitter)-image/.test(f))).toEqual([]);
    expect(files).toContain(SHARE_IMAGE.url.slice(1) + "/route.tsx");
  });
});

describe("the sentence under a shared link", () => {
  const dir = path.join(__dirname, "../src/dictionaries");
  const all = ["en", "hi", "kn"].flatMap((l) =>
    readdirSync(path.join(dir, l)).flatMap((f) => {
      const text = (JSON.parse(readFileSync(path.join(dir, l, f), "utf8")) as Record<string, unknown>).metaDescription;
      return typeof text === "string" ? [[`${l}/${f}`, text] as const] : [];
    }),
  );

  it("is one sentence in every language", () => {
    expect(all.length).toBeGreaterThan(30);
    expect(all.filter(([, text]) => /[.?!।;]\s/.test(text)).map(([f]) => f)).toEqual([]);
  });
});
