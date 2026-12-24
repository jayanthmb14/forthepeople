/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// News quality rules (src/lib/news-quality.ts), with the headlines the
// Sept 2026 audit found on district pages.
import { describe, expect, it } from "vitest";
import {
  cleanHeadline,
  displayHeadline,
  isNotNews,
  isPlaceChecked,
  isPromotional,
  looksTruncated,
  newsDisplayTitle,
  newsForDisplay,
  stripFeedSuffix,
} from "@/lib/news-quality";
import { sourceHash } from "@/lib/translation/content";

describe("cleanHeadline", () => {
  it("drops outlet names and section tags at the end", () => {
    expect(cleanHeadline("Lax action on 164 dark spots amid gang-rape at Delhi park | Latest News Delhi", "Hindustan Times")).toBe(
      "Lax action on 164 dark spots amid gang-rape at Delhi park",
    );
    expect(cleanHeadline("24-hr downpour in Lko delivers monsoon’s parting punch | Hindustan Times", "Hindustan Times")).toBe(
      "24-hr downpour in Lko delivers monsoon’s parting punch",
    );
    expect(cleanHeadline("BWSSB limits expanded to entire Bengaluru Urban district | Tap to know more | Inshorts", "Inshorts")).toBe(
      "BWSSB limits expanded to entire Bengaluru Urban district",
    );
    expect(cleanHeadline("In major reshuffle, 23 police officers transferred in West Bengal | Kolkata", "Hindustan Times")).toBe(
      "In major reshuffle, 23 police officers transferred in West Bengal",
    );
  });

  it("drops two outlet names joined by a dash", () => {
    expect(cleanHeadline("In White Paper on edu, Delhi govt alleges deficiencies during AAP tenure | Latest News Delhi - Hindustan Times", "Hindustan Times")).toBe(
      "In White Paper on edu, Delhi govt alleges deficiencies during AAP tenure",
    );
  });

  it("drops leading section kickers and invisible characters", () => {
    expect(cleanHeadline("India News | Karnataka: Lokayukta Raids in Mandya", "LatestLY")).toBe("Karnataka: Lokayukta Raids in Mandya");
    expect(cleanHeadline("Video | Karnataka News | DK Shivakumar Sparks Row", "NDTV")).toBe("DK Shivakumar Sparks Row");
    expect(cleanHeadline("​​​Dy CM Sunetra Pawar flags off 1st Beed-Pune train")).toBe("Dy CM Sunetra Pawar flags off 1st Beed-Pune train");
  });

  it("keeps a headline's own kicker and its long second half", () => {
    expect(cleanHeadline("CEC row | Why CJP chose Mumbai as protest site after Delhi?", "Deccan Herald")).toBe(
      "CEC row | Why CJP chose Mumbai as protest site after Delhi?",
    );
    expect(cleanHeadline("Lucknow Fire | UP Has No Compensation Policy For Incidents Outside Natural Calamities", "Live Law")).toBe(
      "Lucknow Fire | UP Has No Compensation Policy For Incidents Outside Natural Calamities",
    );
  });

  it("stripFeedSuffix removes only the last ' - Publisher'", () => {
    expect(stripFeedSuffix("Mysuru - Kodagu MP inspects work - The Hindu", "The Hindu")).toBe("Mysuru - Kodagu MP inspects work");
    expect(stripFeedSuffix("Metro fares revised - Deccan Herald", "")).toBe("Metro fares revised");
  });
});

