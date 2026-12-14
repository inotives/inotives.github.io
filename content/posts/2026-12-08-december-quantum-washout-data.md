---
title: "December's quantum washout, read as data: fear at 2, $9bn realised in two days"
date: 2026-12-08
series: cryptocurrency-blockchain
tags: [crypto, bitcoin, ethereum, etf, market-data, macro, federal-reserve, post-quantum]
summary: "Bitcoin fell about 21% in the first week of December 2026, its worst week since June 2022, on a chain of cryptography statements that named no coin and proved no attack. This note rebuilds the week from the raw series, checks who was actually selling, follows a 2009 miner moving 17,050 BTC that sold nothing, and puts December in its ten-year context. The data says panic and preparation at the same time, and it says nothing reliable about the rest of the month."
---

December opened with November's losses still on the screen and made them worse in a week. Bitcoin closed 30 November near $59,600. By Saturday 5 December it printed $40,811 on Coinbase, the lowest since January 2024, about 68% below the October 2025 record. By Monday 7 December it was trading near $47,400. Month-to-date: about -21%, already worse than any full December in the ten-year table in section 7, with 24 days left.

The trigger was not a hack, not an exchange failure, and not a demonstrated attack on Bitcoin. It was a sequence of statements about cryptography, each vaguer than the market's reading of it, landing on a market already down 23% in November, heavily long, with thin bids below $55,000.

The question after a week like this is the same one the [November washout](/notes/2026-11-30-november-crypto-washout-data) asked: panic, or preparation? The honest answer from the data is both, and the split matters. Some of what happened was people selling. Some of it was machines selling because other machines had sold first. And some of it was the opposite of selling: a miner moving coins mined in 2009 out of addresses a quantum computer could one day read, and nine engineers pledging to make Bitcoin post-quantum safe by January.

This note rebuilds the first week of December from the raw series, then checks the claims that circulated while it was happening, then puts the week in its ten-year and macro context. Nothing here is a prediction for the rest of December, and nothing here is financial advice. The point is the same as the November piece: show the base rate next to the signal, and say plainly where the data stops.

## A note on the numbers before we start

Every figure in this piece is as of the **7 December close**, the last complete daily close available when it was written. This is a first-week read, not a month-end one like the November article. December still has 24 days to run, and the numbers below will move. The December instalment of this monthly series will need a month-end close; this is the week that forced the issue early.

Prices are Binance BTC-USDT daily closes in UTC unless I say otherwise, because that is the one internally consistent venue for all four coins in the table in section 1. Coinbase BTC-USD checkpoints are given alongside, because that is the series the ten-year table in section 7 uses, and the two venues differ by tens of dollars on a $47,000 price. "The close" is a convention for a 24/7 market. Where a figure comes from a different source or a different cut-off, I say so in the text.

Three date corrections, because the first version of this story got them wrong and the wrong versions are still circulating. **3 December was a Thursday, not a Wednesday.** Wednesday was 2 December, when Bitcoin's intraday high was about $60,650 and it closed near $58,900. Bitcoin first traded below $50,000 on **Friday 4 December**, not Thursday; on Thursday its low was about $50,730 and it closed near $52,800. **Glassnode's $4 billion realised-loss day was Thursday 3 December**, and Friday was about $5 billion, a new record the next day. And the Fear & Greed reading of 2 is **CoinMarketCap's** index on Saturday 5 December, not Alternative.me's, which printed 6 that day. Section 6 gives both indices side by side so the confusion does not happen again.

The same applies to the $47,400 figure. That is where Bitcoin traded on Monday 7 December, not a settled UTC close on any single venue: Binance closed the day at $47,185, other aggregators put it at $47,392 to $47,671, and the Coinbase intraday high was $48,737. Treat it as a trading level, not a close.

## 1. The week in numbers

Bitcoin opened December near $59,600 and spent the first two days going nowhere. Then it fell 10.3% on Thursday 3 December and 13.9% on Friday 4 December. The daily closes, Binance USDT in UTC:

| Day | BTC close | Daily change |
| --- | --- | --- |
| 30 Nov | $59,613 | — |
| 1 Dec | $59,696 | +0.1% |
| 2 Dec | $58,935 | -1.3% |
| 3 Dec | $52,853 | -10.3% |
| 4 Dec | $45,500 | -13.9% |
| 5 Dec | $43,079 | -5.3% |
| 6 Dec | $46,429 | +7.8% |
| 7 Dec | $47,185 | +1.6% |

