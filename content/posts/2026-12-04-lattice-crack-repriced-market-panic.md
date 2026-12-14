---
title: "The lattice crack, repriced: what 24 hours of market panic actually cost"
date: 2026-12-04
series: cryptocurrency-blockchain
tags: [crypto, bitcoin, ethereum, post-quantum, cryptography, nsa, market-data, liquidations, cybersecurity, anthropic]
summary: "On 30 November Anthropic published four papers on a theoretical quantum attack on lattice cryptography. Bitcoin dipped and recovered. On 2 December the NSA urged an immediate move to post-quantum cryptography, citing undisclosed 'recent discoveries' by AI companies. By midday on 3 December Bitcoin was down about 14% at $50,730, roughly $1.8 billion of positions had been liquidated, and the big cybersecurity stocks closed up 13% to 14%. The papers hadn't changed. This note goes through what the papers said, what the government actually wrote, the 24 hours by the numbers, and what the panic got wrong and right."
---

Two days ago I wrote up [the lattice crack](/notes/2026-12-02-lattice-crack-anthropic-quantum-result): four papers Anthropic published on 30 November, a quantum attack on the maths under NIST's newest encryption standards, and a short crypto sell-off that reversed as soon as people read what the papers said. That note ended with Bitcoin back near $61,000 and a line about the Shor clock not moving.

Then the market went down again, harder. On Wednesday 2 December the NSA told the operators of America's most sensitive networks to "immediately accelerate" their move to post-quantum cryptography. It cited "recent discoveries" by AI companies it didn't name. On Thursday morning UTC, Bitcoin fell from about $59,300 to $50,730 on Coinbase in nine hours. That is about 14%, and its lowest level since August 2024. Roughly $1.8 billion of leveraged positions were liquidated. On the same day, CrowdStrike, Palo Alto Networks, Cloudflare and Zscaler each closed up 13% to 14%.

The research didn't change between Monday and Thursday. What changed was who was talking about it, and how vaguely. This note covers the four papers in one paragraph, what the government and the industry actually wrote, the 24 hours by the numbers, and what the panic got wrong. It also covers what it got right, which matters more than it first looks.

## A note on sources and numbers

Prices are Coinbase BTC-USD and ETH-USD hourly candles in UTC, the same series as the [first lattice note](/notes/2026-12-02-lattice-crack-anthropic-quantum-result) and the [November washout note](/notes/2026-11-30-november-crypto-washout-data). The data runs to 03:00 UTC on 4 December.

Every outlet quoted a different low, as usual. CoinDesk says "as low as $50,800". Bitcoin Magazine, citing CNBC, says $50,926. Babypips says $50,700. Coinbase's own candles say $50,730 at 12:00 UTC, which is 07:00 in New York and matches CNBC's "early Thursday". The "% fall" depends even more on the starting point. Bitcoin Magazine says "about 15% at times". Decrypt says 11.9% over 24 hours. Cointelegraph says "nearly 5%", because it wrote at 08:00 UTC, before most of the fall. It's one move, measured from different starting points at different times. This is the same lesson as the [crypto asset data piece](/notes/2026-06-08-crypto-asset-data-cleanup-agentic-spaces): a number without a venue, a time and a reference point isn't really a number yet.

Liquidation totals vary the same way. I couldn't find a primary figure of $2.6 billion, which has been circulating. The best-sourced number is CoinGlass via Decrypt: "more than $1.79 billion in crypto positions" over 24 hours, 90% of it longs, with Bitcoin at $1.14 billion. Bitcoin Magazine, citing The Block, says "more than $2 billion". Wintermute's Jasper De Maere told CoinDesk that "more than $1B of levered longs were liquidated on the way down." I use about $1.8 billion and say where it comes from.

Government documents are quoted through The Record, Fortune and The Block, since I couldn't fetch the primary pages. Where those outlets paraphrase, I say so.

## 1. The four papers, in one paragraph