describe("looksTruncated / displayHeadline", () => {
  it("marks headlines the feed cut short", () => {
    const toi105 = "Two among 5 critically injured after MSRTC bus rams into 5 vehicles causing pile-up on Sion-Panvel highwa";
    expect(toi105).toHaveLength(105);
    expect(looksTruncated(toi105)).toBe(true);
    expect(displayHeadline("BJP would have lost 60 seats, alleges Sena UBT’s Sanjay R")).toBe("BJP would have lost 60 seats, alleges Sena UBT’s Sanjay R…");
    expect(displayHeadline("New 5-member command structure to steer BJP in T")).toBe("New 5-member command structure to steer BJP in T…");
    expect(displayHeadline("Rain in 10 cities; alert in 58 UP di...")).toBe("Rain in 10 cities; alert in 58 UP di…");
  });

  it("leaves complete headlines alone", () => {
    expect(looksTruncated("Railway recruitment for Group D posts")).toBe(false);
    expect(looksTruncated("Railway recruitment results for Group D")).toBe(false);
    expect(looksTruncated("Starbucks to set up India GCC in Chennai, create 800 jobs")).toBe(false);
    expect(displayHeadline("Heavy rain lashes Pune")).toBe("Heavy rain lashes Pune");
  });
});

describe("isPromotional", () => {
  it("catches advertorials, price pages and listicles", () => {
    expect(isPromotional("Aarthi Scans & Labs Ranked #1 in Diagnostics Across Chennai and Tamil Nadu in Times Health Survey 2026")).toBe(true);
    expect(isPromotional("Gold Rate Today in Lucknow 27th September 2026 : 22 & 24 Carat")).toBe(true);
    expect(isPromotional("Mumbai Gets New Train To Bengaluru: 6 Places You Can Explore Along The Route")).toBe(true);
    expect(isPromotional("Karnataka CM inaugurates Eugenix hair restoration center in Bengaluru, Domlur")).toBe(true);
    expect(isPromotional("Kalpataru Among the First Real Estate Companies in Mumbai to Adopt the Policy")).toBe(true);
    expect(isPromotional("Sri Lanka Tourism holds destination wedding roadshow in Hyderabad")).toBe(true);
  });

  it("keeps civic news", () => {
    expect(isPromotional("Mandya ranked first in paddy procurement")).toBe(false);
    expect(isPromotional("Petrol price hike: autos go on strike")).toBe(false);
    expect(isPromotional("Maharashtra declares drought in 265 talukas")).toBe(false);
  });
});