The intraday low came on Saturday 5 December at $40,811 on Coinbase ($40,833 on Binance), the lowest print since 26 January 2024. From the 1 December intraday high of $61,500 to that low, the peak-to-trough swing was 34% in four days. From the 6 October 2025 record of $126,296, the fall is 68%. Month-to-date to 7 December: -20.9% on Binance, about -20.4% on Coinbase. Either way it is already worse than 2021's -18.9%, the worst full December in the ten-year table.

![Daily Bitcoin closes, 30 November to 7 December 2026. $59,613, $59,696, $58,935, then $52,853, $45,500, $43,079, recovering to $46,429 and $47,185. The low of $40,811 on 5 December is marked.](/assets/images/december-washout-daily-closes.svg)

The rest of the market fell with it, and by nearly the same amount. That is the first thing worth noticing, and it is the same pattern as November. Measured on the same Binance closes, Ether went from $1,664 on 1 December to about $1,443–$1,466 on 7 December, down 12–13%. Solana went from $72.49 to $61.81, down about 15%. XRP went from $0.9474 to $0.7958, down about 16%. Total crypto market value dropped below $2 trillion on 3 December, the first time since September 2024, hit $1.64 trillion on 5 December, and recovered to about $1.81 trillion on 7 December. A week that indiscriminate is a liquidity week, not a story about any one token.

Stocks fell too, but nothing like this, and not on the same days. The S&P 500 closed 7,404.20 on 1 December and 7,222.54 on 7 December; the Nasdaq went from 24,800.05 to 23,826.04. For the week to Friday 4 December, the S&P was down 0.01% and the Nasdaq up 0.24% while Bitcoin fell about 23%. On Monday 7 December stocks fell again while Bitcoin rose. Whatever drove crypto down was not just the general risk mood, even if it rhymes with it. Section 8 takes the macro comparison apart.

## 2. The trigger, day by day

No hack, no exchange failure, no demonstrated attack on Bitcoin was announced at any point. What happened was a sequence of statements, each vaguer than the market's reading of it.

![Timeline of the cryptography statements, 30 November to 5 December 2026. Anthropic lattice papers, NSA/CISA warning, eight tech firms, weak jobs report, P = BQP rumour, Anthropic and OpenAI joint statement.](/assets/images/december-washout-trigger-timeline.svg)

**Monday 30 November.** Anthropic publishes four theoretical lattice-cryptography papers. An internal research Claude model found a quantum algorithm for certain structured-lattice problems behind the NIST post-quantum standards ML-KEM and ML-DSA, running in quasi-polynomial time. Anthropic's own assessment: the findings "do not have practical, real-world consequences for today's security systems". The algorithm is "galactic": it only wins at key sizes far larger than anything deployed. A 21-member Cryptography Incident Review Group, briefed on 16 November, assessed the same day that even 2^1,000 quantum operations would not cover the cost against ML-KEM-512 or ML-DSA-44, and recommended continuing the migration. Bitcoin **rose** about 3.3% in the twelve hours after publication. The papers were not the trigger. They were the background.

**Wednesday 2 December.** The White House Office of the National Cyber Director, the NSA and CISA issue a joint statement: US frontier-AI companies disclosed discoveries that "impact the security of some cryptography currently in use", assessed to "not present an immediate and widespread threat". The NSA's own advisory tells national-security owners to "immediately accelerate" the post-quantum transition, notes adversaries are already doing "harvest now, decrypt later", and sets a 1 January 2027 acquisition gate. **No company, algorithm or cryptocurrency is named in any government document. Bitcoin and secp256k1 are never mentioned.** Experts reading between the lines inferred that 256-bit elliptic curves, including Bitcoin's, could be weakened. That inference, not anything in the documents, is what the market traded.

**Thursday 3 December, 03:18 UTC.** Eight tech companies — Amazon, Anthropic, Apple, Cloudflare, Google, Microsoft, OpenAI, Oracle — issue a joint statement strongly supporting the guidance to move to the NIST post-quantum standards and accelerate the migration. No deadline, product or algorithm named. Cloudflare CEO Matthew Prince posts: "Yes, we were briefed on something. Yes, it's a big deal… Do not ignore this." Bitcoin fell from $58,890 at midnight UTC to $53,500 by 10:30 UTC, down 9.2%, and the sell-off began about two hours after this statement, not after the 30 November papers. The same day, the dormant miner starts moving coins (section 4) and nine Bitcoin developers pledge post-quantum priority (section 5).

