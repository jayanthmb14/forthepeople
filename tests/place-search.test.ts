/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * Taluk search in the header's place switcher, and what an address names.
 */
import { describe, expect, it } from "vitest";
import { asksPrices, placeAndTopic, searchStates, searchTaluks, searchTopics } from "@/components/layout/place-search";
import { TOPIC_WORDS, TRY_TOPICS } from "@/components/layout/topic-words";
import { buildDistrictIndex } from "@/components/home/district-search";
import { INDIA_STATES } from "@/lib/constants/districts";
import { SIDEBAR_MODULES } from "@/lib/constants/sidebar-modules";
import { districtRoute } from "@/components/district/shell/path";

describe("searchTaluks", () => {
  it("finds a taluk by its English or its local name, with its district", () => {
    for (const q of ["Maddur", "madd", "ಮದ್ದೂರು"]) {
      const hit = searchTaluks(q)[0];
      expect([hit?.taluk.slug, hit?.district.slug, hit?.state.slug], q).toEqual(["maddur", "mandya", "karnataka"]);
    }
  });
  it("knows another spelling of a taluk, and gives the one name", () => {
    for (const q of ["Krishnarajpet", "KR Pet", "K.R. Pete"]) expect(searchTaluks(q)[0]?.taluk.name, q).toBe("K R Pete");
  });
  it("offers only taluks of live districts, and keeps to the limit", () => {
    const hits = searchTaluks("a", 4);
    expect(hits.length).toBeLessThanOrEqual(4);
    expect(hits.every((h) => h.district.active)).toBe(true);
  });
  it("finds nothing for an empty or unknown name", () => {
    expect(searchTaluks("  ")).toEqual([]);
    expect(searchTaluks("zzzz")).toEqual([]);
  });
});

describe("searchTopics", () => {
  const topics = [
    { slug: "water", name: "Dams & rivers", about: "How full the dams are, and canal water" },
    { slug: "jjm", name: "Tap water", about: "How many homes have a tap connection" },
    { slug: "schools", name: "Schools", about: "Schools, exam results and teachers" },
  ];
  const find = (q: string) => searchTopics(q, topics, (x) => [[x.name], [x.about]]).map((x) => x.slug);
  it("puts a topic named so before one described so", () => {
    expect(find("water")).toEqual(["jjm", "water"]);
    expect(find("teachers")).toEqual(["schools"]);
  });
  it("finds nothing for an empty or unknown word", () => {
    expect(find(" ")).toEqual([]);
    expect(find("zzzz")).toEqual([]);
  });
});

describe("the words people type", () => {
  const find = (q: string) => searchTopics(q, SIDEBAR_MODULES, (m) => [[m.label], [m.description]]).map((m) => m.slug);
  it("lead to the topic that answers them", () => {
    const first: Record<string, string> = {
      "ration card": "services", "birth certificate": "services", "राशन कार्ड": "services", collector: "leadership",
      ragi: "crops", KRS: "water", tender: "tenders", admission: "schools", "ಆಸ್ಪತ್ರೆ": "health",
    };
    for (const [q, slug] of Object.entries(first)) {
      const hits = find(q);
      if (q === "admission") expect(find("school admission")[0]).toBe(slug);
      else expect(hits[0], q).toBe(slug);
    }
    expect(find("ambulance")).toEqual(["citizen-corner"]);
  });
  it("answer what a reader types in everyday words", () => {
    const first: Record<string, string> = {
      sugarcane: "industries", "farmer loan": "schemes", "crop loan": "schemes", potato: "crops", potatoes: "crops", "price of potato": "crops",
      "hospital near me": "health", hospitals: "health", "school near me": "schools", "how to get ration card": "services", "bank loan": "income",
      "आलू": "crops", "मेरे पास अस्पताल": "health", "राशन कार्ड कैसे बनवाएँ": "services", "किसान लोन": "schemes",
      "ಆಲೂಗಡ್ಡೆ": "crops", "ಹತ್ತಿರದ ಆಸ್ಪತ್ರೆ": "health", "ರೈತ ಸಾಲ": "schemes",
    };
    for (const [q, slug] of Object.entries(first)) expect(find(q)[0], q).toBe(slug);
  });
  it("lead to every page that deals with the thing", () => {
    expect(find("sugarcane")).toEqual(["industries", "made-here", "crops"]);
    expect(find("water").slice(0, 3)).toEqual(["jjm", "groundwater", "water"]);
  });
  it("find a topic by a short name the page no longer shows", () => {
    for (const q of ["JJM", "जेजेएम", "ಜೆಜೆಎಂ"]) expect(find(q), q).toEqual(["jjm"]);
    expect(find("MGNREGA")).toContain("gram-panchayat");
    expect(find("mandi")).toEqual(["crops"]);
  });
  it("still find something when one word of a longer line is known", () => {
    expect(find("cheap potato seller")).toEqual(["crops"]);
    expect(find("near me")).toEqual([]);
    expect(find("zzzz qqqq")).toEqual([]);
  });
  it("offer topics that exist when nothing is found", () => {
    const slugs = SIDEBAR_MODULES.map((m) => m.slug);
    expect(TRY_TOPICS.filter((x) => !slugs.includes(x))).toEqual([]);
  });
  it("match English words from their start: RTI is not in certificates", () => {
    expect(find("rti")).toEqual(["file-rti", "rti"]);
  });
  it("are listed only for topics that exist", () => {
    const slugs = SIDEBAR_MODULES.map((m) => m.slug);
    expect(Object.keys(TOPIC_WORDS).filter((x) => !slugs.includes(x))).toEqual([]);
  });
});