On 30 November, Anthropic published four papers with Lean 4 proofs. The headline result, found by an internal Claude model, is a quantum algorithm for Module-LWE, the problem under ML-KEM and ML-DSA. It runs in quasi-polynomial time for a fixed rank, which is asymptotically much faster than anything known before. At real parameter sizes it is "galactic". The review panel Anthropic briefed beforehand estimated that "even (say) 2^1000 quantum operations would be far below its cost" for the smallest standard parameter sets. There is no classical speedup and no effect on unstructured lattices. It has nothing to do with the elliptic curves that Bitcoin and Ethereum sign with. Anthropic's own line was that the results "do not have practical, real-world consequences for today's security systems", though they "lower our long-term confidence in structured lattices." Bitcoin dipped to $57,777, recovered to $61,435 by 11:00 UTC on 1 December, and then spent a day and a half drifting around $59,500 to $60,000. The [first note](/notes/2026-12-02-lattice-crack-anthropic-quantum-result) has the full detail.

## 2. What the government and the industry actually said

Three documents landed on Wednesday 2 December. Read side by side, they're more careful than the headlines about them.

**The joint statement from NSA, CISA and the Office of the National Cyber Director.** This is the one everything else hangs on. It says AI firms disclosed "recent discoveries that impact the security of some cryptographic systems currently in use." It also says those advances "do not present an immediate and widespread threat to that cryptography." It names no company and describes no discovery. The Record, which broke the story, put it plainly: "It was not clear whether the agencies' Wednesday warning referred to Anthropic's research." The discoveries are plural.

**The NSA's own guidance.** It's aimed at national security systems: classified and military networks and the contractors who build them. It urges their owners and operators to "immediately accelerate" the move to quantum-resistant encryption. Adversaries are "already collecting encrypted information to decrypt once the capabilities become available". Firmware signatures and hardware roots of trust get special mention, because they're hard to update over a device's lifetime. According to The Record, the guidance also tells operators to find and remove encryption methods not approved for government use, "including some widely used to secure websites and sign software, and in cryptocurrencies". It doesn't say those methods have been broken or weakened. For systems that can't upgrade yet, it suggests larger versions of existing algorithms, such as 3,072-bit RSA, as a stopgap. It still points organisations at the government's post-quantum standards, so, in The Record's words, it "leaves the lattice-based standards unchanged." No new deadline appears. The existing ones come from June's executive order: 2035 for the full migration, earlier for high-value systems.

**The joint industry statement.** Late on Wednesday, Amazon, Anthropic, Apple, Cloudflare, Google, Microsoft, OpenAI and Oracle said they "strongly support" the call to move to NIST's post-quantum standards "as soon as possible." They didn't say which of them had made the disclosures the agencies mentioned, or what those disclosures were.

Put the three together and the official message is fairly specific:

| What the documents say | What they don't say |
| --- | --- |
| Some AI companies found things that "impact the security of some cryptographic systems" | Which companies, which systems, or what was found |
| Not "an immediate and widespread threat" | That anything currently deployed is broken |
| National security systems should migrate "immediately" | That anyone else has a new deadline |
| Migrate to NIST's standards, including the lattice ones | That ML-KEM or ML-DSA should be avoided |
| Remove non-approved algorithms, including ones used in cryptocurrencies | That those algorithms have been weakened |

The last row is the one crypto heard. Bitcoin's secp256k1 curve has never been approved for US national security systems. It wasn't approved last week either. Telling classified networks to stop using algorithms they were never supposed to rely on isn't new information about Bitcoin. But in a headline it reads as "the NSA says the crypto in cryptocurrencies has to go, now, because AI found something."

The statement's silence on details did the rest. Cloudflare's Matthew Prince: "Do not ignore this. Do not underestimate it." Balaji Srinivasan: "Time to go post-quantum immediately." Bitwise's Matt Hougan: "time for action is now, not later." Each of these is defensible on its own. Together, the morning after a government warning, they sounded like an alarm.

## 3. The market's 24 hours, by the numbers