**Friday 4 December.** The US jobs report prints -6,000 payrolls for November against about +90,000 expected, with October revised down. Nvidia falls 7.8% on a delayed 10-Q with material weaknesses in internal controls. Bitcoin breaks $50,000 around 18:00 UTC. Then at 19:54 UTC, Martin Shkreli posts that OpenAI told US intelligence it had proved ordinary computers can efficiently solve anything a quantum computer can. Bitcoin goes from about $48,240 at 22:35 UTC to $42,000 on Binance by 23:09 UTC, down about 13% in 34 minutes. Former OpenAI researcher Will DePue denies it within the hour, OpenAI scientist Dan Roberts confirms "we do not have this result", and chief research officer Mark Chen denies it the next day. No paper, proof or formal OpenAI statement has surfaced. The price bounced above $46,000 by 23:40 UTC, then faded to the Saturday low.

**Saturday 5 December.** Anthropic and OpenAI publish a joint statement: researchers at both labs, testing unreleased models, separately found weaknesses in some of the cryptography that protects the internet. "The weaknesses are in the underlying mathematics and have always existed. These findings do not affect NIST's post-quantum standards and they aren't an immediate threat to the public." Both labs are pulling their own migration forward from several years out to the first half of 2027, with critical systems finishing earlier. The methods and exact discovery timelines are not published. Bitcoin prints its low that day, then the recovery begins.

What the market was reacting to, in one line: not a demonstrated break of Bitcoin, but an official warning that *something* in classical cryptography is weaker than believed, with the details withheld — landing on a market already down 23% in November, heavily long, with thin bids below $55,000.

## 3. Fear vs flows: who was actually selling

The flow data is unusually clean this week, and it is the part of the story that holds up best. US spot Bitcoin ETFs, from Farside Investors:

| Session | Net flow |
| --- | --- |
| 30 Nov | -$423.5M |
| 1 Dec | -$314.4M |
| 2 Dec | +$190.2M |
| 3 Dec | -$715.6M |
| 4 Dec | -$535.7M |
| **Week 30 Nov–4 Dec** | **-$1,799.0M** |

The week is the **second-largest weekly outflow on record**, behind only $2,619 million in the final week of February 2025. It edges the previous second place, the week of 16–20 November 2026 at $1,790 million, by $9 million. BlackRock's IBIT accounted for $1,535.7 million of it, about 85%, its largest weekly outflow on record. The only inflow day was Wednesday 2 December. December 1–4 alone was -$1,375.5 million.

![Daily net flows for US spot Bitcoin ETFs, 30 November to 4 December 2026, with the cumulative total. One inflow day, 2 December at +$190 million, against four outflow days. The cumulative line passes -$1,799 million, the second-largest weekly outflow on record.](/assets/images/december-washout-etf-flows.svg)

Ether funds bled too: -$364.7 million for the week, the tenth straight week of net outflows, and Friday 4 December was the fourteenth consecutive outflow session, part of a streak of about $957 million since 16 November. No inflow day since 13 November.

Three cautions before drawing conclusions from that chart, the same three as November. First, Farside's rows can be revised, and the 7 December session was still partial when this was written (showing +$343.8 million with IBIT blank), so do not present it as a final day. Second, flow data does not say who redeemed or why. An ETF outflow is a sale of fund shares; the fund then sells Bitcoin. It does not distinguish a pension fund de-risking from a retail holder panicking, and IBIT's 85% share mostly reflects its size. Third, ETF selling is not the whole market. Fund net assets fell $15.3 billion in the week, but only $1.8 billion of that was flows. The rest was price.

Then there is the leveraged selling, and this week it was much larger than November's. CoinGlass calendar-day liquidations: $2.76 billion on 3 December, **$3.66 billion on 4 December**, $1.37 billion on 5 December, $513 million on 6 December. The largest single hour was 22:00 UTC on 4 December, about $1.47 billion liquidated, almost all of it longs. The rolling 24-hour snapshots tell the same story at a different window: $2.81 billion and 329,025 traders on 3 December, about $3.6 billion and 497,530 traders on 4 December. Do not add the rolling and calendar-day figures together. They are two windows on the same flush.