// Real rows of the district lists, 21–24 December 2026.
describe("isNotNews", () => {
  const drop: [string, string | null][] = [
    ["Ather Konarc price in Mandya - December 2026 on road price of Konarc in Mandya", "BikeWale"],
    ["Ather Konarc price in Mandya - December 2026 on road price of Konarc in Mandya", null],
    ["Maharashtra Cricket Association Stadium, Pune details, matches, stats", "Cricbuzz"],
    ["Mumbai Under-16s vs Maharashtra Under-16s at Surat, Vijay Merchant Trophy Elite, Semi-Final, 26-29 Dec 2026", "BCCI"],
    ["Mumbai race results: Vortex takes the honours in Indian 1000 Guineas", null],
    ["Mangalam Global opens new NEAT EVERYDAY retail kiosk in Pune", "scanx.trade"],
    ["Mangalam Global opens new NEAT EVERYDAY retail kiosk in Pune", null],
    ["Shivalik Bimetal Controls receives Pune CTO valid until June 30, 2032", "scanx.trade"],
    ["Weekly Recap: POWERGRID acquires Pune West Power Transmission and opens 14 MW data centre", "TradingView"],
    ["Christmas & New Year Celebrations at The LaLiT New Delhi", "HospiBuz"],
    ["Anurag Sharma takes charge as Director of Operations at Crowne Plaza Today New Delhi Okhla", "BW Hotelier"],
    ["Shiv Nadar School, Chennai, Tamil Nadu by Vastushilpa Sangath", "ArchitectureLive!"],
    ["11 New Year’s Eve 2027 Parties In Mumbai To Dance, Dine & Drink Your Way Into 2027", "Curly Tales"],
    ["Mumbai Foodies, Rejoice! 155-YO Leopold Cafe & Bar Has Reopened And Is Set To Welcome You Again", "Curly Tales"],
    ["Review: Hyderabad’s OG grilled chicken spot now has 3 new flavours", "The Siasat Daily"],
    ["Mumbai Airport to redevelop T1 in phases; no flights to shift to Navi Mumbai: Maharashtra CM Fadnavis - CNBC TV18", "LinkedIn"],
    ["In Pictures", "Outlook India"],
    // The same page types, in other words
    ["Horoscope today, December 25: Aries, Leo", null],
    ["Railway recruitment 2027: 500 posts in Mysuru, apply online by January 10", null],
    ["Petrol price in Pune on 24 December", null],
    ["Petrol, Diesel Price Today, December 24: Check rates in Delhi, Mumbai", null],
    ["Hero Splendor Plus price in Mysuru", null],
    ["Maruti Dzire Price in Lucknow - Offers, Images", null],
    ["Apply for 500 posts in Mysuru division", null],
    ["2 BHK flats for sale in Mandya", null],
  ];
  it.each(drop)("leaves out: %s (%s)", (title, publisher) => {
    expect(isNotNews({ title, publisher, source: publisher ?? "Google News" })).toBe(true);
  });

  // Real news that shares a word with the pages above.
  const keep: [string, string | null][] = [
    ["BJP Protests Against Karnataka Government Over Milk Price Hike in Mandya", "Asianet Newsable"],
    ["'Pickpocket government, price hike badshah': BJP targets Congress over milk price hike as leaders protest in Mandya", "ANI News"],
    ["NBCC sells 71 apartments in Delhi's Sarojini Nagar for ₹1,892 crore", "Business Standard"],
    ["18 hotels booked for illegal sale and consumption of liquor in Mysuru", "The Hindu"],
    ["New Year bookings soar as Bengaluru hotels hike tariffs", "Deccan Herald"],
    ["No walk-ins on New Year's Eve? Bengaluru restaurants seek leeway", "Deccan Herald"],
    ["Maharashtra: Thieves Break Into CaratLane Showroom In Pune, Flee With Jewellery Worth Rs 3.5 Crore", "ETV Bharat"],
    ["UP Teacher Recruitment: Aspirants Protest in Lucknow, Demand Hiring Against 60,958 Vacancies", "Jagran Josh"],
    ["SSC defends Delhi Police constable recruitment result, says similarities in names do not indicate malpractice", null],
    ["Karnataka Deputy CM chairs talks on recruitment and reservation, says Priyank Kharge", "The Bengaluru Live"],
    ["Mysuru boxers bag 14 medals", "Star of Mysore"],
    ["Traffic diversion for construction of Railway Under Bridges in Mysuru", "The Hindu"],
    ["Mysuru Palace Flower Show From December 23 to January 1: Plan Your Christmas and New Year Visit", "The Bengaluru Live"],
    ["Chennai to host Total Chess World Championship Tour opener in March 2027", "The Hindu"],
    // Events told with the words of a price, product or job page
    ["Mandya ranked No 1 in SSLC results", null],
    ["Mysuru ranked #1 cleanest city in Swachh Survekshan", null],
    ["Petrol prices in Karnataka hiked by Rs 3 after tax increase", null],
    ["Gold prices on the rise: Mysuru jewellers see fewer buyers", null],
    ["Over 20,000 apply for 500 peon jobs in Mandya", null],
    ["Man dies after hair transplant at Pune clinic, doctor booked", null],
    ["ED raids real estate companies in Bengaluru in money laundering case", null],
    ["Karnataka offers flat 50% off on pending traffic fines till March 11", null],
    ["Dealers asked to display on-road price, says Transport Commissioner", null],
    ["Women's group opens retail store in Mysuru", null],
    ["Top 10 schools in Delhi get bomb threats", null],
    ["IPO subscription scam: Pune man loses Rs 40 lakh", null],
    ["70 flights cancelled, 16 delayed as dense fog disrupts aviation operations at Delhi's IGI Airport", "The Economic Times"],
  ];
  it.each(keep)("keeps: %s (%s)", (title, publisher) => {
    expect(isNotNews({ title, publisher, source: publisher ?? "Google News" })).toBe(false);
  });
});

