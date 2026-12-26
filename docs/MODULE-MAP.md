# Module map

48 topics in six groups. A topic has one name, one emoji and one colour,
the same in the menu, the title, the tiles and the search. Routes (slugs)
never change.

| Group | Topics (emoji, slug → name, colour) | The question it answers |
|---|---|---|
| Today | 📊 overview → Overview (blue) · 📰 news → News (blue) · ⚠️ alerts → Alerts & warnings (rose) · 🌦️ weather → Weather & rain (sky) · 📅 holidays → Holidays 2027 (orange) | What is happening in my district today? |
| Who runs it | 👥 leadership → Leaders & officers (indigo) · 🗳️ elections → Elections (violet) · 🏘️ gram-panchayat → Village councils (teal) · ⚖️ courts → Courts (violet) · 👮 police → Police & safety (blue) · 🧭 scorecard → How is my district doing? (teal) | Who is in charge, and are they doing their job? |
| Money | 💰 finance → Budget (amber) · 🏗️ infrastructure → Government projects (orange) · 📑 tenders → Govt contracts (tenders) (indigo) · 🏭 industries → Local industries (amber) · 🪙 income → Income & banks (amber) · 🧺 made-here → Made here (lime) | Where does the money go? |
| Daily life | 🚰 jjm → Tap water (sky) · 🌊 water → Dams & rivers (cyan) · 💧 groundwater → Water under the ground (sky) · ⚡ power → Power cuts (yellow) · 🚌 transport → Buses & trains (indigo) · 🚦 road-safety → Road safety (orange) · 🏥 health → Hospitals & health (rose) · 👶 family-health → Family health (pink) · 🎓 schools → Schools (violet) · 🌾 crops → Crop prices (green) · 🚜 farm → Farm & soil advice (lime) | Do I have water, power, a bus, a doctor, a school, a fair crop price? |
| Get help | 📞 citizen-corner → Helplines & your rights (pink) · 🧾 services → How to get certificates (teal) · 🏢 offices → Govt offices near you (sky) · 📋 schemes → Govt schemes (violet) · 🏠 housing → Housing schemes (orange) · 📝 exams → Exams & jobs (violet) · 💼 find-work → Find work (teal) · 🌱 responsibility → What you can do (green) · 📜 file-rti → Ask the government (RTI) (amber) · 🏛️ rti → RTI replies tracker (indigo) | What can I get, who do I call, and how do I apply? |
| About | 📈 population → People (census) (teal) · 🌳 trees → Trees & forest (green) · 🌡️ climate → Is it getting hotter? (rose) · 🗺️ map → Map (green) · 🏰 places → Old places to see (violet) · 🌟 famous-personalities → Famous people (amber) · 🧩 quiz → Quiz: know your district (indigo) · 🤝 contributors → Supporters (pink) · 🔗 data-sources → Where our data comes from (blue) · 🕒 update-log → What changed and when (teal) | What is my district like, and can I trust these figures? |

A topic with nothing to show is left out of the menu and listed once, at its
end, under "Not collected yet".

## Topics people mix up

Each links to the other at the end of its page.

| Pair | The difference |
|---|---|
| Govt offices near you / How to get certificates | where an office is and when it is open / the steps and documents |
| Tap water (JJM) / Dams & rivers | home connections / storage and canals |
| Helplines & your rights / What you can do | numbers to call / actions you can take |
| Govt schemes / Housing schemes | every scheme / homes only |
| Ask the government (RTI) / RTI replies tracker | write a request / see how requests are answered |
| Dams & rivers / Water under the ground | what the dams hold / whether wells take out more than the rain puts back |
| Hospitals & health / Family health | where to go / how mothers, children and homes are doing |
| Exams & jobs / Find work | government exams with dates / where to look for work |
| Weather & rain / Is it getting hotter? | today and the days ahead / every year since 1960 |
| Local industries / Made here | companies and factories / what the district is known for |
| News / Alerts & warnings | what the papers say / official warnings to act on |

## Topics that read checked files

`holidays`, `scorecard`, `income`, `made-here`, `groundwater`, `family-health`,
`road-safety`, `find-work`, `trees`, `climate`, `places` and `quiz` (added
December 2026) read files in the repository, not the database. Where each comes from, how
to add a year and which run out: `docs/RUNBOOKS/facts-files.md`.

## Where it lives in the code

- `src/lib/constants/sidebar-modules.ts`: groups, order, emoji, line icon,
  `related` topics and how old the data of a topic may get.
- `src/lib/design/hues.ts`: the 14 colours (mirrored in `globals.css`) and the
  colour of each topic. Topics that link to each other differ in colour.
- `moduleNames`, `moduleDescriptions` and `moduleGroups` in
  `src/dictionaries/<en|hi|kn>.json`: every name a visitor reads.
- `src/components/layout/RelatedModules.tsx`: "See also" at the end of a page.