Glassnode's realised-loss figures are the starkest of the week, and they need the date correction from the note above. **Thursday 3 December: about $4.03 billion in entity-adjusted realised losses**, which Glassnode called its largest capitulation day ever, against a previous peak of about $3.2 billion in June 2022. **Friday 4 December: about $5 billion**, a new single-day record set the next day. Two-day total: about **$9 billion**, the most ever. Almost all of it came from coins bought in the last two years. A realised loss is a loss on coins that moved below their last-move price, entity-adjusted to filter same-owner shuffles. It is not cash leaving the market, and it excludes futures liquidations. But as a measure of capitulation, $9 billion in two days is the largest on record, and it happened on consecutive days.

The whale data cuts both ways, and both halves matter. Glassnode reported whale deposits to exchanges over 24 hours among the largest since 2023, with daily net exchange inflows approaching 20,000 BTC on 3 December, and large wallets cutting about 40,000 BTC in the week. CryptoQuant flagged about 133,000 BTC of gross exchange inflows on Friday morning, the largest one-day deposit since FTX in November 2022. Against that, accumulation addresses added 85,000 BTC in thirty days, the largest since December 2022, and the 1,000-to-10,000 BTC cohort added 75,346 BTC in the same window. So the picture is not "whales sold". It is "whales deposited to exchanges in size while other large holders kept accumulating, and the largest wallets' unrealised profits fell 81% since September, from $124.7 billion to $23.8 billion." Deposits are not sales, and a wallet is not a person. But the exchange inflow is the part of the tape that lines up with the price action, and the accumulation is the part that lines up with the bounce.

So who was selling? The answer the data supports: ETF holders, steadily, all week, led by IBIT; leveraged longs, violently, on Thursday and Friday; and large wallets moving coins to exchanges in the largest volumes since 2023. The $9 billion of realised losses is the capitulation. The accumulation addresses are the other side of it. Fear at 2 is the mood. The flows are the mechanism.

## 4. The dormant miner: 17,050 BTC moved, nothing sold

The most misread event of the week is also the most interesting one. A miner holding coinbase rewards from December 2009 to January 2010 started moving them on 3 December at 04:27 UTC, the morning after the NSA warning. By 7 December, 341 block rewards had moved: **17,050 BTC, about $814–817 million**, mined in blocks 29,961 to 33,915, between 16 December 2009 and 9 January 2010. Galaxy's estimate is that the total could reach 21,000–22,000 BTC.

What moved, and where it went, is what matters. The coins moved from P2PK outputs — addresses where the public key is exposed directly on-chain, and therefore, in a post-quantum world, the most exposed kind — into new SegWit P2WSH addresses, where the key stays hidden until spent. Single-output, version-1, low-fee transactions, identically built. **No movement onward, no exchange deposits.** Of 38,955 BTC aged seven years or more that moved that week, only about 2% reached exchanges. The sweep was about 90% complete by 7 December.

It is not Satoshi. Galaxy and others note that 112 of the moved rewards are tied to keys that signed the May 2020 message calling Craig Wright "a liar and a fraud". Kairos Research reads the pattern as a private miner who found 10–15% of blocks at the time. The owner has not commented.

Every analyst quoted reads it the same way: a custody and security migration out of quantum-exposed addresses, not a sale. Kairos co-founder Ian Unsworth calls it "an unhurried custody upgrade out of quantum-exposed coins rather than a sale". Isabel Foxen Duke, co-author of a Bitcoin quantum-exposure proposal, describes 17,100 BTC "moved out of quantum-exposed legacy addresses over the past week". The timing, the morning after the NSA warning, is what made it market-moving as a *signal*, even though nothing was sold. These are also the longest-dormant coins ever to move: no coin, including earlier-2009 coins, had gone longer between creation and spend.

There were other dormant moves the same week, at lower confidence: 61 miner wallets moving 3,050 BTC over 26 hours, a miner moving 3,700 BTC mined 17 or more years ago. The pattern is the same in each case: old coins leaving exposed-key addresses for hidden-key ones. The market read it as whales fleeing. The chain says the opposite. The coins left the addresses a quantum computer could read, and stopped there.

## 5. The post-quantum response

