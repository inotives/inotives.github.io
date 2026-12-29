---
title: "Google's encryption warning and Singapore's December of breaches are two different alarms"
date: 2026-12-29
tags: [security, cryptography, post-quantum, singapore, data-breach, ai-agents, artex, google]
summary: "Google says AI is 'rapidly accelerating the risk of breaking widely used cryptography'. In the same month, 29 organisations in Singapore disclosed a breach in 29 days. I went looking for a link between the two and didn't find one: of the 42 local cases since late October that I could check, 15 say something about how the attacker got in, and none of them mentions broken encryption. This note covers who has been warning about encryption this year, what is behind the daily breaches here and in the US, and which of the two to worry about first."
---

Today I read a Forbes piece, republished by Yahoo, with the headline ["'Rapidly Accelerating'—Google Issues Encryption Attack Warning"](https://sg.news.yahoo.com/rapidly-accelerating-google-issues-encryption-094709524.html). I live in Singapore, where a company or agency has been reporting a hack almost every day this month. Reading the two side by side, it's easy to assume they're the same story: AI is breaking encryption, so everyone is getting hacked.

I checked, and the sources don't support it. One alarm is about the maths that protects data, and it warns about what could happen. The other is about logins, suppliers and unpatched servers, and it's happening now. AI is making the attacker's side faster in both.

Short version:

1. **Google didn't say encryption is broken.** It said AI is raising the risk, and it's blocking Gemini from helping with that work. It named no algorithm.
2. **The warnings aren't new.** Google set its own 2029 migration target back in March. By my count at least a dozen agencies and companies have said "move sooner" this year.
3. **"Almost every day" is accurate.** 29 organisations in Singapore disclosed a breach between 1 and 29 December, on 19 different days.
4. **No breach I checked is blamed on broken encryption.** Where a cause is given, it's mostly a supplier.
5. **Worry about the break-ins first.** Encryption needs a plan with dates, and the break-ins need fixing this week.

## A note on sources

I read the Google DeepMind post, the FBI flash, the CISA alert, the CSA statements and Infrawatch's report directly. I couldn't load the NSA's pages, so what the NSA said comes from the press coverage in my [earlier note](/notes/2026-12-04-lattice-crack-repriced-market-panic). I couldn't load CNA either. The police and CSA joint statement of 27 December is from the Straits Times report on Yahoo.

The breach count starts from [pixel.sg](https://pixel.sg/guides/data-breaches-singapore-2026/), a web agency that sells website maintenance and says so on the page. It has 37 organisations from 24 October to 24 December. I added five: Secura Group, which it missed, and Mount Alvernia Hospital, Maybank, IHH Healthcare and Endowus, which came after. I also moved CapitaStar from 22 to 23 December, the date on [CapitaLand's notice](https://www.capitaland.com/en/about-capitaland/newsroom/news-releases/international/2026/december/notice-regarding-unauthorised-access-involving-capitastar-platform.html). Trackers disagree by a day or two on several others. I left out a few cases I found on only one tracker without a clear disclosure date, such as Wego and HappyDot, so 42 is probably low. A few of the 42, such as MoneyMax, were still checking whether personal data was taken. The Straits Times had at least 33 incidents from 24 October to 23 December.

## What Google said

[The post](https://deepmind.google/blog/dedicated-cryptanalysis-safeguards-for-gemini/) is dated 27 December. It says "some widespread cryptographic schemes are not as secure as previously thought" against someone using AI or a quantum computer. Google has started rolling out safeguards on Gemini Carbon and Neon to stop them being used to break widely used cryptography, and it will update its prohibited use policy to say so.

It doesn't name a scheme, describe an attack or give a date. The Forbes piece says the same near the end: this doesn't mean internet encryption has been defeated.

Google is the third big lab to do this. Anthropic's ban came on 8 December and OpenAI's took effect on 17 December, according to [24/7 Wall St.](https://finance.yahoo.com/technology/ai/articles/openai-anthropic-google-locks-gemini-121316874.html) The same article reports a test by the Johns Hopkins cryptographer Matthew Green on 19 December, before Google's safeguards, in which Gemini Carbon answered 44 of 52 cryptanalysis questions. That counts answers. It doesn't show that any of them worked as an attack.

## Who has been flagging this

I wondered how many people had been saying this in the past few months. Quite a lot, and the reason changed along the way.

![Two timelines for 2026. Encryption warnings: 25 March, Google sets a 2029 target for its own migration; 7 April, Cloudflare moves its target to 2029; 16 July, Singapore's CSA publishes its quantum-safe handbook; 14 October, CSA says critical systems by 2031 and others by 2035; 2 December, NSA, CISA and ONCD say AI firms found weaknesses; 3 December, eight tech firms say migrate as soon as possible; 5 December, Anthropic and OpenAI say their own systems by mid-2027; 27 December, Google adds cryptanalysis limits to Gemini. AI-driven break-ins: July, ARTEX appears on GitHub; August, attackers already using it, the FBI says later; 8 October, developer pulls the repository but copies remain; 13 November, FBI flash on ARTEX and CSA says incidents tripled; 30 November, CISA alert on "numerous incidents" in the US; 9 to 10 December, 81 US government servers hit in under 13 hours; 21 December, CSA raises the national threat alert level; 27 December, police and CSA say AI tools were used in recent breaches.](/assets/images/ea-two-timelines.svg)

**Until November the worry was quantum hardware.** [Google](https://blog.google/innovation-and-ai/technology/safety-security/cryptography-migration-timeline/) set a 2029 target for its own migration in March, and [Cloudflare](https://blog.cloudflare.com/post-quantum-roadmap) followed in April. Both cited better quantum machines and cheaper attack estimates. In October, Singapore's [CSA](https://www.csa.gov.sg/news-events/press-releases/csa-sets-out-quantum-safe-migration-timeline-for-organisations-and-launches-new-grant/) asked critical systems to migrate by 2031 and encouraged everyone else exposed to the risk to finish by 2035.

**In December the worry became AI.** On 2 December, US agencies said AI firms had disclosed discoveries affecting "some cryptographic systems currently in use". They also said these "do not present an immediate and widespread threat". The next day [eight companies](https://blog.google/innovation-and-ai/technology/safety-security/post-quantum-cryptography-statement/), including Apple, Amazon and Microsoft, backed the call to migrate "as soon as possible". On 5 December, Anthropic and OpenAI said they'd found weaknesses while testing unreleased models, and moved their own deadline to the first half of 2027.

Singapore's 2031 and 2035 dates were set before any of that. CSA's October release doesn't mention AI. I haven't seen a revised timeline.

## What's happening in Singapore

![Calendar of breach disclosures in Singapore, 1 to 29 December 2026. 1 December: Azalea. 3: UOB Kay Hian, Zero1. 4: The Assembly Place, Secura Group. 6: iChange. 9: Atlas Kitchen. 10: Changi Airport, James Cook University. 13: Koufu, Sgcarmart. 14: Parking.sg. 15: Chan Brothers. 16: Swee Lee. 17: Drinkies.sg, Robinsons. 18: Seedly, MoneyMax, MyRepublic, Beyond The Vines. 20: Rolex, IKEA Singapore. 21: Aspial Lifestyle. 23: CapitaStar. 24: NHG Health. 26: Mount Alvernia Hospital. 27: Maybank. 29: IHH Healthcare, Endowus. In total 29 organisations on 19 of 29 days. Dates are disclosure dates.](/assets/images/ea-december-calendar.svg)

The two largest are Changi Airport Group, with passport information of about 1.7 million passengers, and NHG Health, with personal details of about 1.1 million people. CSA said on [13 November](https://www.csa.gov.sg/news-events/press-releases/media-statement-on-recent-reported-cyber-incidents/) that reported incidents since September were running at three times the January to August monthly average. It [raised the national threat alert level](https://www.thestar.com.my/aseanplus/aseanplus-news/2026/12/23/singapores-cyber-security-agency-raises-threat-alert-level-calls-for-reinforcing-of-cyberdefences) on 21 December.

Two more came out today. IHH Healthcare, which runs Gleneagles, Mount Elizabeth, Mount Elizabeth Novena and Parkway East, [said](https://sg.news.yahoo.com/gleneagles-mount-elizabeth-parkway-east-050608386.html) someone had got into some of the group's websites. The four hospitals' sites are offline. What was accessed includes information people typed into contact and feedback forms, and IHH hasn't said how many people are affected or how the intruder got in. The investment platform [Endowus](https://www.asiaone.com/singapore/endowus-clients-personal-info-exposed-nightfall-security-incident) said client files were downloaded through the access of a vendor, Nightfall.

IHH is the third healthcare group in six days. NHG Health was on 24 December. [Mount Alvernia Hospital](https://sg.news.yahoo.com/over-12-000-patient-records-092435403.html) first reported an incident on 26 December, and said yesterday that about 12,300 patients' records may have been accessed. In between, [Maybank](https://www.bernama.com/en/world/news.php?id=2652494) said about 1,160 customers were affected by an attack on its web banking, with S$227,000 in unauthorised transfers.

The calendar shows when we were told, which isn't when it happened. NHG Health's intruder got in three times in August and September, and it was found on 22 December, according to [CASRAI's summary](https://casrai.org/news/nhg-health-breach-1-1-million-ai-tools-singapore-2026) of the official account. Atlas Kitchen's was in late November. So December is partly a month of finding and admitting older break-ins, and there may be more from the autumn still to come out.

### How they got in

![Bar chart of 42 Singapore breach disclosures from 24 October to 29 December 2026. 11 happened at a supplier or former supplier. 4 came through the organisation's own access or software: stolen credentials, an open login method, software bugs, or a connected app. 27 gave no cause. None of the 15 with a stated cause mentions broken encryption.](/assets/images/ea-how-they-got-in.svg)

Most organisations haven't said. Of the 15 that have, 11 point to a supplier. One supplier, the reviews and loyalty company Yotpo, accounts for three: IKEA, Robinsons and Beyond The Vines.

The other 27 could be anything, so I can't rule encryption out for them. But CSA has seen more than the public has, and [its advisory](https://www.csa.gov.sg/alerts-and-advisories/advisories/ad-2026-017/) says many recent incidents "stem from common security gaps": unpatched systems, weak passwords without MFA, suppliers, and social engineering. It doesn't mention encryption as a cause.

Encryption wouldn't have helped much here anyway. If I log in with your stolen password, the system decrypts the data for me, because it thinks I'm you.

## The AI part is real

On 27 December, the police and CSA [said](https://sg.news.yahoo.com/recent-data-breaches-involved-ai-025405821.html) the recent breaches involved AI "agentic offensive frameworks", and named three: ARTEX, CyberStrikeAI and Cairn. They believe the suspects are overseas. They didn't say how many of the breaches this covers.

ARTEX is the one that keeps coming up. It's an open-source penetration testing tool that takes a goal in plain language and uses a language model to carry it out. It was released in July. The [FBI](https://www.ic3.gov/csa/2026/261113.pdf) says attackers have used it since at least August, that some intrusions went from first targeting to privileged access in under three hours, and that it lets people with minimal expertise run several attacks at once. The developer took the repository down on 8 October. By early November researchers had counted over 1,600 exposed ARTEX consoles.

The US has the clearest example of the speed. Microsoft patched a flaw in its IIS web server on 8 December. By [Infrawatch's account](https://infrawatch.com/blog/artex-us-government-servers-nemesiis), the first attempt to exploit it came the next morning, and one actor then got into 81 US government servers in under 13 hours, very likely using ARTEX. Infrawatch is a security vendor, and its count isn't confirmed by the government. SOCRadar, another vendor, counted 14 computers at 11 agencies, [Cybersecurity Dive reported](https://www.cybersecuritydive.com/news/cyberattacks-government-agencies-nemesiis-cisa-congress/886031/).

These tools don't invent new kinds of attack. [CISA](https://content.govdelivery.com/accounts/USDHSCISA/bulletins/434989d) says they increase "the speed and scale of intrusions" and don't change the techniques. CSA's chief executive, Gwenda Fong, wrote on 23 December: "Even AI-enabled cyberattacks continue to exploit familiar weaknesses in our systems."

A patch that waits for the monthly maintenance window used to be a reasonable risk. Against something that starts within a day, it isn't.

## How alarming is it?

**The break-ins: very, and now.** The holes are old ones, but they can now be found within hours, by people with little skill.

**The encryption warning: serious, but slower.** The New York Times reported, second-hand via my [note on the NSA](/notes/2026-12-10-nsa-asked-ai-labs-to-pause-cryptography-research), that the undisclosed attack would cost hundreds of millions to billions of dollars to run. That's a government's budget. Nobody needs it to get a customer list out of a loyalty app.

They do meet in one place, which is data that stays sensitive for a long time. You can change a password. You can't easily change your NRIC number or your medical history. Encrypted traffic with those in it can be recorded now and opened later, and CSA's [quantum-safe advisory](https://www.csa.gov.sg/alerts-and-advisories/advisories/advisory-on-quantum-safe-migration-for-organisations/) says attackers are expected to be doing that already.

## What I'd do

If your details were in one of these:

- Treat any call, SMS or email that knows your NRIC, passport number or booking as unproven. Knowing those no longer shows who's calling.
- Change any password you reused, and turn on MFA for email and banking first.
- Expect it to last. The police and CSA warned that stolen data can be misused long after the breach.

If you run systems, in this order:

1. Patch anything facing the internet within a day of a critical fix, or take it offline until you can.
2. Search your repositories and front-end code for keys and passwords, and rotate what you find.
3. List every supplier that holds your customers' data, former ones included. Koufu's breach was an old backup at an IT vendor it no longer used.
4. Require MFA on every admin login.
5. Then start the encryption work: list where you use it and turn on hybrid key exchange where it's supported. The [migration note](/notes/2026-12-07-post-quantum-migration-2027-deadline) has the checklist. CSA wants a plan in place by the end of 2027.

Encryption is last on that list because in the 15 cases with a stated cause, nobody is reported to have broken any.

## References

- Forbes via Yahoo News Singapore, ["'Rapidly Accelerating'—Google Issues Encryption Attack Warning"](https://sg.news.yahoo.com/rapidly-accelerating-google-issues-encryption-094709524.html) (28 Dec 2026)
- Google DeepMind, [Dedicated cryptanalysis safeguards for Gemini](https://deepmind.google/blog/dedicated-cryptanalysis-safeguards-for-gemini/) (27 Dec 2026)
- Google, [Quantum frontiers may be closer than they appear](https://blog.google/innovation-and-ai/technology/safety-security/cryptography-migration-timeline/) (25 Mar 2026) and [Supporting the U.S. government's guidance on post-quantum cryptography](https://blog.google/innovation-and-ai/technology/safety-security/post-quantum-cryptography-statement/) (3 Dec 2026)
- Cloudflare, [Cloudflare targets 2029 for full post-quantum security](https://blog.cloudflare.com/post-quantum-roadmap) (7 Apr 2026)
- 24/7 Wall St. via Yahoo Finance, [After OpenAI and Anthropic, Google Locks Gemini Out of Code-Breaking](https://finance.yahoo.com/technology/ai/articles/openai-anthropic-google-locks-gemini-121316874.html) (28 Dec 2026)
- CSA Singapore, [Media statement on recent reported cyber incidents](https://www.csa.gov.sg/news-events/press-releases/media-statement-on-recent-reported-cyber-incidents/) and [Advisory AD-2026-017](https://www.csa.gov.sg/alerts-and-advisories/advisories/ad-2026-017/) (13 Nov 2026)
- CSA Singapore, [Quantum-safe migration timeline](https://www.csa.gov.sg/news-events/press-releases/csa-sets-out-quantum-safe-migration-timeline-for-organisations-and-launches-new-grant/) and [advisory](https://www.csa.gov.sg/alerts-and-advisories/advisories/advisory-on-quantum-safe-migration-for-organisations/) (14 Oct 2026), and the [Quantum-Safe Handbook](https://www.csa.gov.sg/resources/publications/quantum-safe-handbook-and-quantum-readiness-index/) (16 Jul 2026)
- The Straits Times via Yahoo, [Recent data breaches involved use of AI tools such as Artex](https://sg.news.yahoo.com/recent-data-breaches-involved-ai-025405821.html) (27 Dec 2026)
- The Straits Times via The Star, [Singapore's Cyber Security Agency raises threat alert level](https://www.thestar.com.my/aseanplus/aseanplus-news/2026/12/23/singapores-cyber-security-agency-raises-threat-alert-level-calls-for-reinforcing-of-cyberdefences) (23 Dec 2026)
- The Straits Times via Yahoo, [IHH sites breached: websites of Mount Elizabeth and sister hospitals taken offline as precaution](https://sg.news.yahoo.com/gleneagles-mount-elizabeth-parkway-east-050608386.html) (29 Dec 2026)
- AsiaOne, [Endowus clients' personal info and invested amounts exposed in Nightfall cybersecurity incident](https://www.asiaone.com/singapore/endowus-clients-personal-info-exposed-nightfall-security-incident) (29 Dec 2026)
- The Straits Times via Yahoo, [Over 12,000 patient records potentially accessed in Mount Alvernia Hospital IT security incident](https://sg.news.yahoo.com/over-12-000-patient-records-092435403.html) (28 Dec 2026)
- Bernama, [Maybank Singapore: 1,160 customers affected, S$227,000 in unauthorised transfers](https://www.bernama.com/en/world/news.php?id=2652494)
- Secura Group's breach: [TipRanks](https://www.tipranks.com/news/company-announcements/secura-group-reports-cybersecurity-incident-at-external-service-provider) and [Cyber G7's list](https://www.cyberg7.com.sg/blog/singapore-data-breaches), which dates it 4 December
- CapitaLand, [Notice regarding unauthorised access involving CapitaStar platform](https://www.capitaland.com/en/about-capitaland/newsroom/news-releases/international/2026/december/notice-regarding-unauthorised-access-involving-capitastar-platform.html) (23 Dec 2026)
- pixel.sg, [Data breaches in Singapore: 37 cases, October to December 2026](https://pixel.sg/guides/data-breaches-singapore-2026/) (updated 25 Dec 2026)
- CASRAI, [NHG Health breach](https://casrai.org/news/nhg-health-breach-1-1-million-ai-tools-singapore-2026) (24 Dec 2026)
- FBI, [Threat overview of ARTEX, FLASH-20261113-001](https://www.ic3.gov/csa/2026/261113.pdf) (13 Nov 2026)
- CISA, [Defending against malicious use of agentic offensive frameworks](https://content.govdelivery.com/accounts/USDHSCISA/bulletins/434989d) (30 Nov 2026)
- Infrawatch, [ARTEX NemesIIS campaign compromised 81 U.S. government servers](https://infrawatch.com/blog/artex-us-government-servers-nemesiis) (11 Dec 2026)
- Cybersecurity Dive, [Microsoft flaw opens floodgate of AI-fueled cyberattacks on federal agencies](https://www.cybersecuritydive.com/news/cyberattacks-government-agencies-nemesiis-cisa-congress/886031/) (16 Dec 2026)
- Earlier notes: [the market panic](/notes/2026-12-04-lattice-crack-repriced-market-panic), [the 2027 migration](/notes/2026-12-07-post-quantum-migration-2027-deadline), [the NSA and the labs](/notes/2026-12-10-nsa-asked-ai-labs-to-pause-cryptography-research)
