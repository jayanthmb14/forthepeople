/**
 * Nagpur District Demographics & PopulationHistory Seed (idempotent)
 *
 * ForThePeople.in — independent citizen platform by Jayanth M B.
 *
 * Sources:
 *   1. Census of India 2011 Primary Census Abstract (PCA) — Nagpur District, Maharashtra
 *      https://censusindia.gov.in/nada/index.php/catalog/42571
 *   2. District Administration Nagpur — Demography
 *      https://nagpur.gov.in/demography/
 *
 * Reference years:
 *   - DemographicProfile ("Census 2011"): year 2011
 *   - DemographicProfile ("NFHS-5"): year 2020 (deferred placeholder, null quantitative fields)
 *   - PopulationHistory: 1991, 2001, 2011 (Census of India; no fabricated 2021+ estimates)
 *
 * IDEMPOTENT. Safe to re-run; never deletes existing district data.
 */

import { PrismaClient } from "../src/generated/prisma";
import { PrismaPg } from "@prisma/adapter-pg";
import "dotenv/config";

function makeClient() {
  const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
  return new PrismaClient({ adapter });
}

type DBClient = ReturnType<typeof makeClient>;

const POPULATION_HISTORY = [
  { year: 1991, population: 3287139, source: "Census of India 1991 — Nagpur district demographic table, District Administration Nagpur (https://nagpur.gov.in/demography/)" },
  { year: 2001, population: 4067637, source: "Census of India 2001 (via nagpur.gov.in/demography)" },
  {
    year: 2011,
    population: 4653570,
    sexRatio: 951,
    literacy: 88.39,
    density: 470,
    source: "Census of India 2011 — Primary Census Abstract",
  },
];

export async function seedNagpurDemographics(prisma?: DBClient) {
  const client = prisma ?? makeClient();
  const standalone = !prisma;
  try {
    const nagpur = await client.district.findFirstOrThrow({
      where: { slug: "nagpur", state: { slug: "maharashtra" } },
    });

    await client.demographicProfile.upsert({
      where: {
        districtId_year_dataset: {
          districtId: nagpur.id,
          year: 2011,
          dataset: "Census 2011",
        },
      },
      update: {
        totalPopulation: 4653570,
        malePopulation: 2384975,
        femalePopulation: 2268595,
        sexRatio: 951,
        literacyTotal: 88.39,
        literacyMale: 92.09,
        literacyFemale: 84.51,
        areaSqKm: 9892,
        density: 470,
        sourceName: "Census of India 2011 — Primary Census Abstract",
        sourceUrl: "https://censusindia.gov.in/nada/index.php/catalog/42571",
        sourceLicense: "Government Open Data (NDSAP)",
        boundaryVintage: "Census_2011",
      },
      create: {
        districtId: nagpur.id,
        level: "DISTRICT",
        year: 2011,
        dataset: "Census 2011",
        totalPopulation: 4653570,
        malePopulation: 2384975,
        femalePopulation: 2268595,
        sexRatio: 951,
        literacyTotal: 88.39,
        literacyMale: 92.09,
        literacyFemale: 84.51,
        areaSqKm: 9892,
        density: 470,
        sourceName: "Census of India 2011 — Primary Census Abstract",
        sourceUrl: "https://censusindia.gov.in/nada/index.php/catalog/42571",
        sourceLicense: "Government Open Data (NDSAP)",
        retrievedAt: new Date("2026-12-03T00:00:00Z"),
        boundaryVintage: "Census_2011",
        notes: "Nagpur district Census 2011 PCA baseline (14 tehsils, 9,892 sq km).",
      },
    });

    await client.demographicProfile.upsert({
      where: {
        districtId_year_dataset: {
          districtId: nagpur.id,
          year: 2020,
          dataset: "NFHS-5",
        },
      },
      update: {},
      create: {
        districtId: nagpur.id,
        level: "DISTRICT",
        year: 2020,
        dataset: "NFHS-5",
        sourceName: "National Family Health Survey (NFHS-5), MoHFW",
        sourceUrl: null,
        sourceLicense: "Public",
        retrievedAt: new Date("2026-12-03T00:00:00Z"),
        boundaryVintage: "Census_2011",
        notes: "NFHS-5 district factsheet. Data NOT YET LOADED — deferred placeholder.",
      },
    });

    let created = 0;
    let updated = 0;
    for (const { year, ...values } of POPULATION_HISTORY) {
      const exists = await client.populationHistory.findFirst({
        where: { districtId: nagpur.id, year },
      });
      if (exists) {
        // Re-runs repair existing rows with every value this row supplies
        // (population, source and, for 2011, sexRatio / literacy / density).
        // Optional fields a row does not list are absent from `values`, so
        // any value already stored for them is left alone.
        await client.populationHistory.update({
          where: { id: exists.id },
          data: values,
        });
        updated++;
        continue;
      }
      await client.populationHistory.create({
        data: { districtId: nagpur.id, year, ...values },
      });
      created++;
    }

    console.log(`Nagpur demographics seeded (PopulationHistory created=${created} updated=${updated})`);
  } finally {
    if (standalone) await client.$disconnect();
  }
}

if (require.main === module) {
  seedNagpurDemographics()
    .then(() => process.exit(0))
    .catch((e) => {
      console.error(e);
      process.exit(1);
    });
}