describe("isPlaceChecked", () => {
  it("trusts rows whose place the AI checked", () => {
    expect(isPlaceChecked({ title: "Telangana declares holiday", classifiedBy: "ai:some/model" }, "Hyderabad", "Telangana")).toBe(true);
  });

  it("keyword rows must name the district and no other state", () => {
    const kw = (title: string) => ({ title, classifiedBy: "keyword" });
    expect(isPlaceChecked(kw("A pedestrian signal is needed at MM Nagar Municipality Office Road junction"), "Chennai", "Tamil Nadu")).toBe(false);
    expect(isPlaceChecked(kw("South Tripura first in state to fully implement IHMIS"), "Kolkata", "West Bengal")).toBe(false);
    expect(isPlaceChecked(kw("Cauvery dispute: SC declines fresh plea seeking 70 TMC water reallocation to Karnataka"), "New Delhi", "Delhi")).toBe(false);
    expect(isPlaceChecked(kw("Chennai Metro phase 2 trial run on Poonamallee stretch"), "Chennai", "Tamil Nadu")).toBe(true);
    expect(isPlaceChecked({ title: "Old row", classifiedBy: null }, "Chennai", "Tamil Nadu")).toBe(false);
  });
});

describe("newsForDisplay", () => {
  it("drops promotions and unchecked other-place rows, cleans titles, re-tags keyword rows", () => {
    const rows = [
      { id: "1", title: "Aarthi Scans & Labs Ranked #1 in Diagnostics Across Chennai", classifiedBy: "ai:m", category: "health", targetModule: "health" },
      { id: "2", title: "Looms fall silent in Kongu Nadu", classifiedBy: "keyword", category: "general", targetModule: "news" },
      { id: "3", title: "Man sleeping in auto-rickshaw in Chennai brutally murdered | Chennai News", publisher: "The Hindu", classifiedBy: "keyword", category: "general", targetModule: "transport" },
      { id: "4", title: "Chennai Corporation budget passed", classifiedBy: "ai:m", category: "development", targetModule: "budget" },
    ];
    const out = newsForDisplay(rows, { districtName: "Chennai", stateName: "Tamil Nadu" });
    expect(out.map((r) => r.id)).toEqual(["3", "4"]);
    expect(out[0].title).toBe("Man sleeping in auto-rickshaw in Chennai brutally murdered");
    expect(out[0].targetModule).toBe("police");
    expect(out[0].category).toBe("crime");
    expect(out[1].targetModule).toBe("budget"); // the AI's tag is kept
  });
});

describe("newsDisplayTitle (the text the translation is made from)", () => {
  const place = { districtName: "Mumbai", stateName: "Maharashtra" };
  const rows = [
    { title: "Mumbai​ civic body​ clears ₹2,000 crore road plan", publisher: "Hindustan Times", source: "Hindustan Times" },
    { title: "Mumbai: BMC to repair 400 potholes before monsoon...", publisher: null, source: "Google News" },
    { title: "Mumbai metro line 3 to open next week | Latest News Mumbai", publisher: null, source: "Google News" },
    { title: "Mumbai: Uddhav Thackeray slams civic body over waterlogging in Andheri subway, says Sena UBT's Sanjay R", publisher: "Times of India", source: "Times of India" },
    { title: "Mumbai rains: local trains running late - Mid-day", publisher: "Mid-day", source: "Mid-day" },
  ].map((r, i) => ({ ...r, id: `n${i}`, classifiedBy: "ai:test", summary: null }));

  it("is exactly the headline the news list shows, so the stored translation's hash matches", () => {
    const shown = newsForDisplay(rows, place).map((r) => displayHeadline(r.title));
    expect(shown).toHaveLength(rows.length);
    rows.forEach((row, i) => {
      expect(newsDisplayTitle(row)).toBe(shown[i]);
      expect(sourceHash(newsDisplayTitle(row))).toBe(sourceHash(shown[i]));
    });
  });

  it("differs from the stored title where cleaning changes it (the old job hashed the stored title)", () => {
    const changed = rows.filter((r) => newsDisplayTitle(r) !== r.title.trim());
    expect(changed.length).toBeGreaterThanOrEqual(3);
    expect(newsDisplayTitle(rows[1])).toBe("Mumbai: BMC to repair 400 potholes before monsoon…");
  });
});
