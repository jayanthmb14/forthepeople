# Module map

36 topics in six groups. The groups are the tabs of a district. A topic has
the same name in the tab, the page title and the browser title. Routes
(slugs) never change.

| Tab | Topics (slug → name) | The question it answers |
|---|---|---|
| Today | overview → Overview · news → News · alerts → Alerts & warnings · weather → Weather & rain | What is happening in my district today? |
| Who runs it | leadership → Leaders & officers · elections → Elections · gram-panchayat → Village councils · courts → Courts · police → Police & safety | Who is in charge, and are they doing their job? |
| Money | finance → Budget · infrastructure → Projects being built · tenders → Govt contracts (tenders) · industries → Local industries | Where does the money go? |
| Daily life | jjm → Tap water (JJM) · water → Dams & rivers · power → Power cuts · transport → Buses & trains · health → Hospitals & health · schools → Schools · crops → Crop prices · farm → Farm & soil advice | Do I have water, power, a bus, a doctor, a school, a fair crop price? |
| Get help | citizen-corner → Helplines & your rights · services → How to get certificates · offices → Govt offices near you · schemes → Govt schemes · housing → Housing schemes · exams → Exams & jobs · responsibility → What you can do · file-rti → Ask the government (RTI) · rti → RTI replies tracker | What can I get, who do I call, and how do I apply? |
| About | population → People (census) · map → Map · famous-personalities → Famous people · contributors → Supporters · data-sources → Where our data comes from · update-log → What changed and when | What is my district like, and can I trust these figures? |

A topic with nothing to show is left out of the tabs and listed once, under
"Not collected yet", in All topics.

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

- `src/lib/constants/sidebar-modules.ts`: groups, order, `related` topics and
  how old the data of a topic may get.
- `moduleNames`, `moduleDescriptions` and `moduleGroups` in
  `src/dictionaries/<en|hi|kn>.json`: every name a visitor reads.
- `src/components/layout/RelatedModules.tsx`: "See also" at the end of a page.