describe("searchStates", () => {
  const find = (q: string) => searchStates(q, (slug, name) => (slug === "kerala" ? "Keralam (Kerala)" : name)).map((x) => x.state.slug);
  it("finds every state and union territory by its name, open district or not", () => {
    for (const s of INDIA_STATES) expect(find(s.name)[0], s.name).toBe(s.slug);
  });
  it("finds a state by its start, one word of it, or another name", () => {
    expect(find("ker")).toEqual(["kerala"]);
    expect(find("keralam")).toEqual(["kerala"]);
    expect(find("bengal")).toEqual(["west-bengal"]);
    expect(find("kashmir")).toEqual(["jammu-kashmir"]);
    expect(find("orissa")).toEqual(["odisha"]);
  });
  it("finds the state in a longer line", () => {
    expect(find("capital of karnataka")).toEqual(["karnataka"]);
    expect(find("capital of kerala")).toEqual(["kerala"]);
    expect(find("holidays in goa")).toEqual(["goa"]);
  });
  it("finds nothing for another word", () => {
    for (const q of ["", "mandya", "zzzz", "crop price"]) expect(find(q), q).toEqual([]);
  });
});

describe("asksPrices", () => {
  it("knows what stands on the prices page", () => {
    for (const q of ["gold price", "gold rate today", "silver", "petrol", "diesel price", "सोने का भाव", "ಚಿನ್ನದ ಬೆಲೆ"]) expect(asksPrices(q), q).toBe(true);
    for (const q of ["", "price", "potato price", "karnataka", "golden temple"]) expect(asksPrices(q), q).toBe(false);
  });
});

describe("placeAndTopic", () => {
  const index = buildDistrictIndex((_slug, name) => name);
  const read = (q: string) => {
    const x = placeAndTopic(q, index);
    return x && [x.district.slug, x.topic];
  };
  it("reads a live district and a topic from one line", () => {
    expect(read("mandya crop price")).toEqual(["mandya", "crop price"]);
    expect(read("schools in Bombay")).toEqual(["mumbai", "schools"]);
  });
  it("needs both", () => {
    expect(read("mandya")).toBeNull();
    expect(read("crop price")).toBeNull();
  });
});

describe("districtRoute", () => {
  it("names the state, the district and the page", () => {
    expect(districtRoute("/en/karnataka/mandya/weather")).toEqual({ kind: "module", module: "weather", taluk: null, state: "karnataka", district: "mandya" });
    expect(districtRoute("/en/karnataka/mandya/maddur")).toMatchObject({ kind: "taluk", taluk: "maddur", district: "mandya" });
    expect(districtRoute("/en/karnataka")).toMatchObject({ state: "karnataka", district: null });
  });
  it("does not take other pages for places", () => {
    expect(districtRoute("/en/india/economy")).toMatchObject({ state: null, district: null });
    expect(districtRoute("/en")).toMatchObject({ state: null, district: null });
    expect(districtRoute(null)).toMatchObject({ state: null, district: null });
  });
});
