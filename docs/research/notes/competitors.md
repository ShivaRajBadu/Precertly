# Competitive Landscape: AI / Automated Prior Authorization (US, as of Dec 2026)

Researcher note: about 30 searches and fetches. Fierce Healthcare and BusinessWire pages returned 403, so some primary releases were seen only through search-result summaries and secondary coverage. Treat funding totals marked "(unverified)" with caution. Several "best PA software" roundups are written by vendors (Silna, Honey Health, VerifyTx, OmniMD, etc.) and are biased.

## Q1: Competitor profiles (what they do, which side they sell to, funding, customers, pricing)

### Takeaway
The best-funded AI PA companies sell to payers (Cohere, Anterior, Availity AuthAI), to health systems (Rhyme, Latent, Humata before R1, Infinx, AKASA, Experian, Waystar/Iodine) or to biopharma-funded medication access (Forus/Tandem, Develop Health, Infinitus, CoverMyMeds, Surescripts). Three groups of products touch small practices today:
- Free medication-PA rails (CoverMyMeds, Surescripts, Availity's free portal).
- Features built into practice EHRs (athenahealth).
- A few newer products: Humata's standalone no-EHR tool, Silna for therapy/ABA specialty practices, and small vendors such as 1st Caliber MD.

### Cited Findings

**Payer-side (utilization management / clinical review)**
- **Cohere Health:** payer-side AI PA decisioning for health plans.
  - $90M Series C, May 14, 2025, led by Temasek (Deerfield, Define, Flare, Longitude, Polaris participating); about $200M total raised — [Cohere Health](https://www.coherehealth.com/news/cohere-health-raises-90m-scale-ai-powered-services); [Becker's](https://www.beckershospitalreview.com/disruptors/cohere-health-raises-90m-5-notes/)
  - CB Insights shows an unexplained Sept 2025 "acquired" status. This is unverified and most likely reflects Cohere's own acquisition of ZignaAI (payment integrity) in Sept 2025 — [CB Insights](https://cbinsights.com/company/cohere-health); [IntuitionLabs](https://intuitionlabs.ai/articles/cohere-health-ai-prior-authorization)
  - Cohere's AI PA is built into Epic Payer Platform — [Becker's](https://beckershospitalreview.com/ehrs/epic-cohere-expedite-prior-authorizations.html)
  - Practices cannot buy it. Providers benefit only if their payers have contracted with Cohere — [Health AI Daily](https://healthaidaily.com/blog/best-ai-prior-authorization-software-small-practices-2026/)
- **Anterior (formerly Co:Helm):** AI clinical reasoning for health-plan PA and utilization review.
  - $40M round (Series B per CB Insights) in Feb 2026. Investors: Sequoia, NEA, FPV, Kinnevik. Total about $63–64M — [MedCity News](https://medcitynews.com/2026/02/anterior-ai-health-plan/); [Fierce Healthcare](https://www.fiercehealthcare.com/ai-and-machine-learning/payer-ai-company-anterior-banks-40m-funding-round)
  - Earlier rounds: $20M Series A, June 2024 — [HIT Consultant](https://hitconsultant.net/2024/06/10/anterior-secures-20m-to-streamline-healthcare-administration-with-genai)
  - Customers per CB Insights (aggregator): Geisinger Health Plan, HealthHelp, MedWatch. Also integrated into HealthEdge GuidingCare, which is used by more than 70 health plans — [CB Insights](https://www.cbinsights.com/company/co-helm/customers)
- **Basys.ai:** generative AI PA for health plans and providers. $2.4M pre-seed, Aug 2023; backers include Lilly Ventures, Mayo Clinic and Nina Capital. No later round found — [PR Newswire](https://www.prnewswire.com/news-releases/basysai-raises-an-oversubscribed-pre-seed-funding-round-to-facilitate-seamless-prior-authorization-for-health-plans-and-members-301900942.html)
- **Itiliti Health:** medical policy management, PA routing and clinical decision support, mainly for payers. No funding data found.
- **Optum** launched an AI PA platform for payers in Feb 2026, aimed at CMS-0057 compliance. It claims 56% shorter review times with a human in the loop. This comes from a search summary only and is unverified.

**Networks / clearinghouses (both sides)**
- **Availity:**
  - **Essentials** is a free multi-payer provider portal; **Essentials Pro** is a paid tier with no public price — [Health AI Daily](https://healthaidaily.com/blog/best-ai-prior-authorization-software-small-practices-2026/)
  - **AuthAI** is part of Availity's Intelligent Utilization Management product, which is sold to payers. It uses analytical (not generative) AI and does not auto-approve or deny — [Availity AuthAI](https://www.availity.com/authai/)
  - AuthAI works only where a payer has turned it on — [Health AI Daily](https://healthaidaily.com/blog/best-ai-prior-authorization-software-small-practices-2026/)
  - Jan 2026: partnered with Abridge on real-time PA at the point of conversation — [Fierce Healthcare](https://www.fiercehealthcare.com/ai-and-machine-learning/jpm26-abridge-teams-availity-scale-real-time-prior-authorization)
  - Nov 2026: **Availity Extend** opens its network to third-party AI platforms. Prior auth is among the first workflows. This could be an on-ramp for startups — [Healthcare Dive press release](https://www.healthcaredive.com/press-release/20261115-availity-extend-securely-opens-the-nations-largest-health-intelligence-net-1/)
  - Aug 2025: Availity and Onyx launched a turnkey product for the CMS PA API rule — [AJMC](https://www.ajmc.com/view/availity-onyx-launch-turnkey-solution-to-meet-prior-authorization-interoperability-rule)
- **Waystar** (public company; sells RCM to providers):
  - Acquired Iodine Software for $1.25B enterprise value, announced July 2025 and closed Oct 1, 2025 ($1.26B purchase price per the 10-K). Waystar named generative AI for prior authorizations as a target use — [SEC 10-K](https://www.sec.gov/Archives/edgar/data/0001990354/000199035426000011/way-20251231.htm); [Fierce Healthcare](https://www.fiercehealthcare.com/health-tech/waystar-buy-iodine-software-125b-boost-ai-enabled-revenue-cycle-management)
  - Its "Auth Accelerate" PA product is bundled with the RCM suite and has no standalone price. Vendor claims: 85% auto-approval, 70% faster submissions. A roundup calls it a poor standalone fit for 1–3 provider practices — [Health AI Daily](https://healthaidaily.com/blog/best-ai-prior-authorization-software-small-practices-2026/)
- **Experian Health:** enterprise PA module for health systems consolidating revenue-cycle work. Listed on KLAS's PA vendor page — [KLAS](https://klasresearch.com/compare/prior-authorization/485); [VerifyTx roundup](https://www.verifytx.com/best-prior-authorization-software/)
- **Myndshft:** real-time medical benefit checks and automated PA software, sold as SaaS. DrFirst acquired it in April 2024 to target specialty-drug PA — [Fierce Healthcare](https://www.fiercehealthcare.com/health-tech/drfirsts-acquisition-myndshft-will-improve-access-specialty-medications-company-says)
  - A roundup estimates about $750/month for a 1–2 provider specialty practice. This is an estimate, not a published price — [Health AI Daily](https://healthaidaily.com/blog/best-ai-prior-authorization-software-small-practices-2026/)
- **Valer** (formerly Voluware): provider-side PA workflow. Last known raise $7.5M, March 2023; investors include DrFirst and HCAP Partners — [CB Insights](https://www.cbinsights.com/compare/myndshft-vs-voluware)

**Pharmacy / medication PA rails**
- **CoverMyMeds** (McKesson):
  - Free to providers; funded by payers, PBMs and pharma. Claims 900k+ provider users and 350+ EHR integrations. Covers procedural PA poorly — [Health AI Daily](https://healthaidaily.com/blog/best-ai-prior-authorization-software-small-practices-2026/)
  - AmeriHealth stopped accepting CoverMyMeds submissions Aug 1, 2025 and moved to Surescripts — [AmeriHealth](https://provcomm.amerihealth.com/pnc-ah/news/Pages/CoverMyMeds-discontinued-on-August-1-2025-sign-up-for-Surescripts-Prior-Authorization-Portal-today.aspx)
- **Surescripts:**
  - May 2026: expanded its Prior Authorization Automation — [BusinessWire](https://www.businesswire.com/news/home/20260520316821/en/)
  - Sept 2026: partnered with Oracle Health to embed PA automation in the Oracle workflow — [BusinessWire](https://secure.businesswire.com/news/home/20260924436559/en/Surescripts-Oracle-Health-Partner-to-Help-Clear-Prescription-Barriers-for-Patients-Nationwide)
  - CVS Caremark uses Surescripts Touchless PA for select specialty drugs — [CVS Health](https://www.cvshealth.com/news/pbm/cvs-caremark-advances-prior-authorization-to-get-specialty-medications-to-patients-faster.html)
- **Forus (formerly Tandem):** AI agent per prescription covering PA, appeals, affordability and pharmacy routing. Free to providers and patients; paid for by biopharma.
  - Jan 2026: Bloomberg reported a $1B valuation — [Bloomberg](https://www.bloomberg.com/news/articles/2026-01-26/ai-for-prescriptions-startup-tandem-lands-1-billion-valuation)
  - May 2026: reportedly raised $160M — [citybiz](https://www.citybiz.co/article/845561/forus-raises-160m-to-enable-faster-access-to-prescription-drugs/)
  - Sept 8, 2026: $150M Series C at a $3B valuation, led by Bain Capital Ventures; about $300M total — [Fierce Healthcare](https://www.fiercehealthcare.com/health-tech/forus-secures-150m-series-c-3b-valuation); [MedCity](https://medcitynews.com/2026/09/forus-secures-150m-series-c-reaches-3b-valuation/)
  - Round labels and totals conflict across sources (unverified).
  - This free model directly competes with any paid medication-PA offer to small practices.
- **Develop Health:** generative AI for medication PA and benefits checks. $14.3M Series A, Aug 20, 2025, led by Wing VC; $17.6M total. Axios reported $14.25M — [MobiHealthNews](https://www.mobihealthnews.com/news/develop-health-garners-143m-ai-prior-authorization-platform); [MedCity](https://medcitynews.com/2025/08/develop-health-prior-authorization-funding/)
  - Customer names could not be retrieved; the BusinessWire page returned 403.
- **Infinitus:** voice AI that calls payers for benefit verification and PA status, mainly for pharma hub services and health systems.
  - $51.5M Series C led by a16z, Oct/Nov 2024 (sources differ on the month); about $102.9M total — [MobiHealthNews](https://www.mobihealthnews.com/news/infinitus-systems-raises-515m-automating-healthcare-calls)
  - Reportedly powers agents inside OpenAI for Healthcare and Google Gemini for Healthcare. Lower-quality source — [Wisevoter](https://wisevoter.com/world/us/2026/12/01/infinitus-ai-agents-openai-google-healthcare)
- **Banjo Health:** pharmacy PA automation for PBMs and payers. Series A over $5M, July 2021, led by Epsilon Health Investors. Some sources say $7M total (unverified) — [Crunchbase](https://www.crunchbase.com/organization/banjo-health)
- **Latent Health:** clinical reasoning engine for medication PA inside health systems.
  - $80M Series A, March 2026, co-led by Spark Capital and Transformation Capital (Conviction and McKesson Ventures participating) — [HLTH](https://hlth.com/insights/news/latent-raises-80m-for-ai-medication-approval-platform-2026-03-23); [BusinessWire](https://www.businesswire.com/news/home/20260330515802/en)
  - Grew from 4 to more than 45 health-system partners in a year (company claim).

**Health-system / large-provider PA automation**
- **Rhyme** (formerly PriorAuthNow): provider-payer PA network for large health systems and multi-specialty groups.
  - Last round: $25M Series C, Feb 2022. Total $50.8–58.8M; sources conflict — [CB Insights](https://www.cbinsights.com/company/priorauthnow/financials); [Caplight](https://www.caplight.com/company/rhyme-healthcare-technology-systems)
  - Claims 83–91 health systems and 4–7M authorizations per year (vendor figures that conflict). Enterprise pricing — [Clunic review](https://clunic.com/vendors/rhyme)
- **Infinx:** PA software plus outsourced follow-up services for health systems and large groups.
  - Self-reports the top KLAS score in the Revenue Cycle PA segment (90.1 vs an 85.8 average), July 2026. This is a vendor press release — [AccessNewswire](https://www.accessnewswire.com/newsroom/en/healthcare-and-pharmaceutical/infinx-named-top-scoring-vendor-in-klas-revenue-cycle-prior-authoriza-1185453)
  - Tracxn: Series D, about $186M total, led by Norwest (unverified, date unknown) — [Tracxn via search](https://tracxn.com/d/companies/akasa/__qi5hY-G0qopywHUJR-A5GrvRjRNeAjTtfX6FQ6lbFLw)
- **Humata Health:** AI PA for health systems (customers include URMC).
  - R1 RCM agreed to acquire it on Aug 18, 2026 and will fold it into its Phare OS. Close was expected by the end of Q3 2026; I could not confirm the close. Deal value not disclosed — [GlobeNewswire](https://www.globenewswire.com/news-release/2026/08/18/3346895/0/en/r1-to-acquire-humata-health-enhancing-phare-os-with-ai-powered-prior-authorization-automation-and-payer-provider-collaboration.html); [Becker's](https://www.beckershospitalreview.com/finance/revenue-cycle-management/r1-to-acquire-humata-health-for-ai-prior-authorization-push/)
  - June 2026: launched a **standalone, zero-EHR-integration PA tool for independent practices, specialty clinics and smaller health systems** (waitlist / early access). It uploads documentation, scores it against Medicare and commercial policy, flags missing records, drafts payer questionnaire answers, and plans a universal portal for submitting to any payer. No pricing — [Humata Health](https://www.humatahealth.com/resources/prior-authorization-independent-practices)
- **AKASA:** generative AI revenue cycle for hospitals and health systems; PA is one module. $120M Series C, June 2024; about $205M total per CB Insights. Other aggregators conflict — [CB Insights](https://www.cbinsights.com/company/alpha-health/financials)
- **SmarterDx:** revenue integrity / coding AI for hospitals, not primarily PA.
  - $50M Series B, May 2024 — [HIT Consultant](https://hitconsultant.net/2024/05/14/smarterdx-nabs-50m-for-ai-powered-revenue-integrity-for-hospitals)
  - In 2025 it merged into Smarter Technologies (New Mountain, about $6B deal with Access Healthcare and Thoughtful.ai) — [D Magazine](https://www.dmagazine.com/healthcare-business/2025/05/anurag-jains-access-healthcare-joins-smarter-technologies-in-6-billion-deal-with-new-mountain-capital/)
- **Notable:** AI agents for health-system intake and PA, sold to health systems — [Notable blog](https://www.notablehealth.com/blog/getting-started-with-prior-authorization-automation). No 2026 funding data found.
- **Abridge:** ambient scribe for 200+ health systems. Jan 2026 Availity partnership brings PA requirements into the visit — [BusinessWire](https://www.businesswire.com/news/home/20260112960386/en/Abridge-and-Availity-Collaborate-to-Redefine-Payer-Provider-Synergy-at-the-Point-of-Conversation)
  - Ranked top for revenue-cycle tech in KLAS 2026 — [TechTarget](https://www.techtarget.com/revcyclemanagement/news/366638784/Abridge-Microsoft-earn-top-spots-for-revenue-cycle-tech)

**EHR vendors**
- **Epic:**
  - Payer Platform plus real-time PA checks (CRD API) live at Ochsner, Froedtert and others in Aug 2026, with UnitedHealthcare, Aetna and Network Health — [Fierce Healthcare](https://www.fiercehealthcare.com/health-tech/ochsner-summit-health-among-health-systems-launch-real-time-prior-authorization-checks)
  - New PA module announced at UGM 2026 — [CompleteAITraining](https://completeaitraining.com/news/epic-rolls-out-prior-authorization-and-ai-outpatient-tools/)
  - Epic's payer platform lead said "the biggest challenge right now is still connectivity," and that AI remains some way from speeding up PA — [Becker's](https://www.beckershospitalreview.com/digital-health/ai-far-from-fixing-prior-authorization-epic-exec-says/)
- **athenahealth** (the main EHR for small and independent practices):
  - Nov 2026: Humana electronic PA rolled out nationwide across athenaOne (180k+ clinicians). Sept 2026 volume: more than 6,000 providers sent about 35k ePA transactions — [HIT Consultant](https://hitconsultant.net/2026/11/04/humana-athenahealth-expand-electronic-prior-authorization-nationwide-fhir-athenaone/)
  - June 2026: launched 80+ AI revenue-cycle features, including PA status checks and AI for PA — [BusinessWire](https://businesswire.com/news/home/20260603429867/en/athenahealth-Raises-the-Bar-on-Revenue-Cycle-Management-Performance-with-80-AI-native-Features-Designed-to-Eliminate-Manual-Revenue-Cycle-Work)
  - This is the biggest **platform threat** in the small-practice segment.

**Specialty-practice-focused**
- **Silna Health:** PA, benefits verification and intake for specialty providers, with a focus on ABA, OT/PT/speech, cardiac rehab and behavioral health.
  - $22M Series A plus a $5M seed ($27M total), March 2025, led by Accel and Bain Capital Ventures — [BusinessWire](https://www.businesswire.com/news/home/20250325542615/en)
  - Jan 2026 launched Predictive Document Intelligence; claims 98% first-pass acceptance — [HLTH](https://hlth.com/insights/news/silna-launches-predictive-document-intelligence-to-improve-prior-authorization-readiness-2026-01-30)
  - Custom / enterprise pricing — [Clinical AI Report](https://clinicalaireport.com/categories/prior-auth)
- **Tennr:** referral intake and PA for specialty practices; custom pricing — [Clinical AI Report](https://clinicalaireport.com/categories/prior-auth)

**Notable 2025–2026 entrants found**
- **ClarityCare (Electra):** $16.5M Series A led by Headline — [search summary of 2026 funding coverage](https://revcycleai.com/deals-and-raises/) (date unverified)
- **Coral AI:** document intake and PA prep for DME, infusion and specialty clinics. $12.5M, Apr 2026 (Z47, Lightspeed) — [Rx Almanac](https://rxalmanac.com/articles/ai-prior-auth-platform-comparison/)
- **Neon Health:** pharma hub automation. $6M seed, Sept 2025, led by NFX — [Rx Almanac](https://rxalmanac.com/articles/ai-prior-auth-platform-comparison/)
- **SuperDial:** AI voice calls to payers for RCM firms and DSOs. $15M Series A, June 2025, led by SignalFire — [Rx Almanac](https://rxalmanac.com/articles/ai-prior-auth-platform-comparison/)
- **RISA Labs:** oncology PA — [Rx Almanac](https://rxalmanac.com/articles/ai-prior-auth-platform-comparison/)
- **1st Caliber MD:** markets "AI Prior Authorization for Independent Practices" — [1st Caliber](https://www.1stcaliber.com/)
- **AccelRx:** builds the PA packet from the chart, with page-level citations — [AccelRx](https://accelrx.ai/)
- **Commure** acquired Elaborate (real-time prescription benefit and PA) — [RevCycleAI tracker](https://revcycleai.com/deals-and-raises/) (date unverified)

### Inferences
- The segments are clearly split:
  - Payer-side: Cohere, Anterior, Availity AuthAI, Optum, Basys, Itiliti.
  - Health-system side: Rhyme, Latent, Infinx, AKASA, Notable, Experian, Waystar/Iodine, R1/Humata, Epic.
  - Pharma-funded medication access: Forus, Develop, Infinitus, CoverMyMeds, Surescripts, Neon.
  - Specialty / outpatient: Silna, Tennr, Coral, Myndshft.
- Very little capital targets **2–20 provider multi-payer practices doing medical/procedural PA**. Medication PA for small practices is largely covered by free, pharma-funded tools (CoverMyMeds, Surescripts, Forus), so a paid small-practice product should focus on **medical/procedural/imaging/DME/therapy PA**, where those tools are weak.
- Humata (now part of R1) and athenahealth are the most direct emerging threats in this segment.
- Availity Extend and the FHIR PA APIs due Jan 2027 could lower integration cost for a startup.

### Gaps
- **Glide Health:** no company by that name found in PA; it may be Glidian (a PA platform). **Saga:** not found.
- No 2026 funding found for Rhyme, Notable, Infinx, Valer, Itiliti, Banjo or Basys.
- Cohere's named payer customers could not be confirmed.
- Develop Health and Silna named customers could not be retrieved (403s).
- The R1–Humata deal value and close date were not confirmed.

## Q2: Who targets small/independent practices, at what price, and what small practices use today

### Takeaway
Few funded vendors explicitly target 2–20 provider practices. Today small practices mostly use free rails (payer portals, Availity Essentials, CoverMyMeds/Surescripts), their EHR's built-in ePA (athenahealth), fax and phone, in-house staff, and outsourced billing companies or offshore virtual assistants at about $8–15/hour. Published small-practice AI PA prices are rare; what exists ranges from about $249/provider/month to $800/month plus setup, all from small vendors.

### Cited Findings
- **Burden (AMA, Dec 2025 survey of 1,000 physicians):**
  - About 40 PAs per physician per week and about 13 hours of physician plus staff time.
  - 40% employ staff who work solely on PA.
  - Nearly one-third say requests are often or always denied.
  - Sources: [AMA](https://www.ama-assn.org/press-center/ama-press-releases/ama-survey-prior-authorization-reform-pledge-falls-short-physicians); [AMA leadership](https://www.ama-assn.org/about/leadership/latest-prior-auth-survey-shows-promised-reform-remains-elusive)
- **Explicit small-practice products:**
  - Humata's no-EHR standalone tool (June 2026, waitlist, no price) — [Humata](https://www.humatahealth.com/resources/prior-authorization-independent-practices)
  - 1st Caliber MD — [1st Caliber](https://www.1stcaliber.com/)
  - OmniMD (targets independent and mid-sized clinics) — [OmniMD](https://omnimd.com/blog/ai-prior-authorization-tools/)
- **Price points seen** (vendor or marketing sources, unverified) — [search summary incl. 1st Caliber, ValueStream AI, GoMedicalBilling](https://healthaidaily.com/blog/best-ai-prior-authorization-software-small-practices-2026/):
  - $249/provider/month with unlimited auths
  - $800/month plus $2,500 setup for up to 3 physicians
  - $5–15 per PA request
  - $50–200/provider/month for basic integrated tools (Availity, Waystar)
  - Myndshft about $750/month for 1–2 providers (estimate)
- **Free options:**
  - CoverMyMeds is free and good for pharmacy PA but weak on procedural PA. A review argues that under about 50 PAs/month, free tools are enough — [Health AI Daily](https://healthaidaily.com/blog/best-ai-prior-authorization-software-small-practices-2026/)
  - Availity Essentials is a free portal, but staff still look up requirements and check status by hand — [VerifyTx Availity review](https://www.verifytx.com/blog/availity-reviews/)
- **Enterprise pricing:** Silna, Tennr, Infinx, Infinitus, Rhyme and Cohere all use custom or enterprise pricing — [Clinical AI Report](https://clinicalaireport.com/categories/prior-auth)
- **Outsourced virtual assistants:**
  - About $10–15/hour for eligibility and PA work (HelpSquad); $9.50/hour (Wing Assistant) — [HelpSquad](https://helpsquad.com/healthcare/prior-authorization/); [Wing](https://wingassistant.com/virtual-prior-authorization-specialist)
  - The AMA promotes virtual assistants for private practices — [AMA](https://ama-assn.org/practice-management/private-practices/virtual-assistants-can-boost-efficiency-private-practices)
  - In-house cost estimate: about $10 per authorization (20 minutes at $30/hour) — [OnEdge](https://onedge.co/blog/prior-authorizations-are-costing-your-medical-practice-big-bucks)
- **Channels:** payer portal, fax and phone remain the required submission routes for many plans (e.g., state Medicaid guides) — [Nevada Medicaid](https://www.medicaid.nv.gov/Downloads/provider/PA_QRG_20120126.pdf)
- **EHR-native ePA:** athenahealth's Humana ePA is used by 6,000+ providers per month — [HIT Consultant](https://hitconsultant.net/2026/11/04/humana-athenahealth-expand-electronic-prior-authorization-nationwide-fhir-athenaone/)

### Inferences
- The price ceiling for small practices is set by virtual assistants (about $1.6–2.4k per month per full-time person) and in-house staff (about $10 per PA). An AI tool priced around $200–500 per provider per month, or $3–8 per PA, would compete with both.
- To be useful, a tool must work without deep EHR integration (Humata is already pursuing this) and must handle portals and fax, not only APIs.

### Gaps
- No reliable data on what share of small practices use each method (portal vs. fax vs. outsourced vs. software).
- No verified published prices from established vendors.

## Q3: M&A and funding trends, 2024–2026

### Takeaway
Capital is concentrating in a few late-stage players and in RCM/EHR platforms buying AI PA capability:
- **2024:** DrFirst–Myndshft.
- **2025:** Waystar–Iodine ($1.25B); Cohere's $90M; Smarter Technologies formed (about $6B).
- **2026:** Anterior $40M, Latent $80M, Forus $160M then $150M at $3B, and R1–Humata.

A Jan 2026 CMS-0057 effective date and Jan 2027 FHIR API deadline are driving the activity.

### Cited Findings
- **2024:**
  - DrFirst acquired Myndshft (Apr) — [Fierce Healthcare](https://www.fiercehealthcare.com/health-tech/drfirsts-acquisition-myndshft-will-improve-access-specialty-medications-company-says)
  - Anterior $20M Series A (June) — [HIT Consultant](https://hitconsultant.net/2024/06/10/anterior-secures-20m-to-streamline-healthcare-administration-with-genai)
  - AKASA $120M (June, per CB Insights) — [CB Insights](https://www.cbinsights.com/company/alpha-health/financials)
  - Infinitus $51.5M (Oct/Nov) — [MobiHealthNews](https://www.mobihealthnews.com/news/infinitus-systems-raises-515m-automating-healthcare-calls)
- **2025:**
  - Silna $27M (Mar) — [BusinessWire](https://www.businesswire.com/news/home/20250325542615/en)
  - Cohere $90M (May) — [Cohere Health](https://www.coherehealth.com/news/cohere-health-raises-90m-scale-ai-powered-services)
  - Smarter Technologies formed (May) — [D Magazine](https://www.dmagazine.com/healthcare-business/2025/05/anurag-jains-access-healthcare-joins-smarter-technologies-in-6-billion-deal-with-new-mountain-capital/)
  - SuperDial $15M (June) — [Rx Almanac](https://rxalmanac.com/articles/ai-prior-auth-platform-comparison/)
  - Waystar–Iodine $1.25B (announced July, closed Oct) — [SEC](https://www.sec.gov/Archives/edgar/data/0001990354/000199035426000011/way-20251231.htm)
  - Develop Health $14.3M (Aug) — [MobiHealthNews](https://www.mobihealthnews.com/news/develop-health-garners-143m-ai-prior-authorization-platform)
  - Cohere acquired ZignaAI (Sept) — [IntuitionLabs](https://intuitionlabs.ai/articles/cohere-health-ai-prior-authorization)
- **2026:**
  - Tandem $1B valuation (Jan) — [Bloomberg](https://www.bloomberg.com/news/articles/2026-01-26/ai-for-prescriptions-startup-tandem-lands-1-billion-valuation)
  - Anterior $40M (Feb) — [MedCity](https://medcitynews.com/2026/02/anterior-ai-health-plan/)
  - Latent $80M (Mar) — [HLTH](https://hlth.com/insights/news/latent-raises-80m-for-ai-medication-approval-platform-2026-03-23)
  - Coral $12.5M (Apr) — [Rx Almanac](https://rxalmanac.com/articles/ai-prior-auth-platform-comparison/)
  - Forus $160M (May) — [citybiz](https://www.citybiz.co/article/845561/forus-raises-160m-to-enable-faster-access-to-prescription-drugs/)
  - R1 to acquire Humata (Aug) — [GlobeNewswire](https://www.globenewswire.com/news-release/2026/08/18/3346895/0/en/r1-to-acquire-humata-health-enhancing-phare-os-with-ai-powered-prior-authorization-automation-and-payer-provider-collaboration.html)
  - Forus $150M at $3B (Sept) — [Fierce Healthcare](https://www.fiercehealthcare.com/health-tech/forus-secures-150m-series-c-3b-valuation)
  - Availity Extend (Nov) — [Healthcare Dive](https://www.healthcaredive.com/press-release/20261115-availity-extend-securely-opens-the-nations-largest-health-intelligence-net-1/)
- **Regulation:**
  - CMS-0057-F took effect Jan 1, 2026 (7-day standard decisions); payer FHIR PA APIs are due Jan 1, 2027 — [TechTarget](https://www.techtarget.com/healthcarepayers/news/366637050/Abridge-partners-with-Availity-for-AI-powered-prior-authorizations)
  - CMS-0062-P was proposed in 2026 (comments closed June 15, 2026) — [NAIC](https://content.naic.org/sites/default/files/call_materials/pcma-presentation.pdf)
  - Several states enacted 2026 laws barring AI as the sole basis for denials (secondary source, unverified) — [BAM](https://bam.ai/blog/ai-state-prior-authorization-regulation-compliance-2026)
- **KLAS:** added a Revenue Cycle PA segment in 2026 but awarded no Best in KLAS for it — [TechTarget](https://www.techtarget.com/revcyclemanagement/news/366638784/Abridge-Microsoft-earn-top-spots-for-revenue-cycle-tech)

### Inferences
- Exit paths are RCM consolidators (R1, Waystar), EHR/eRx companies (DrFirst, Commure) and networks (Availity).
- Mega-rounds have gone to medication access (Forus) and payer UM, not to small-practice tools.

### Gaps
- Rock Health and PitchBook PA-specific aggregate totals for 2026 were not found.
- Commure–Elaborate and VisiQuate–Rotera deal dates were not verified.

## Q4: User complaints and reviews

### Takeaway
Little review data was found. The recurring complaints:
- **CoverMyMeds:** submissions that fail or show the wrong status, and weak EMR integration.
- **Availity:** manual lookups of requirements and status.
- **Waystar:** hidden fees and forced renewals.
- **Payer-side AI:** physicians distrust it (AMA).

### Cited Findings
- **CoverMyMeds:**
  - Capterra: praised as better than phone or fax; complaint that the system shows submitted auths as not submitted — [Capterra](https://www.capterra.com/p/154792/CoverMyMeds-Platform/reviews/)
  - SoftwareFinder: 3.9/5 from 50 reviews; complaints about failed online submissions and weak EMR integration — [SoftwareFinder](https://softwarefinder.com/emr-software/covermymeds/reviews)
  - G2: about 3.7/5 from 16 reviews; one reviewer calls it "bureaucratic and time-consuming" — [G2](https://www.g2.com/sellers/covermymeds)
- **Availity Essentials:** about 4.0/5 on G2 (41 reviews, per a competitor's roundup). Staff still look up requirements and check statuses manually — [VerifyTx](https://www.verifytx.com/blog/availity-reviews/)
- **Waystar:** Capterra reviews flag hidden fees and forced renewals (per roundup) — [Health AI Daily](https://healthaidaily.com/blog/best-ai-prior-authorization-software-small-practices-2026/)
- **Rhyme:** no public statement on BAAs or security certifications as of Aug 2026; value depends on which payers are on its network — [Clunic](https://clunic.com/vendors/rhyme)
- **Physician sentiment:** the AMA reports AI is leading to more PA denials, and only 1 in 3 doctors trusts insurers' PA promises — [AMA](https://www.ama-assn.org/practice-management/prior-authorization/how-ai-leading-more-prior-authorization-denials); [AMA](https://www.ama-assn.org/practice-management/prior-authorization/only-1-3-doctors-trusts-insurers-prior-authorization)

### Inferences
- Pain points a startup can address: checking which payers a tool covers, status visibility, packets that fail submission, and integration burden.
- Opaque contracts at incumbents are a wedge for transparent, month-to-month pricing.

### Gaps
- No r/medicine or r/medicalbilling threads came up in search. Reddit sentiment is unverified; a manual search is recommended.
- The KLAS 2026 PA report itself was not accessible.
- No G2 or Capterra data for Silna, Develop, Humata or Myndshft.
