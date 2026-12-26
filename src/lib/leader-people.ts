/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// One entry per person. A state minister who is also an MLA has two rows,
// often spelled differently ("P. M. Narendraswamy", "P.M. Narendraswamy"),
// and was counted twice (Mandya: 17 for 15 people, Dec 2026 audit). Two
// people can also share a name: M. Krishnappa is the MLA for Bangalore
// South (BJP) and another is the MLA for Vijay Nagar (INC), so rows are
// joined only when neither the seat nor the party says otherwise.

interface PersonRow {
  name: string;
  role: string;
  tier: number;
  party?: string | null;
  constituency?: string | null;
}

/** `also`: the same person's other office, shown on the same card. */
export type Person<T> = T & { also?: T };

const nameKey = (name: string) => name.toLowerCase().replace(/[.\s]+/g, "");

const differ = (a?: string | null, b?: string | null) => Boolean(a?.trim() && b?.trim() && a.trim() !== b.trim());

/** The office a person is known by: a chief minister stays with the state, anyone else with the seat voters filled. */
const leads = (l: PersonRow) => (/^(deputy )?chief minister\b/i.test(l.role.trim()) ? 2 : l.constituency?.trim() ? 1 : 0);

export function onePerPerson<T extends PersonRow>(rows: readonly T[]): Person<T>[] {
  const people: Person<T>[] = [];
  for (const row of rows) {
    const at = people.findIndex(
      (p) => nameKey(p.name) === nameKey(row.name) && !differ(p.constituency, row.constituency) && !differ(p.party, row.party),
    );
    if (at === -1) {
      people.push(row);
      continue;
    }
    const known = people[at];
    // The same office written twice ("Prime Minister", "Prime Minister of India").
    if (known.tier === row.tier || known.also) continue;
    people[at] = leads(row) > leads(known) ? { ...row, also: known } : { ...known, also: row };
  }
  return people;
}