The engineering response moved faster than the market did. On 3 December at 21:22 UTC, nine Bitcoin developers — Antoine Poinsot, Cory Fields, Greg Sanders, Jonas Nick, Matt Corallo, Michael Ford, Murch, Pieter Wuille and Tim Ruffing — published a joint statement on Delving Bitcoin: "We are making the availability of post-quantum signatures in Bitcoin our top priority." Draft proposals by **end of January 2027** for transacting "without relying solely on elliptic curve cryptography": a post-quantum signature scheme, its integration into Bitcoin Script, and at least one new output type.

The statement carries its own caveats, and they are worth quoting: "We are not aware of any concrete attacks, and have no non-public information." The signers write as individuals, not for any organisation. Proposals will be reviewed in public, and adoption "will depend on Bitcoin's users like any other proposal". No scheme is chosen, no activation date set. The groundwork already existed: draft BIP-360 on pay-to-Merkle-root and BIP-361 on a phased sunset of ECDSA and Schnorr were published earlier in 2026. Follow-ups landed within days: Wuille's individual proposal on 6 December, Poinsot's design for a cryptography upgrade on 7 December.

On Monday 7 December, the Bitcoin Security Consortium said its members "support the plan of Bitcoin developers who committed on December 3rd to prioritize availability of post-quantum signatures in Bitcoin" and "will help fund, review, and test these proposals". The nine members: Anchorage Digital, ARK Invest, BlackRock, Block, Blockstream, Coinbase, Fidelity Digital Assets, Galaxy and Strategy. The consortium launched in July 2026 with $15 million in pledges over three years for Bitcoin security work, quantum readiness named a priority from the start. Each member directs its own funding; there is no pooled fund, and the consortium does not develop or direct the protocol. Coinbase CEO Brian Armstrong separately called a "code red" on post-quantum work on 3 December.

That is the full arc of the week in one paragraph. A theoretical finding, a government warning, a market panic, a miner moving coins out of exposed addresses, nine engineers pledging a fix by January, and the largest holders in the ecosystem offering to fund it. The [post-quantum migration piece](/notes/2026-12-07-post-quantum-migration-2027-deadline) covers the engineering deadlines in detail. This note is the market-data read: the panic and the preparation happened in the same seven days, and the preparation is the part that will still matter in January.

## 6. The internals: fear, RSI, difficulty, whales

**Fear, two indices, do not conflate them.** Alternative.me, the original daily index, read 12, 12, 13, 6, 9, 8, 6, 7 across 1–8 December. All extreme fear. Its all-time low is 5, set in February 2026. CoinMarketCap's index, a different methodology on an intraday basis, read 10, 10, 7, 3, **2**, 3, 3 across 1–7 December. The 2, at 07:00 UTC on Saturday 5 December, broke its previous record of 3 set the day before, and CoinMarketCap called it its lowest reading ever. If the November article used Alternative.me, the like-for-like December readings are 12 down to 6, and the "record low of 2" belongs to CoinMarketCap, dated 5 December. The chart below shows both, because the disagreement between them is itself information: two ways of measuring fear, both at their extremes, on different scales.

![Two Fear & Greed series, 1 to 7 December 2026. Alternative.me: 12, 12, 13, 6, 9, 8, 6. CoinMarketCap: 10, 10, 7, 3, 2, 3, 3. Both in extreme fear all week; CoinMarketCap hits a record low of 2 on 5 December.](/assets/images/december-washout-fear-greed.svg)

**RSI: the most oversold daily reading since November 2018.** Bitcoin's daily RSI (14) hit 14.2 on 4 December. A Bitstamp-based calculation puts the same close at 12.7, with only 19–20 November 2018 lower since August 2011. Quote the range and the source, not a single number. Ether's RSI was about 27.7, Solana's about 31.2, XRP's about 25.2 on 6 December. History cuts both ways on readings like these. December 2018's fear of 9–11 marked a bottom. February 2026's fear of 5 did not: Bitcoin was about 30% lower ten months later. June 2022's fear of 6 fell for five more months. November 2018's RSI of 9.6 bottomed 25 days later, another 28% lower. A 14.2 RSI has coincided with both capitulation lows and further legs down. It says the rate of decline has become stretched. It does not say the decline is over.

