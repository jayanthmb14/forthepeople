# Module map

36 topics in six groups. A topic has one name, one emoji and one colour,
the same in the menu, the title, the tiles and the search. Routes (slugs)
never change.

| Group | Topics (emoji, slug → name, colour) | The question it answers |
|---|---|---|
| Today | 📊 overview → Overview (blue) · 📰 news → News (blue) · ⚠️ alerts → Alerts & warnings (rose) · 🌦️ weather → Weather & rain (sky) | What is happening in my district today? |
| Who runs it | 👥 leadership → Leaders & officers (indigo) · 🗳️ elections → Elections (violet) · 🏘️ gram-panchayat → Village councils (teal) · ⚖️ courts → Courts (violet) · 👮 police → Police & safety (blue) | Who is in charge, and are they doing their job? |
| Money | 💰 finance → Budget (amber) · 🏗️ infrastructure → Projects being built (orange) · 📑 tenders → Govt contracts (tenders) (indigo) · 🏭 industries → Local industries (slate) | Where does the money go? |
| Daily life | 🚰 jjm → Tap water (JJM) (sky) · 🌊 water → Dams & rivers (cyan) · ⚡ power → Power cuts (yellow) · 🚌 transport → Buses & trains (indigo) · 🏥 health → Hospitals & health (rose) · 🎓 schools → Schools (violet) · 🌾 crops → Crop prices (green) · 🚜 farm → Farm & soil advice (lime) | Do I have water, power, a bus, a doctor, a school, a fair crop price? |
| Get help | 📞 citizen-corner → Helplines & your rights (pink) · 🧾 services → How to get certificates (teal) · 🏢 offices → Govt offices near you (slate) · 📋 schemes → Govt schemes (violet) · 🏠 housing → Housing schemes (orange) · 📝 exams → Exams & jobs (violet) · 🌱 responsibility → What you can do (green) · 📜 file-rti → Ask the government (RTI) (amber) · 🏛️ rti → RTI replies tracker (indigo) | What can I get, who do I call, and how do I apply? |
| About | 📈 population → People (census) (teal) · 🗺️ map → Map (green) · 🌟 famous-personalities → Famous people (amber) · 🤝 contributors → Supporters (pink) · 🔗 data-sources → Where our data comes from (slate) · 🕒 update-log → What changed and when (slate) | What is my district like, and can I trust these figures? |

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
| News / Alerts & warnings | what the papers say / official warnings to act on |

## Where it lives in the code

- `src/lib/constants/sidebar-modules.ts`: groups, order, emoji, line icon,
  `related` topics and how old the data of a topic may get.
- `src/lib/design/hues.ts`: the 14 colours (mirrored in `globals.css`) and the
  colour of each topic. Topics that link to each other differ in colour.
- `moduleNames`, `moduleDescriptions` and `moduleGroups` in
  `src/dictionaries/<en|hi|kn>.json`: every name a visitor reads.
- `src/components/layout/RelatedModules.tsx`: "See also" at the end of a page.
