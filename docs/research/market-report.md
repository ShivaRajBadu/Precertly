# Win small-practice prior auth through procedure-heavy specialties

**Yes, but only as a narrow, specialty-first product.** An AI prior-authorization (PA) SaaS for independent US practices with 2–20 providers is a sound startup for 2026–2027 if it targets medical and procedural PA (imaging, spine, orthopedics, pain, wound care, sleep, therapy) and stays out of the general "automate all PA" market. The pain is large and has not eased. Physicians still handle about **40 PAs a week, which takes 13 hours of physician and staff time**, and CMS itself puts the cost at about **$34,000 per provider per year** ([AMA](https://www.ama-assn.org/press-center/ama-press-releases/ama-survey-prior-authorization-reform-pledge-falls-short-physicians); [CMS](https://www.cms.gov/newsroom/blog/moving-prior-authorization-21st-century)). The timing is unusually good. Payer FHIR PA APIs become mandatory on **January 1, 2027**, the MIPS electronic-PA measure pays a bonus in 2027 and becomes mandatory in 2028, and the WISeR model has brought PA into traditional Medicare in six states. Funded competitors have mostly gone after payers, health systems, or pharma-funded drug access, which leaves the multi-payer small practice underserved. The window will not stay open long. athenahealth is building AI PA directly into the leading small-practice EHR. R1 bought Humata, which had just launched a no-integration tool for independents. Free pharma-funded tools have already commoditized drug PA. Payer APIs will eventually make plain "submission" trivial. The business works if its moat is clinical-documentation intelligence (matching chart evidence to payer criteria, preventing denials, and winning appeals) delivered through billing-company and EHR-marketplace channels. It fails as a horizontal fax-and-portal bot.

## The burden on a small practice adds up to a full-time employee

### Volume has stayed flat despite the reforms

The latest AMA survey of 1,000 physicians, fielded December 2025 and published May 2026, found no improvement:

- Physicians average **about 40 PAs per week** and **13 hours of physician and staff time**.
- **40% employ staff who work only on PA**.
- 32% say requests are often or always denied.
- **95% say PA delays care**, and 26% report a serious adverse event such as hospitalization, permanent impairment or death.
- Only **33% believe the 2025 insurer pledge will make a meaningful difference**.

Sources: [AMA](https://www.ama-assn.org/press-center/ama-press-releases/ama-survey-prior-authorization-reform-pledge-falls-short-physicians); [AMA](https://www.ama-assn.org/practice-management/prior-authorization/only-1-3-doctors-trusts-insurers-prior-authorization). Weekly volume per physician has barely moved across survey years: 41 in 2021, 39 in the 2024 survey, about 40 now ([AMA](https://www.ama-assn.org/practice-management/prior-authorization/fixing-prior-auth-nearly-40-prior-authorizations-week-way)). One AMA page cites 29% for serious adverse events, which is likely the prior year's figure.

### What that costs a 2–20 provider practice

CMS's own estimate is **$34,000 and 700 hours per provider per year** ([CMS](https://www.cms.gov/newsroom/blog/moving-prior-authorization-21st-century)). For a 2–20 provider practice that is roughly **$68K to $680K a year** in PA labor, and that figure is the core ROI anchor.

Take a five-physician practice:

- It handles about 195 PAs a week, close to 10,000 a year.
- That is about 65 staff-and-physician hours a week, or roughly 1.6 full-time employees.
- PA specialists earn about **$21.71/hour** on average ([Indeed](https://www.indeed.com/salaries/prior-authorization-specialist-Salaries,-US)), close to BLS medical-secretary wages of about $20.85/hour ([BLS](https://www.bls.gov/oes/2023/may/oes436013.htm)).

The headline pitch follows directly: "do the PA work of a full-time coordinator for a fraction of the cost."

### Most PA is still manual

Only **40% of medical PA transactions were electronic** in the 2025 CAQH Index, up from 31% in the 2023 edition ([CAQH](https://www.caqh.org/blog/2025-caqh-index-shows-u.s.-healthcare-avoided-258-billion-and-accelerated-automation-interoperability-and-ai-adoption)). The other 60% still run on fax, phone and portals, and small practices without EHR-native ePA are likely over-represented in that manual share.

### Denials and appeals are a second, underused value pool

Medicare Advantage plans made **about 53 million PA determinations in 2024**:

- 7.7% were denied.
- Only **11.5% of denials were appealed**.
- **80.7% of appeals were overturned** ([KFF](https://www.kff.org/medicare/medicare-advantage-insurers-made-nearly-53-million-prior-authorization-determinations-in-2024/)).

The first payer-published metrics under the CMS interoperability rule (2025 data) show higher standard-request denial rates: **12% in MA, 14% in Medicaid managed care and 18% in ACA plans**. Appeal overturn rates were 67%, 47% and 43% respectively ([KFF](https://www.kff.org/patient-consumer-protections/prior-authorization-metrics-provide-new-insights-into-insurer-practices-but-gaps-remain/)). The two datasets use different methods, so the gap is not a trend.

Both datasets point the same way: most challenged denials are reversed, yet almost nobody challenges them. Small practices drop appeals because they lack the staff to write them. Drafting appeals is the cheapest high-value feature an AI product can add.

### The market is real but slowly shrinking

**47.4% of physicians worked in practices of 10 or fewer in 2024**, the first year below half, down from 61.4% in 2012. Only 42.2% were in private practice ([AMA](https://www.ama-assn.org/practice-management/private-practices/smaller-share-doctors-private-practice-ever)).

A rough serviceable market is a few hundred thousand physicians across tens of thousands of practices. That is an order-of-magnitude estimate, not a count. No source gives the number of 2–20 physician practices, so NPPES/PECOS group-size data has to be pulled before any fundraising deck relies on a total addressable market (TAM).

The burden is concentrated by specialty:

- **Procedures and imaging:** PA applies to 97% of services in radiation oncology, 93% in cardiology and 91% in diagnostic radiology ([Radiology Business](https://radiologybusiness.com/topics/healthcare-management/healthcare-economics/prior-authorization-medicare-aetna-radiology-jama)).
- **Drugs:** dermatology, GI, rheumatology and oncology face the most drug PA ([PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC10403277)).

## Payer APIs and new Medicare PA create a 2027 opening

The regulatory calendar is the main "why now." It helps a provider-side startup more than it hurts one.

| Date | Event | Implication for a small-practice PA vendor |
|---|---|---|
| Jan 1, 2026 | CMS-0057-F decision timelines: 72 hours (urgent) and 7 days (standard) for MA, Medicaid/CHIP and federal-exchange plans, plus specific denial reasons ([CMS](https://www.cms.gov/newsroom/blog/moving-prior-authorization-21st-century)) | Faster decisions reward complete first submissions. Specific denial reasons make appeals easier to automate |
| Jan 1, 2026 | WISeR adds PA to traditional Medicare in NJ, OH, OK, TX, AZ and WA for services such as skin substitutes, spinal decompression, nerve stimulators and knee arthroscopy ([CMS](https://www.cms.gov/priorities/innovation/files/wiser-provider-fact-sheet.pdf); [DLA Piper](https://www.dlapiper.com/en-mx/insights/publications/2026/01/cms-wiser-model)) | New PA work in a payer segment that previously had almost none. A natural beachhead |
| Mar 31, 2026 | First public payer PA metrics ([Forvis Mazars](https://www.forvismazars.us/forsights/2026/04/cms-0057-f-preparing-for-prior-authorization-changes)) | Payer-by-payer denial data for routing and sales messaging |
| Jan 1, 2027 | Payer FHIR Prior Authorization, Provider Access and Payer-to-Payer APIs go live. No delay found as of late 2026 ([CMS](https://www.cms.gov/newsroom/fact-sheets/cms-interoperability-and-prior-authorization-final-rule-cms-0057-f)) | Small-practice EHRs without native Da Vinci CRD/DTR/PAS support need an intermediary |
| CY2027 / CY2028 | MIPS Electronic Prior Authorization measure: optional bonus in 2027, mandatory in 2028 ([AMA QPP fact sheet](https://www.ama-assn.org/system/files/2027-qpp-final-rule-fact-sheet.pdf)) | A direct incentive for MIPS-reporting practices. Note that it requires certified EHR technology (CEHRT) |
| ~Oct 1, 2027 (proposed) | CMS-0062-P extends PA interoperability to drugs. Comments closed June 15, 2026, and no final rule has been found ([CMS](https://www.cms.gov/newsroom/fact-sheets/2026-cms-interoperability-standards-prior-authorization-drugs-proposed-rule)) | Drug PA becomes more standardized, which strengthens the case against leading with drugs |

### WISeR's early performance

WISeR deserves special attention. Each state is run by one technology vendor (Cohere in TX, Genzeon in NJ, Humata in OK, Innovaccer in OH, Virtix in WA, Zyter in AZ), and vendors are **paid a share of averted spending** ([CMS WISeR FAQ](https://www.cms.gov/priorities/innovation/files/document/wiser-model-frequently-asked-questions); [Healthcare Uncovered](https://healthcareuncovered.substack.com/p/inside-cmss-troubling-wiser-vendor)).

FOIA-based secondary reporting suggests about **5,944 non-affirmations out of roughly 20,397 decisions** for two vendors through March 2026 ([Intelligibberish](https://intelligibberish.com/articles/2026-09-16-medicare-wiser-ai-prior-authorization-foia/)). That source is weak and CMS has published no official outcomes, so treat the figure as directional only. Wound-care, spine, pain and orthopedic practices in those six states now face payer-side AI on Medicare cases where they had none before.

### State laws add a rule-tracking job

States are layering on their own rules ([Georgetown CHIR](https://chir.georgetown.edu/prior-authorization-reform-heats-up/); [MDedge](https://mdedge.com/content/state-mandated-gold-card-programs-ease-prior-authorization-burdens-offer-little-relief-experts-say)):

- At least 18 states took PA action in 2025.
- At least 10 mandate gold-card programs.
- Texas, Maryland and Alabama restrict AI-driven denials.

Gold carding has delivered "little relief," and state laws do not reach self-funded ERISA plans. The 50-state patchwork of decision timelines, gold-card eligibility and auto-approval rules (Indiana auto-approves when an insurer misses its deadline) is something a small practice cannot track alone. That makes it a product feature.

### The headwind: payer-side reform

AHIP and BCBSA say participating insurers cut PA volume by **11% (about 6.5M requests), and by more than 15% in MA** ([Healthcare Dive](https://www.healthcaredive.com/news/insurer-prior-authorization-commitment-update-ahip-bcbsa/816819/)). The figures are self-reported and unaudited. Even if accurate, roughly 89% of volume remains, and the PAs that are removed are likely the easy ones. The payer pledge also commits to **real-time answers for 80% of ePA requests by 2027** ([TechTarget](https://www.techtarget.com/healthcarepayers/news/366626091/Major-health-plans-pledge-to-simplify-prior-authorizations)).

This is the core strategic tension. Reform shrinks the volume of easy, rules-based PA and turns submission into plumbing. What remains is complex, documentation-heavy cases where evidence assembly and appeals matter. A startup should build for that residual.

## Capital has bypassed the 2–20 provider multi-payer practice

The competitive map splits into clear segments. Almost none of the money is aimed at the target buyer.

| Segment | Key players (latest signal) | Threat to a small-practice medical-PA startup |
|---|---|---|
| Payer-side utilization management | Cohere ($90M Series C, about $200M total) ([Cohere](https://www.coherehealth.com/news/cohere-health-raises-90m-scale-ai-powered-services)); Anterior ($40M, Feb 2026) ([MedCity](https://medcitynews.com/2026/02/anterior-ai-health-plan/)); Availity AuthAI ([Availity](https://www.availity.com/authai/)) | Low as competitors. They raise the AI gap a provider needs to close |
| Health systems | Rhyme, Infinx, AKASA, Notable, Experian; Waystar bought Iodine for $1.25B ([SEC 10-K](https://www.sec.gov/Archives/edgar/data/0001990354/000199035426000011/way-20251231.htm)); Latent ($80M, 45+ systems) ([HLTH](https://hlth.com/insights/news/latent-raises-80m-for-ai-medication-approval-platform-2026-03-23)) | Low to medium. Enterprise pricing and a poor fit for 2–20 providers |
| Pharma-funded drug access | Forus/Tandem ($150M Series C at $3B, free to providers) ([Fierce Healthcare](https://www.fiercehealthcare.com/health-tech/forus-secures-150m-series-c-3b-valuation)); CoverMyMeds; Surescripts; Develop Health ($14.3M) ([MobiHealthNews](https://www.mobihealthnews.com/news/develop-health-garners-143m-ai-prior-authorization-platform)) | **High in drug PA.** Free tools push willingness to pay toward zero |
| Small-practice EHR | athenahealth: 80+ AI revenue-cycle features including PA (June 2026) ([BusinessWire](https://businesswire.com/news/home/20260603429867/en/athenahealth-Raises-the-Bar-on-Revenue-Cycle-Management-Performance-with-80-AI-native-Features-Designed-to-Eliminate-Manual-Revenue-Cycle-Work)); Humana FHIR ePA live across athenaOne with about 35K transactions a month ([HIT Consultant](https://hitconsultant.net/2026/11/04/humana-athenahealth-expand-electronic-prior-authorization-nationwide-fhir-athenaone/)) | **Highest platform threat** for athena customers |
| Direct small-practice entrants | Humata's no-EHR standalone tool for independents (June 2026, waitlist), now being folded into R1 ([Humata](https://www.humatahealth.com/resources/prior-authorization-independent-practices); [GlobeNewswire](https://www.globenewswire.com/news-release/2026/08/18/3346895/0/en/r1-to-acquire-humata-health-enhancing-phare-os-with-ai-powered-prior-authorization-automation-and-payer-provider-collaboration.html)); Silna ($27M, therapy and ABA) ([BusinessWire](https://www.businesswire.com/news/home/20250325542615/en)); Tennr; Coral; 1st Caliber MD | Medium. These validate the thesis. Humata's fate inside R1, an enterprise revenue-cycle (RCM) company, is the key unknown |

### Where the gap is

The gap is specific: **multi-payer medical, procedural, imaging and DME PA for 2–20 provider practices, especially those not on athenahealth.** Epic is the top ambulatory install at about 19.5%, followed by eClinicalWorks (11.9%) and athenahealth (6.9%) ([Definitive Healthcare](https://www.definitivehc.com/blog/top-ambulatory-ehr-systems)). That leaves large populations on eClinicalWorks, NextGen, ModMed, AdvancedMD and Tebra whose vendors' Da Vinci roadmaps are unknown.

### What incumbents leave unsolved

Even Epic's payer-platform lead says "the biggest challenge right now is still connectivity" ([Becker's](https://www.beckershospitalreview.com/digital-health/ai-far-from-fixing-prior-authorization-epic-exec-says/)). User reviews of the free rails show the same pain points:

- **CoverMyMeds:** failed submissions and wrong status displays ([SoftwareFinder](https://softwarefinder.com/emr-software/covermymeds/reviews)).
- **Availity Essentials:** staff still look up requirements and check status by hand ([VerifyTx](https://www.verifytx.com/blog/availity-reviews/)).
- **Waystar:** hidden fees and forced renewals ([Health AI Daily](https://healthaidaily.com/blog/best-ai-prior-authorization-software-small-practices-2026/)).

Status visibility, requirement lookup, packet completeness and transparent month-to-month pricing are concrete openings.

### Exits exist

The likely acquirers are RCM consolidators (Waystar bought Iodine; R1 bought Humata), EHR and e-prescribing companies (DrFirst bought Myndshft) and networks (Availity) ([Fierce Healthcare](https://www.fiercehealthcare.com/health-tech/drfirsts-acquisition-myndshft-will-improve-access-specialty-medications-company-says)). A focused small-practice PA company with a few hundred practices and payer-criteria libraries is a plausible tuck-in.

The same fact cuts the other way. The strongest outcome is probably a strategic acquisition, not a stand-alone IPO.

## Owners sign, managers champion, billing companies distribute

### Three people decide

In a 2–20 provider practice:

- **The physician-owner or managing partner** signs, and is moved by ROI, denials, patient abandonment and burnout.
- **The practice manager** is the champion who evaluates and owns the tool, and cares about staff hours, turnover and visibility.
- **PA coordinators, MAs and referral staff** are daily users. They fear replacement, so the product should be framed as a copilot.

No published survey confirms this split. It is inferred from how small practices operate, so discovery interviews must test it.

### Channel partners hold the scale

**Billing and RCM companies, MSOs and IPAs** are both a channel and a multi-practice buyer. Billing firms charge **4–10% of collections, with 5–8% typical**, and already handle front-end revenue-cycle work for small practices ([Carepatron](https://www.carepatron.com/blog/how-much-do-medical-billing-services-cost/)). One billing-company partner can bring dozens of practices.

### Pricing sits between two anchors

| Option | Cost |
|---|---|
| Offshore virtual staff | $8–15/hour ([HelpSquad](https://helpsquad.com/healthcare/prior-authorization/); [Wing](https://wingassistant.com/virtual-prior-authorization-specialist)) |
| Outsourced PA | As low as $4 per auth, or about $500/month for small practices ([Outsource Strategies](https://www.outsourcestrategies.com/medical-billing/insurance-authorizations.htm)) |
| In-house manual work | About $10 per PA ([OnEdge](https://onedge.co/blog/prior-authorizations-are-costing-your-medical-practice-big-bucks)) |
| Published small-vendor AI PA prices | $249/provider/month with unlimited auths; $800/month plus $2,500 setup for up to three physicians; $5–15 per request ([Health AI Daily](https://healthaidaily.com/blog/best-ai-prior-authorization-software-small-practices-2026/)) |

All of these are vendor or marketing figures, not verified list prices.

### Recommended pricing

A defensible structure is **$250–400 per provider per month with included volume, plus a per-auth overage**. At about 40 PAs a week that works out to roughly $1.50–2.50 per auth, below offshore labor. On top of that, add a premium **managed tier** in which the vendor's staff handle complex PAs, peer-to-peer preparation and appeals, which competes head-on with outsourcers.

At $300 per provider per month, a five-provider practice pays $18K a year, against a CMS-implied burden of about $170K. That is an easy ROI story even with a 50% haircut.

Outcome-based pricing (per approved auth) should be an option, not the default. It ties revenue to payer behavior and rewards cherry-picking easy cases.

### Go-to-market sequence

Distribution should run in this order:

1. **Founder-led sales to 10–20 design partners** in one specialty and state cluster.
2. **White-label or revenue-share deals with billing companies and MSOs.**
3. **EHR marketplace listings:** athenahealth's 800+-endpoint developer program first ([athenahealth](https://www.athenahealth.com/developer-portal)), then ModMed, eClinicalWorks and NextGen.
4. **Specialty societies and MGMA/AAPC practice-manager communities.**

The message that resonates is factual, not inflammatory: "payers use AI; now your team does too," backed by the AMA finding that most physicians worry payer AI is raising denials ([AMA](https://www.ama-assn.org/press-center/ama-press-releases/physicians-concerned-ai-increases-prior-authorization-denials)).

## Portal terms and liability matter more than HIPAA paperwork

### HIPAA and BAAs are solvable

HIPAA compliance is table stakes, and the pieces exist:

- **OpenAI** signs BAAs for API use provisioned with Zero Data Retention or Modified Abuse Monitoring, on listed endpoints only ([OpenAI](https://help.openai.com/en/articles/20001069-hipaa-eligible-products-and-functionality)).
- **Anthropic** requires a BAA for PHI. Some features are reportedly excluded, which should be confirmed in Anthropic's own documentation ([Anthropic](https://privacy.claude.com/en/articles/8114513-can-i-use-anthropic-s-products-in-connection-with-protected-health-information)).

The minimum launch stack:

- A BAA with every practice.
- Downstream BAAs with the LLM, cloud, e-fax and OCR vendors.
- A Security Rule risk analysis.
- Audit logs, role-based access control and encryption.
- SOC 2 Type I at launch and **Type II within about 12 months**, because billing-company and MSO partners will ask for it.

### Portal automation is the sharper risk

**Availity's Organization Access Agreement explicitly prohibits "web bots" and "screen scraping"** and lets Availity suspend access ([Availity OAA](https://essentials.availity.com/availity/documents/Availity_OAA.pdf)). Availity has said publicly that it is removing bot access ([Availity blog](https://www.availity.com/blog/why-apis-are-better-than-bots/)). A browser-agent startup that gets a client practice locked out of Availity has destroyed its own customer.

The sanctioned alternative is **Availity Extend**, introduced in April 2026 and expanded in November. It offers REST APIs, a sandbox and Model Context Protocol access for authorization workflows ([Healthcare Dive](https://www.healthcaredive.com/press-release/20260427-availity-introduces-availity-extendtm-to-power-secure-healthcare-automation/); [Healthcare Dive](https://www.healthcaredive.com/press-release/20261115-availity-extend-securely-opens-the-nations-largest-health-intelligence-net-1/)).

Terms for other portals (UHC, NaviNet, Cigna, eviCore, Carelon) were not reviewed and must be checked before automating any of them. Until then the submission layer should be pluggable:

- Payer FHIR PAS APIs and Availity Extend where available.
- E-fax, which works everywhere.
- **Human-assisted portal entry**, not autonomous bots.

### EHR integration is unevenly mapped

athenahealth's APIs are mature, but production access requires partnership terms that are not published. Terms for eClinicalWorks, NextGen, ModMed, AdvancedMD and Tebra were not verified.

The MVP therefore should not depend on deep integration. Reading the chart through a lightweight browser extension or document upload, then using APIs where available, follows Humata's zero-integration approach and avoids months of marketplace negotiation.

One trap: the MIPS ePA bonus requires submission through certified EHR technology. A third-party tool may not earn the practice that credit, so do not promise it until confirmed.

### Liability is the existential risk

If an AI-drafted letter misstates a clinical fact on a Medicare or Medicaid case, it could create **False Claims Act exposure** for the practice and reputational ruin for the vendor. This is an inference that needs legal review.

The design must enforce several controls:

- Every clinical statement cites source chart text.
- The model never invents facts.
- A clinician reviews and attests to every submission.
- Contracts carry limitation-of-liability, indemnity and E&O/cyber coverage.

Laws like California SB 1120 bar payers from denying care based solely on AI ([Fenwick](https://www.fenwick.com/insights/publications/californias-sb-1120-regulates-ai-in-health-plan-utilization-review-and-management-activities-starting-in-january)). They regulate payer determinations, not provider-side document preparation. Still, messaging should never suggest the AI decides medical necessity. "AI prepares, your clinicians decide" is both the legal posture and the sales line.

### Commoditization is the structural risk

Two forces cap a vendor whose only value is getting a form to a payer:

- If payer APIs and real-time answers work as promised by 2027–2028, submission becomes a commodity.
- If athenahealth's built-in AI is good enough, athena practices will not pay twice.

The moat has to be the parts that stay hard: payer-criteria libraries, chart-to-criteria evidence mapping, denial prediction, appeal drafting, and per-payer, per-state rule tracking.

## A spine, pain and orthopedic wedge in WISeR states, tested in 90 days

### The wedge

**Recommended MVP:** a "PA evidence copilot" for independent **orthopedic, spine, pain-management and wound-care practices (5–20 providers) in WISeR states**, starting with Texas, New Jersey and Ohio, and focused on practices not on athenahealth.

The fit comes from several directions:

- These specialties carry heavy procedural and imaging PA, including radiology benefit manager (RBM)-managed MRI and CT through eviCore and Carelon.
- WISeR has just added traditional-Medicare PA for exactly their services: spinal decompression, nerve stimulators, knee arthroscopy and skin substitutes ([CMS](https://www.cms.gov/priorities/innovation/files/wiser-provider-fact-sheet.pdf)).
- Pharma-funded free tools do not reach procedural PA.
- Texas adds a gold-card program and a ban on automated denials without human review ([AMA](https://www.ama-assn.org/practice-management/prior-authorization/new-physician-gold-card-law-will-cut-prior-authorization)), which feeds rule-tracking features.

**What the MVP does:**

- Takes an order plus chart documents.
- Pulls the applicable payer policy for the top 10 payers in the specialty, plus WISeR criteria.
- Maps cited chart evidence to each criterion and flags what is missing before submission.
- Drafts the letter of medical necessity and the payer questionnaire answers.
- Outputs a submission-ready packet via e-fax or API, with a human-assisted portal fallback.
- Tracks status to decision.
- Drafts appeals from the payer's now-mandated specific denial reason.

Appeals are deliberately in scope from day one. They are where the 67–81% overturn rates sit.

**Alternative wedges** if the spine/ortho hypothesis fails:

- **Sleep medicine and cardiology imaging:** high PA rates. Cardiology carries more hospital-consolidation risk.
- **Outpatient therapy:** contested by Silna.
- **Biologic-heavy dermatology, rheumatology or GI:** avoid as a lead, because free drug-PA tools dominate.

### The 90-day validation plan

| Days | Goal | Activities | Exit evidence |
|---|---|---|---|
| 1–30 | Confirm pain and buyer | 40+ interviews with practice managers and owners in target specialties and states. 5+ conversations with billing companies or MSOs. Time-and-motion shadowing of PA staff at 3 practices. Pull NPPES/PECOS counts for 2–20 provider practices in the target specialties and states. Execute BAAs with an LLM provider and an e-fax vendor. Verify athena, ModMed and eClinicalWorks partner terms and the major portals' automation terms | At least 60% of interviewed managers rank PA in their top-two admin pains. Measured minutes per PA and denial rates at 3 sites. A sized serviceable market |
| 31–60 | Prove the copilot works on real cases | Concierge MVP: AI drafts packets and appeals, the founding team reviews them, practice staff attest and submit. 5–8 design partners, on paid pilots at a nominal fee or free with a signed conversion price. Build criteria libraries for the top 10 payers plus WISeR | At least 200 real PAs processed. At least 50% reduction in staff minutes per PA. First-pass approval at or above the practice's baseline. Zero fabricated clinical statements in audit |
| 61–90 | Prove willingness to pay and a channel | Convert pilots to $250–400 per provider per month contracts. Run one billing-company or MSO white-label pilot. Draft the SOC 2 Type I plan. Test the "AI prepares, you decide" and "fight payer AI" messages on a landing page with specialty-society lists | At least 3 paying practices or $5K+ MRR. At least 1 channel partner with a signed LOI covering 10+ practices. 30–40% pilot-to-paid conversion |

### Kill criteria

Stop or pivot to a different specialty or channel by day 90 if any of these hold:

- Staff time savings come in under 30%.
- Practices will not pay above $150 per provider per month.
- Most target practices turn out to be on athenahealth and satisfied with its built-in AI.
- Every payer that matters bans the fallback submission channels.

These thresholds are recommendations, not sourced benchmarks. Their purpose is to force a decision before burning a seed round on a market that cannot be reached.

## Conclusion

The opportunity runs against the regulatory story. The 2027 FHIR mandate and the insurer pledge are meant to make PA easier, and they will gradually erode any business built on moving paperwork from a fax machine to a payer. What reform will not erase is the evidentiary fight: payers are adopting AI review (WISeR vendors are paid on averted spending), denial reasons must now be specific, and appeals overturn most denials that are actually challenged. A small-practice vendor should therefore position itself as the practice's counter-AI, building evidence and appeals, rather than as a submission pipe. That positioning also survives the commoditization of submission that a pure ePA connector cannot.

The decisive variables are distribution and speed, not technology. athenahealth already owns a large share of the target segment and is adding AI features. Humata showed the exact no-integration product and was absorbed by an enterprise RCM firm within months. The prize is the non-athena practices and the billing companies that serve them, and it goes to whoever locks in specialty payer-criteria libraries and channel partnerships before the 2028 MIPS mandate and maturing payer APIs reset expectations. A founder who can sign two billing-company partners in a WISeR state within the first two quarters has a real company. One who cannot is building a feature that an EHR will eventually ship.