**Difficulty: no change, and the contrast with November matters.** Bitcoin's mining difficulty stands at 145.09 trillion, set on 27 November with a 7.61% rise. There was no adjustment in the first week of December. The next one, due around 12 December, is estimated down 6.2% to 6.4%. November's article made a point of the difficulty rising while the price fell, and then explained why that was a lagging response to block times, not a vote. December's adjustment will do the same thing in reverse: it will reflect the hashrate falling as miners switch machines off, with hashprice at a record low, and it will not be a price floor either.

**Whales, with the window stated.** The November article's rule applies here too: a number without a window is a rumour. The 1,000-to-10,000 BTC cohort added 75,346 BTC in thirty days. Accumulation addresses added 85,000 BTC in the same window. Large wallets cut about 40,000 BTC in the week to 3 December. Exchange balances rose about 20,500 BTC. All four can be true at once, because they measure different cohorts over different windows. The one that lines up with the price action is the exchange inflow. The ones that line up with the bounce are the accumulation figures. Neither is the whole market.

## 7. December, the last 10 years

December has no reputation to defend. Here is the record, Bitcoin monthly returns from Coinbase daily closes, month-end to month-end, from the same KCEX table the November article's source used:

| December | BTC December return | November return |
| --- | --- | --- |
| 2016 | +31.1% | +6.6% |
| 2017 | +40.0% | +53.6% |
| 2018 | -7.2% | -36.9% |
| 2019 | -5.2% | -17.5% |
| 2020 | +47.1% | +42.8% |
| 2021 | -18.9% | -7.1% |
| 2022 | -3.7% | -16.2% |
| 2023 | +12.1% | +8.9% |
| 2024 | -3.2% | +37.4% |
| 2025 | -3.2% | -17.5% |
| **2026, to 7 Dec** | **-20.9%** | **-23.1%** |

The 2026 figure is month-to-date to the 7 December Binance close, against the 30 November close. Other aggregators differ by about one to two points on the historical years, venue and definition. Use this table and footnote the discrepancy; do not mix the two.