![Hourly Bitcoin price from 29 November to 4 December 2026, with a high-low band. A dashed line at 23:01 UTC on 30 November marks Anthropic's papers; price recovers to a high of $61,435 at 11:00 UTC on 1 December. A second dashed line at about 19:55 UTC on 2 December marks the NSA guidance being reported. Price holds near $59,500 for about eight hours, then falls steeply on 3 December, losing 5.2% in the 09:00 UTC hour alone, to a low of $50,730 at 12:00 UTC, before chopping between about $51,000 and $54,700.](/assets/images/lattice-repriced-btc-timeline.svg)

**The guidance arrived and nothing happened.** The Block's story went up at 14:55 New York time on 2 December, 19:55 UTC. Bitcoin was at about $59,700. Eight hours later, at 03:00 UTC on 3 December, it closed at $59,298, down less than 1%. US traders read the guidance and mostly went home.

**The selling started in Asia's morning.** The 04:00 UTC candle fell 1.2%, and the 05:00 candle fell 3.2% to $56,732. Cointelegraph's 08:00 UTC snapshot had Bitcoin down "nearly 5%", with $580 million liquidated in the previous four hours. The narrative had changed overnight, too. By 10:12 UTC, Decrypt's headline was "Bitcoin Plunges Double Digits as Big Tech Urges Switch to Post-Quantum Cryptography". The joint industry statement had become the story.

**The cascade came in one hour.** From 09:00 to 10:00 UTC, Bitcoin went from $55,786 to $52,909: down 5.2%, with an intraday low of $52,033. Decrypt's CoinGlass figure says $944 million was liquidated "in the past hour alone". That's more than half of the 24-hour total. The largest single liquidation was a $42.1 million long on Hyperliquid. Most of the fall wasn't people deciding Bitcoin was broken. It was the exchanges' liquidation engines closing out traders who had borrowed against $55,000 holding.

**The low was at 12:00 UTC: $50,730.** That's 14.4% below the 03:00 close, 17.4% below Tuesday's high, and about 59% below the October 2025 record. It went straight through November's low of $55,106, which the [washout note](/notes/2026-11-30-november-crypto-washout-data) had flagged as the lowest print since September 2024. Glassnode had flagged Bitcoin's realised price, its holders' average cost basis, near $53,000. Price is now below it.

**The rest of Thursday was chop.** Bitcoin bounced to $55,004 at 16:00 UTC, fell back to $50,896 at 19:00, and closed the UTC day at $52,753, down 10.4% from its open. At 03:00 UTC on 4 December it was near $52,000. Traders were buying January puts at strikes "between $44,000 and $48,000", according to Wintermute.

![Horizontal bars of moves on 3 December 2026. Cybersecurity names rose: Zscaler +14.4%, Palo Alto +14.2%, CrowdStrike +13.5%, Cloudflare +13.2%, the Amplify Cybersecurity ETF nearly +10%. The Nasdaq rose 0.34% and the S&P 500 0.06%. Crypto fell: Ether -2.0% on the UTC day, Coinbase about -10%, Bitcoin -10.4%, Strategy about -15%.](/assets/images/lattice-repriced-two-markets.svg)

**Equities split cleanly.** On StockAnalysis closes: Palo Alto +14.2% to $461.87, an all-time intraday high; Zscaler +14.4% to $303.09; CrowdStrike +13.5% to $271.62; Cloudflare +13.2% to $373.65. The Amplify Cybersecurity ETF rose nearly 10%. CrowdStrike and Palo Alto are each up more than 25% for the week. On the other side, Strategy fell more than 15%, and Coinbase fell nearly 10% to near a three-year low. The S&P 500 finished up 0.06% and the Nasdaq up 0.34%. The wider market barely noticed. This was money moving from one story to another, not a general flight from risk.

**Ether is the odd one out.** It fell harder in November than Bitcoin did. On Thursday it fell with Bitcoin, from $1,661 at 03:00 UTC to $1,477 at 12:00, down 11%. Then it recovered almost all of it, closing the UTC day at $1,612, down 2.0%. Bitcoin recovered only about a quarter of its fall. I come back to this below.

**The surrounding context:** Fear & Greed went back to 13. Spot Bitcoin ETFs had just taken in about $190 million on Wednesday, ending a ten-session outflow streak, and the November total was $6.2 billion out, per Cointelegraph. The market was coming off its worst month since 2022 and had barely started to steady itself.

## 4. What the panic got wrong

**It sold the wrong document.** Nothing in the joint statement, the NSA guidance or the industry letter says Bitcoin's cryptography is weaker than it was on Tuesday. The government statement says the opposite: no "immediate and widespread threat". The one line that touches cryptocurrencies is a list of algorithms that were never approved for classified networks. Coinbase's head of cryptography, Yehuda Lindell, told CoinDesk: "This is not a panic moment." The UK's NCSC: "Our advice to organisations remains unchanged."

**It conflated two different maths problems, again.** Anthropic's papers are about lattices. The government's push is towards lattices, in the form of NIST's ML-KEM and ML-DSA. Bitcoin uses neither. If the papers had made anyone nervous about lattices, it would be the companies migrating to them. Those companies just signed a letter asking everyone to migrate faster.

**It confused a liquidation cascade with a verdict.** About $944 million of the roughly $1.8 billion went in one hour, and 90% of the total was longs. Most of the move was mechanical. A thin, leveraged market met a scary headline during Asian hours, and the exchanges' liquidation engines did the selling. The [14 November backtest](/notes/2026-11-14-signal-bias-vs-always-long-backtest) showed that a panel of price indicators mostly measures the same recent move several times over. Nothing in that panel would have seen this coming, because the trigger wasn't in the price. It was in a PDF on media.defense.gov.

**It priced a deadline that doesn't exist.** Nobody outside national security systems got a new date. Bitcoin's real quantum exposure is Shor's algorithm against elliptic curves. That's the same risk, on the same timeline, as last week.

## 5. What the panic got right

The panic wasn't completely irrational. Three things were real.

**The government doesn't know less than it did on Monday. It knows more, and won't say what.** The joint statement refers to "recent discoveries", plural, from AI companies, plural, that "impact the security of some cryptographic systems currently in use." Anthropic's papers are public and, at real sizes, don't affect any system currently in use. So either the agencies were describing Anthropic's result loosely, or there's something else that hasn't been published. The Record couldn't tell which. Nor can I. A market that can't rule out an unpublished result is entitled to a risk premium. A 14% premium is a lot, but zero would be wrong too. This is the part the "one misunderstood paper" story misses. The second sell-off wasn't really about the paper. It was about not knowing what else was out there.

**Bitcoin's migration problem is real, and the market just priced it for a day.** The [first note](/notes/2026-12-02-lattice-crack-anthropic-quantum-result) made the irony explicit: elliptic curves are the weaker lock, and "the elliptic curves will break first." Ethereum has a post-quantum roadmap, and the Ethereum Foundation brought it forward to mid-2028 the week before. Bitcoin has a leading proposal, SHRINCS, that it hasn't adopted. Ether recovered almost its whole fall on Thursday, while Bitcoin and Strategy, a leveraged Bitcoin bet, did not. That split fits a market sorting chains by how ready they are to migrate. One day's split proves nothing about cause, and I won't claim it does. But it's the hypothesis I'd test first, and it isn't a stupid one.

**The cybersecurity trade has a real basis, even if 13% in a day is a lot.** The guidance tells national security systems and their vendors to replace cryptography in firmware, roots of trust and procurement. The NSA warns that failing to do so "could create persistent vulnerabilities and require costly hardware replacement." That's years of spending, and Thursday priced a big share of it in one session. Michael Burry said he planned to short Palo Alto and CrowdStrike. A TheStreet commentator said the move "could be getting ahead of the facts". Both views can be right: the demand is real, and the price ran ahead of it.

## The short version

- **The research didn't change.** Anthropic's lattice result is still galactic at real sizes, still quantum-only, and still nothing to do with the elliptic curves Bitcoin and Ethereum use.
- **The government said less than the headlines claimed.** The statement cites unnamed "recent discoveries", says there is no "immediate and widespread threat", tells national security systems to migrate now, and keeps the lattice standards. Eight AI and cloud companies backed it without saying who discovered what.
- **The market waited, then cascaded.** Eight quiet hours after the guidance, then selling in Asian hours. Bitcoin fell from about $59,300 to $50,730 (-14.4%) by 12:00 UTC on 3 December, with about $1.8 billion liquidated, roughly half of it in one hour.
- **The money moved, it didn't leave.** Cybersecurity names rose 13% to 14%, while the S&P 500 and Nasdaq were flat. Strategy and Coinbase fell 10% to 15%. Ether recovered almost all of its fall and Bitcoin didn't.
- **What the panic got right:** the "discoveries" are undisclosed and plural, Bitcoin hasn't adopted a post-quantum migration plan, and the migration spending is real. **What it got wrong:** nothing published this week weakens Bitcoin, and most of the fall was forced selling, not a verdict.

None of this is financial advice.

## Sources

- NSA, CISA and ONCD, [Joint statement on recent advances in cryptographic and cybersecurity capabilities](https://www.cisa.gov/news-events/news/joint-statement-recent-advances-cryptographic-and-cybersecurity-capabilities) (2 Dec 2026), as quoted by The Record. The Block links the same statement on [whitehouse.gov](https://www.whitehouse.gov/briefings-statements/2026/12/joint-statement-on-recent-advances-in-cryptographic-and-cybersecurity-capabilities/).
- NSA, [NSA advises immediate transition to post-quantum cryptography](https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662430/nsa-advises-immediate-transition-to-post-quantum-cryptography-to-protect-nation/) and [Immediate actions push toward PQC](https://media.defense.gov/2026/Dec/01/2004039413/-1/-1/0/CSA_Immediate_Actions_Push_Toward_PQC.PDF) (2 Dec 2026), as quoted by The Record, Fortune and The Block.
- The Record, [Feds: AI firms disclosed 'recent discoveries' on cryptography; NSA wants quicker move to quantum resistance](https://therecord.media/cisa-oncd-nsa-cryptography-warnings-quantum-resistance-guidance) (2 Dec 2026, updated 3 Dec with the industry statement).
- Fortune, [Days after Anthropic's cryptography breakthrough, NSA urges national security systems to speed up quantum-safe upgrades](https://fortune.com/2026/12/02/days-after-anthropics-cryptography-breakthrough-the-nsa-urges-national-security-systems-to-speed-up-quantum-safe-upgrades/) (2 Dec 2026).
- The Block, [NSA urges faster post-quantum shift as crypto weighs Anthropic's lattice research](https://www.theblock.co/news/ecosystems/2026-12-02-nsa-urges-faster-post-quantum-shift-as-crypto-weighs-anthropics-lattice-research-449534) (2 Dec 2026).
- Smithsonian, [Anthropic says its AI found a theoretical way to crack certain advanced encryption systems](https://www.smithsonianmag.com/smart-news/anthropic-says-its-ai-found-a-theoretical-way-to-crack-certain-advanced-encryption-systems-heres-what-to-know-180989971/).
- CoinDesk, [Bitcoin slid on a cryptography warning that never said which systems were at risk](https://www.coindesk.com/business/2026/12/03/bitcoin-slid-on-a-cryptography-warning-that-never-said-which-systems-were-at-risk) (3 Dec 2026).
- Bitcoin Magazine, [Bitcoin price crashes 15% to $50,800 as quantum fears spread](https://bitcoinmagazine.com/markets/bitcoin-price-crashes-quantum-fears) (3 Dec 2026).
- Cointelegraph, [Bitcoin falls below $56K after NSA urges quantum security upgrade](https://cointelegraph.com/markets/bitcoin-price-drops-56-us-fuels-crypto-quantum-security-nerves) (3 Dec 2026).
- Decrypt via Yahoo Finance, [Bitcoin plunges double digits as Big Tech urges switch to post-quantum cryptography](https://finance.yahoo.com/markets/crypto/articles/bitcoin-plunges-double-digits-big-101222622.html) (3 Dec 2026).
- Unbiased Headlines, [Palo Alto, CrowdStrike and Cloudflare close up 13% to 14% after NSA post-quantum warning](https://unbiasedheadlines.com/article/palo-alto-crowdstrike-and-cloudflare-close-up-13-to-14-after-nsa-post-quantum) (3 Dec 2026), using StockAnalysis closing data.
- Anthropic, [`anthropics/formal-math` — lattices](https://github.com/anthropics/formal-math/tree/main/lattices), and Cryptography Incident Review Group, [Statement 1](https://cirg.org/statements/1/) (30 Nov 2026).
- Price data: Coinbase Exchange BTC-USD and ETH-USD hourly candles, 29 November to 4 December 2026 (UTC).