![Bar chart of Bitcoin's December return, 2016 to 2026. Green bars: 2016 +31.1%, 2017 +40.0%, 2020 +47.1%, 2023 +12.1%. Red bars: 2018 -7.2%, 2019 -5.2%, 2021 -18.9%, 2022 -3.7%, 2024 -3.2%, 2025 -3.2%, 2026 -20.9% to 7 December. The 2026 bar is outlined to mark it as month-to-date.](/assets/images/december-washout-december-returns.svg)

Three patterns stand out, and the first one is the important correction to the November article's own table.

**December is split, like November.** Five up, five down across 2016 to 2025. The mean is +9.4% and the median is -3.2%. The mean is carried by two years, 2017 and 2020, the way November's mean was carried by 2013. The median is the honest number: a typical December is slightly down.

**December 2026 is already the worst December in the table, with 24 days left.** The worst full December was 2021 at -18.9%. Month-to-date is -20.9%. The low alone, -31.5% against the 30 November close, exceeds the worst December *low* in the table except 2021's -25.7%. December would have to recover about two points just to tie the worst full December on record, and it would have to recover about eighteen points to reach the median.

**After a down November, December has been down five times out of five.** The pairs are in the table above: -36.9% then -7.2%, -17.5% then -5.2%, -7.1% then -18.9%, -16.2% then -3.7%, -17.5% then -3.2%. November 2026 was down 23.1% on the final month-end figure (the November article's -23.4% was to the 28 November close), so 2026 fits that pattern so far. In four of the five, December's fall was smaller than November's, which reads as selling slowing rather than reversing. After an up November, December was up four times out of five, with 2024 the exception at -3.2%.

Five cases is a short record, and this is where the note has to be careful, in the same words as November. December overall is eight up and eight down since 2010. The five-for-five run is a real observation, not a law, and a sample of five cannot carry a prediction. It is worth watching, not worth betting on, and the article that turns it into a December call is doing exactly what section 9 warns against.

Ether's Decembers are worse than Bitcoin's, which is worth a line because it cuts against the idea that the whole market moves together in December. Ether's December returns on the same method: 2016 -5.2%, 2017 +70.8%, 2018 +16.9%, 2019 -15.3%, 2020 +19.6%, 2021 -20.7%, 2022 -7.7%, 2023 +11.1%, 2024 -10.2%, 2025 -0.8%. Ether is down about 12–13% month-to-date in December 2026, which fits its own soft pattern rather than breaking it.

## 8. Did macro drive it?

Short answer: macro set the weather, and a cryptography scare set the size. The week gives a clean test, because stocks and crypto moved on different days for different reasons.

The Federal Reserve decides on Wednesday 9 December at 14:00 ET, with new projections and a press conference from Chair Kevin Warsh at 14:30. All 93 economists in a Reuters poll expect a 25bp hike, to 4.00–4.25%, the second hike of Warsh's tenure after September's. Futures put it at 91–100%. The decision is priced in. The market-moving questions are the projections and whether Warsh signals another hike in January, which futures price at about 67%, with two to three more hikes in 2027. The backdrop: headline PCE 3.8% year on year, core PCE 3.3%, both well above the 2% target; November payrolls at -6,000 against about +90,000 expected; the 10-year Treasury near 5.0–5.09%.

November CPI lands Thursday 10 December at 08:30 ET. Consensus is 3.7% headline year on year and 2.9% core. October printed 4.0%. One distortion to know about: no annual CPI figure for October 2025 exists as a comparison, because the Bureau of Labor Statistics did not collect data in October 2025 during the government shutdown, which can distort year-on-year base effects.

The November article's macro finding holds up here: Fed direction matters more than the Fed level. The Fed is hiking after a pause, and since 2016, in the seven instances where it restarted hikes after a pause, Bitcoin fell within thirty days every time, with a median drop of 2.4%. Zero wins, seven losses. But the week's own evidence limits how far that takes you. Stocks were essentially flat for the week to Friday 4 December — S&P -0.01%, Nasdaq +0.24% — while Bitcoin fell about 23%. The equity drivers were not crypto: Nvidia down 7.8% on Friday on the delayed 10-Q, Oracle down 9.4%, Broadcom down 7.8%, Tesla down 10% on Monday after ending the SpaceX merger talks. If macro alone explained the week, crypto and stocks would have fallen together. They fell in the same direction at very different speeds, and on different days, which is what you expect when a macro headwind meets a crypto-specific shock: ETF redemptions, a rumour, liquidations, and a statement chain about cryptography.

## 9. What the bounce does and doesn't prove

No source in this research calls the recovery to about $47,000 a confirmed bottom. The honest summary is: oversold bounce, unproven.

The case for a bounce is thin but real. CoinDesk's read is that the rebound was supported by reassurances from the AI companies and extremely oversold conditions, with the 14-day RSI well below 20. Glassnode's condition for a sustainable bounce is that spot demand leads, and traders were beginning to buy aggressively at the lows. The accumulation addresses adding 85,000 BTC in thirty days point the same way.

The case against is louder. Galaxy Digital dropped its June bottom call: losing the $58,525 June low marked "the start of a move to a materially lower low", with a historical median near $28,200. CoinEx founder Haipo Yang puts the bottom in late 2027 at $20,000–$30,000 and calls current trading "garbage time", with $60,000 as major resistance. BlockTower co-founder Ari Paul names $30,000–$35,000 as a backup buy zone. ARK's Cathie Wood had called a bottom at the realised price near $51,943; sellers broke it within hours on Friday. Standard Chartered cut its targets on 4 December: 2026 to $60,000 from $100,000, 2027 to $100,000 from $200,000, 2030 to $250,000 from $500,000, citing about 6.5 million BTC vulnerable to a powerful quantum computer.

The technical read is non-committal in the useful way. Bitcoin sliced through the 61.8% Fibonacci retracement of the lifetime advance, $48,215 from the October 2025 peak above $126,000. Historically that level acted as "the gateway" to the floor, with final cycle lows printing beneath it. "Pinpointing an exact market bottom remains impossible." Glassnode's line between capitulation and recovery was a weekly close above $54,000. Bitcoin closed the week near $48,000.

And the calendar has one more date in it. The Deribit quarterly expiry lands Friday 25 December at 08:00 UTC, with about 198,735 BTC of open interest, about $9.6 billion, put-call 0.73, max pain $65,000. CME December options last trade on 24 December. Max pain is a mechanical calculation from open interest, not a forecast, and it will move daily. But November's lesson applies: an expiry does not create selling on its own, and it is the week it lands in that matters.

## What this does not prove

- **Correlation is not causation.** Five Decembers following five down Novembers is a pattern in a sample of five. It is not a mechanism, and December 2026 can break it without anything being "wrong" with the data.
- **One week is not a month.** December 2026 is the worst December in the table after seven days. It is also seven days, and the month before it, November, was -23.1%. Two bad months are a drawdown, not a verdict on the cycle.
- **A statement is not an attack.** No demonstrated break of Bitcoin was announced at any point. The market traded an official warning with the details withheld, plus a rumour that was denied within the hour.
- **A dormant wallet moving is not a dormant wallet selling.** The 17,050 BTC left exposed-key addresses for hidden-key ones and stopped there. The signal was the timing, not a sale.
- **Oversold is not a bottom.** A 14.2 RSI has coincided with both capitulation lows and further legs down, and in 2018 the low came 25 days after the RSI bottomed.
- **No rest-of-December prediction follows from any of this.** The open questions are dated and checkable: the Fed decision on 9 December, CPI on 10 December, the difficulty adjustment around 12 December, whether Bitcoin reclaims $54,000 and holds it, and whether the ETF flow streak breaks. Those are the things to watch, not a call.

## Conclusion: a checklist for the rest of December

The first week of December 2026 will be remembered as the week a cryptography scare took Bitcoin to $40,811, fear hit 2 on one index and 6 on the other, and $9 billion of losses were realised in two days. The honest summary is shorter than that. Flows left, leverage flushed, a miner moved 17,050 BTC out of addresses a quantum computer could read, nine engineers pledged a fix by January, and the largest holders in the ecosystem offered to fund it.

The useful output is not a view on the rest of December. It is a checklist, the same one the November note used, in the order that matters:

1. **Flows first.** Daily ETF net flows, by fund, and whether the streak breaks. A single inflow day after a week of outflows is information. A second one is a change. The 7 December session was still partial when this was written; watch whether the inflow holds.
2. **The difficulty adjustment around 12 December.** Read it as a lagging response to block times, not as a vote. The estimate is down 6% or so, and it will move before the block is found.
3. **RSI duration, not RSI level.** How many days under 30, and what happened on day 17 and day 27 last time. The level tells you it is stretched. The duration tells you stretched can persist.
4. **The dormant wallets, with the destination stated.** Which addresses, which format, and whether anything reached an exchange. A move to hidden-key addresses is preparation. A move to an exchange is selling.
5. **The expiry calendar.** The next large one is the quarterly expiry on 25 December. Mark it before the week it lands, not after.

Does December 2026 follow the five-for-five pattern, or break it? The data will answer that by the end of the month, and the answer will be a single observation either way. What the first week proved is narrower and more useful: when the flows turn, the signals that say "too far, too fast" will be early, the ones that say "follow the trend" will be late, and the base rate, the thing the November piece said to check first, can flip in a single week.

## References

- Farside Investors, US spot Bitcoin and Ether ETF daily flows, December 2026 — [farside.co.uk/btc](https://farside.co.uk/btc/) and [farside.co.uk/eth](https://farside.co.uk/eth/)
- Anthropic and OpenAI, joint statement on cryptography, 5 December 2026 — [anthropic.com](https://www.anthropic.com/news/joint-statement-cryptography)
- Pieter Wuille and eight Bitcoin developers, joint statement on post-quantum signature prioritisation, 3 December 2026 — [delvingbitcoin.org](https://delvingbitcoin.org/t/joint-statement-on-post-quantum-signature-prioritization/3166)
- KCEX, Bitcoin and Ether December performance history, Coinbase data — [blog.kcex.com](https://blog.kcex.com/kcex-guide/bitcoin-ether-december-performance-history-data-guide/)
- Glassnode, realised losses, 3–4 December 2026, via The Defiant and NewsBTC
- CoinGlass, liquidation data, December 2026
- Alternative.me and CoinMarketCap, Crypto Fear & Greed Index, December 2026
- mempool.space, mining difficulty and hashrate data, December 2026
- [November's crypto washout, read as data: fear at 10, difficulty up 7.6%](/notes/2026-11-30-november-crypto-washout-data)
- [Post-quantum migration, for real: what Anthropic and OpenAI's 2027 deadline means for your systems](/notes/2026-12-07-post-quantum-migration-2027-deadline)
- [My signal bias loses to always-long: an honest backtest](/notes/2026-11-14-signal-bias-vs-always-long-backtest)
