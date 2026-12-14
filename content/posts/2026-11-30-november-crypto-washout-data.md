---
title: "November's crypto washout, read as data: fear at 10, difficulty up 7.6%"
date: 2026-11-30
series: cryptocurrency-blockchain
tags: [crypto, bitcoin, ethereum, etf, market-data, backtesting, macro, federal-reserve]
summary: "Bitcoin fell about 23% in November 2026, its worst month since June 2022, while spot ETF outflows set a record and the Fear & Greed index sat at 10. This note rebuilds the month from the raw series, checks who was actually selling, looks at the difficulty and RSI divergences, reruns the month through the same signal panel as the 14 November backtest, and then puts November in its ten-year and macro context. The data says capitulation and liquidity event at the same time, and it says nothing reliable about December."
---

November broke the story crypto had been telling itself all year. Bitcoin closed the month near $59,300, down about 23% from the end of October. That is the worst calendar month since June 2022, and the seventh-worst month in Coinbase's daily record going back to July 2015. Ether fell about 27% and Solana about 26%. Nine of the largest tokens by market value all fell between 22% and 29%.

The question is the usual one after a month like this: capitulation, liquidity event, or both? The honest answer from the data is both, and the split matters. Some of what happened was people selling. Some of it was machines selling because other machines had sold first. Some of it was the calendar: an options expiry, an ETF flow streak, and a Federal Reserve meeting all landing in the same fortnight.

This note rebuilds November from the raw series, then checks three claims that circulated while it was happening, then puts the month in its ten-year and macro context. Nothing here is a prediction for December, and nothing here is financial advice. The point is the same as the [14 November backtest](/notes/2026-11-14-signal-bias-vs-always-long-backtest): show the base rate next to the signal, and say plainly where the data stops.

## A note on the numbers before we start

Every figure in this piece is as of the **28 November close**, the last complete daily close available when it was written. The 30 November close was still forming. Prices are Coinbase BTC-USD daily closes in UTC unless I say otherwise, because that is the series the ten-year table in section 5 uses, and mixing venues mid-article is how small errors creep in.

That choice is also why you will see different November returns quoted elsewhere. Depending on venue and cut-off, Bitcoin's November reads anywhere from -22.5% (CoinGlass) to -24.6% (the morning briefing figure, Binance-based). CoinGecko's exchange average gives -23.5%. On the Coinbase series I use here, the month runs -23.4% to the 28 November close. The spread is measurement, not disagreement: the direction and the size are the same everywhere. Where a figure comes from a different source or a different date, I say so in the text.

The same applies to the two ETF totals you may have seen, $5.39 billion and $5.78 billion. Both are Farside Investors data. The first is through 25 November, the second through 27 November. They are the same streak, two days apart, not two estimates.

## 1. The month in numbers

Bitcoin opened November near $78,000. It touched $81,131 on 4 November, the high of the month, then fell in four of the next five weeks. The weekly closes tell the story with no commentary needed:

| Week ending | BTC close | Weekly change |
| --- | --- | --- |
| 25 Oct | $80,053 | -2.4% |
| 1 Nov | $78,231 | -2.3% |
| 8 Nov | $74,754 | -4.4% |
| 15 Nov | $65,315 | -12.6% |
| 22 Nov | $59,670 | -8.6% |
| 28 Nov | $59,321 | -0.6% |

The 22 November close is a partial-day reading, and the week ending 15 November did most of the damage. The intraday low came on 21 November at $55,106 on Coinbase, the lowest print since September 2024, about 52% below the October 2025 record close of $124,720. From the 4 November high to the 21 November low, the peak-to-trough swing was 32% in seventeen days.

![Bar chart of Bitcoin's weekly returns in November 2026. Weeks ending 1 November -2.3%, 8 November -4.4%, 15 November -12.6%, 22 November -8.6%, 28 November -0.6%. The 15 November week is the worst by far; the last week of the month is nearly flat.](/assets/images/november-washout-weeks.svg)

The rest of the market fell with it, and by nearly the same amount. That is the first thing worth noticing. Measured from 1 November to 28 November on CoinGecko closes, the nine largest tokens moved inside a 7.1-point band: BNB -21.7%, Bitcoin -23.5%, XRP -24.9%, Ether -27.1%, Solana -26.3%, Hyperliquid -28.8%. The mean is -25.0% and the median -24.9%. Nine assets with different supply schedules, holder bases and liquidity profiles, all down by roughly a quarter. A month that indiscriminate is a liquidity month, not a story about any one token.

Total crypto market value fell from $2.64 trillion at the start of the month to about $2.08 trillion, down 21%. Bitcoin's share of that total was about 56% on 28 November. Ether closed 28 November near $1,645, down from $2,425 on 4 November. Its low was $1,538 on 21 November, a 37% peak-to-trough fall in less than three weeks. Solana went from $95.42 to $70.30. XRP went from $1.25 to $0.94, defending $0.93 as a level the whole back half of the month.

Stocks fell too, but nothing like this. The S&P 500 was down 3.7% for November through 27 November, the Nasdaq 5.1%, the Dow 1.9%. Thanksgiving week was the S&P's best since April 2025, up 5.6%, which only underlines the gap: the same week stocks recovered, crypto kept falling. Bitcoin fell roughly six times as far as the S&P in November. Whatever drove crypto down was not just the general risk mood, even if it rhymes with it.

Thirteen of November's trading days closed up, sixteen closed down. Hold that pair of numbers. It matters in section 4, because it means the base rate itself flipped: in the window the 14 November backtest covered, "up" was the right call more often than not. In November, it was not.

## 2. Fear vs flows: who was actually selling

The Crypto Fear & Greed Index read 10 on 28 November and 11 on 29 November. Both are extreme fear. The index is a survey of surveys: volatility, volume, social media, dominance and trends, and a reading of 10 is the kind of number that gets screenshotted. It tells you how people felt. It does not tell you who sold, or how much.

The flow data does, and it is unusually clean this month. US spot Bitcoin ETFs recorded net outflows in 14 of November's first 16 sessions, and then in all eight sessions from 17 to 27 November. The eight-session streak alone took $3.44 billion out. The daily figures, from Farside Investors:

| Session | Net flow |
| --- | --- |
| 17 Nov | -$239.9M |
| 18 Nov | -$306.5M |
| 19 Nov | -$582.3M |
| 20 Nov | -$669.2M |
| 23 Nov | -$569.7M |
| 24 Nov | -$231.4M |
| 25 Nov | -$453.0M |
| 27 Nov | -$389.0M |

26 November was Thanksgiving; there was no session. 20 November was the largest single-day outflow of the month, and the three sessions from 19 to 23 November accounted for $1.82 billion, nearly a third of the monthly total.

The monthly total is a record by a wide margin. Through 25 November it was $5.39 billion, already past June 2026's previous record of $4.51 billion. Through 27 November it was $5.78 billion, with one session left. BlackRock's IBIT accounted for $4.83 billion of that, about 84%. The only inflow days in the month were 4 November (+$74.6 million) and 16 November (+$7.9 million). Ether funds bled too: $1.29 billion out in November through 25 November, including $68.5 million on the 25th alone.

![Daily net flows for US spot Bitcoin ETFs, 17 to 27 November 2026, with the cumulative total. Every session is an outflow, from -$231 million to -$669 million. The cumulative line passes -$5.78 billion by 27 November, a monthly record against June 2026's -$4.51 billion.](/assets/images/november-washout-etf-flows.svg)

Three cautions before drawing conclusions from that chart. First, Farside's rows can be revised, and the 30 November session was still to come when this was written, so the final monthly total will be a little larger than $5.78 billion. Second, flow data does not say who redeemed or why. An ETF outflow is a sale of fund shares; the fund then sells Bitcoin. It does not distinguish a pension fund de-risking from a retail holder panicking, and IBIT's 84% share mostly reflects its size. Third, ETF selling is not the whole market. The funds sold about 70,000 Bitcoin in November. That is real selling, and it is concentrated, but it is not the entire tape.

Against that selling, the other side of the ledger is the whale data, and it needs a correction to how it was first reported. CryptoQuant's 27 November report found that addresses holding 1,000 to 10,000 BTC added 121,117 BTC, taking their combined balance from 2,825,937 to 2,947,054 BTC. That figure covers **30 September to 21 November**, the fourth quarter to date, not November alone. It is still striking: this cohort sold in seven of the nine fourth quarters since 2017, and the 4.29% increase so far this quarter is the largest fourth-quarter gain since 2020. But the window matters, and so do the caveats. The cohort excludes exchange and mining-pool addresses, yet a wallet is not a person. One address can belong to a custodian or a fund. And the same report shows the other side of the trade: addresses holding at least 1,000 BTC saw unrealised profits fall about 81%, to $23.8 billion from $124.7 billion at the end of September, and booked about $2.1 billion in realised net losses across the quarter, around $197 million a day in November. The 100-to-1,000 BTC cohort shed 15,169 BTC over the same stretch. So the picture is not "whales bought the dip". It is "the largest wallets added while underwater, and smaller large wallets sold."

Then there is the mechanical selling. About $7 billion in Bitcoin options expired on Deribit at 08:00 UTC on Friday 27 November, 112,000 contracts, plus about $600 million in Ether options. The notional figure is not premiums paid and not forced selling; it is the value of the underlying the contracts referenced. But the positioning around it mattered. The put-call ratio for the expiry was 0.89, against 0.55 ahead of October's expiry. Downside protection was concentrated at $60,000, $58,000, $50,000 and $40,000, and max pain sat near $69,000 to $71,000, far above spot. With spot near $60,000, most of those puts finished in the money, and dealers hedging them had been selling into weakness. Bitcoin fell from $62,125 to $58,719 in about thirty minutes on Friday morning. In that single hour, $190 million of crypto positions were liquidated, $182 million of it longs. Across 27 November, CoinGlass counted $454 million in liquidations, $271 million of it longs, across 92,864 traders. Bitcoin alone accounted for about $178 million of it, Ether about $120 million. The 24 hours to 28 November added another $407 million.

None of that is a conspiracy. It is what a thin holiday market does when a large expiry, a record outflow streak and a price level everyone is watching arrive together. The expiry was also smaller than October's $10.8 billion, and the next large one is the quarterly expiry on 25 December. Expiry pressure rolls off; the flow streak is the part that has to stop on its own.

So who was selling? The answer the data supports: ETF holders, steadily, all month, led by IBIT; leveraged longs, violently, in the last week; and smaller large holders. The largest wallets were net buyers across the quarter while losing money on the position. Fear at 10 is the mood. The flows are the mechanism.

## 3. The divergence: difficulty up, RSI stuck oversold

Here is the part of November that does not fit a simple capitulation story. While the price fell, the network raised its bar.

Bitcoin's mining difficulty rose 7.61% on 27 November, at block 977,760, from 134.82 trillion to 145.09 trillion. It is the largest upward adjustment since February. The seven-day average hashrate recovered from a low of 894 exahashes per second on 15 November to about 1,028 on 27 November. On its face, that reads as miners committing more power while the price falls, the network getting stronger as the market gets weaker.

The mechanism is more mechanical than that, and the article that says otherwise is selling a narrative. Difficulty is a lagging response to how fast blocks arrived in the previous 2,016-block period. The blocks before this retarget took 13 days and 14 minutes instead of 14, averaging 9 minutes 18 seconds against a ten-minute target. More machines were hashing during that window, so the protocol raised the bar to slow them down. Difficulty does not measure what miners believe. It measures what they did two weeks ago.

And what they did since is less reassuring. Glassnode reported the network hashrate down 8% year over year, the first annual contraction since China's 2021 mining ban. Hashprice, revenue per unit of computing power, fell to $29.36 per petahash per day on 23 November, a record low. Miners are switching machines off. Bitcoin would need to recover from $60,000 to about $64,570 to offset the revenue shock from this adjustment alone, if transaction fees stay where they are. The adjustment also reverses most of the relief miners got on 14 November, when difficulty fell 9.13%. The new level is still 2.2% below where it stood before that cut, and 7% below the all-time high of 155.97 trillion set on 29 October 2025. The next adjustment, due around 11 December, is currently estimated down, in the region of -5% to -7%, though that estimate rests on very few blocks and is not worth much yet.

![Two lines, 27 October to 27 November 2026. The seven-day average hashrate falls from 1,081 to 894 exahashes per second by 15 November, then recovers to about 1,028 by 27 November. The Bitcoin price falls from $77,424 on 31 October to $59,321 on 28 November over the same stretch. A marker on 27 November notes difficulty rising 7.61%, from 134.82 to 145.09 trillion.](/assets/images/november-washout-difficulty.svg)

So the divergence is real, but it is not a floor. Hashrate recovered because the difficulty cut on 14 November made mining briefly more profitable, and the retarget on 27 November has already taken most of that back. The network is not voting that $60,000 is cheap. It is repricing, fortnight by fortnight, against a price that keeps falling. Difficulty is not a price floor, and treating it as one is the same mistake as treating the Fear & Greed index as a buy signal.

Ether's divergence runs the other way, and it is just as easy to misread. Its daily RSI stayed below 30 for 18 consecutive days to 28 November, the longest oversold stretch since December 2018, with the reading around 28. By 29 November the streak was at 19 to 20 days. In the two longer streaks on record (23 days in March-April 2018 and 28 days in November-December 2018), the low came on day 17 and day 27 respectively. In the 2018 case, Ether kept falling after day 19 and found its low about 12% lower. Oversold can stay oversold for weeks. During this streak Ether already fell from $2,053 to a low of $1,538.

The RSI says the rate of decline has become stretched. It does not say the decline is over. Ether also sits below its 50-day average near $2,151 and its 200-day near $2,106, and below every major moving average. An RSI under 30 after a 37% fall is a description of the fall, not a forecast of the bounce.

Bitcoin's moving averages tell the same story with a useful correction to something that circulated widely. The **EMA** death cross has printed: the 50-day exponential moving average, about $71,478, crossed below the 200-day, about $74,516, on 26 November. The **SMA** death cross, the one most people mean when they say "death cross", has not. The 50-day simple moving average is still about 3.5% above the 200-day, near $71,977, though the gap was 12% a month earlier and is closing. The last golden cross came on 8 September 2026 at about $78,456. The 21-day average slipped under the 200-day in mid-November. Price trades roughly 16% below its 50-day EMA and 19% below its 200-day EMA. Averages lag price by construction, so a cross that has not happened yet is not information about the future. It is a lagging confirmation of a fall that already happened, and the EMA/SMA distinction is exactly the kind of detail that gets lost when a chart pattern becomes a headline.

## 4. What the pipeline would have flagged

The 14 November backtest built a signal panel (moving-average crosses, RSI, MACD, Bollinger Bands, OBV, pivots) and graded it by replaying every past session with no look-ahead. The result was that the combined bias lost to always-long on all five tickers, mostly because the base rate was on always-long's side. November is the month that flips the test around, so it is worth rerunning the month through the same panel and asking what would have fired, what would have contradicted itself, and what would have hurt.

This is a qualitative replay from the published daily closes, not a new coded backtest. The numbers below are the signals' own readings as reported during the month, dated where they were observed. Running the full replay properly means pulling the daily bars and recomputing from truncated series, the way the backtest piece does it, and that is a job for the mock, not for this note. What follows is what the panel would have said, and where it would have been wrong.

**Trend signals: bearish from mid-November, and early enough to matter.** Price fell below the 50-day and 200-day averages in the first half of the month. The 21-day average crossed under the 200-day in mid-November. The EMA death cross confirmed on 26 November. A trend-following vote in this panel would have been bearish from roughly the second week and would have stayed bearish. On this month, that was the right side.

**Mean-reversion signals: bullish all month, and wrong all month.** RSI under 30 is the panel's classic "too far, too fast" vote. Ether's RSI spent the back half of November under 30, and Bitcoin's momentum readings were stretched the same way. A mean-reversion vote would have said buy the dip on every leg down: after the 15 November weekly close at $65,315, after the 21 November low at $55,106, after the 27 November expiry flush. Each dip had another leg below it. This is the whipsaw the backtest piece warned about in the abstract: mean-reversion signals are right on average in ranging markets and systematically wrong in a trending fall, and November was a trending fall.

**The combined bias: conflicted, which is the honest output.** Trend votes and mean-reversion votes are contradictory by design, and the panel averages them. In November they would have cancelled each other out for much of the month, leaving a weak or neutral bias while the price fell 23%. That looks like a failure, and in one sense it is. But the alternative, letting one family of signals dominate, is worse. The ADX-weighted version of the panel, tested in the backtest piece, did not rescue the result there either: four small gains, one large loss, nothing near the base rate. November would not have fixed that. The regimes were not the problem. The problem is that a panel of indicators is mostly different ways of measuring the same recent price move, so seven votes for "oversold" is closer to one opinion than to seven.

**The base rate flipped, and that is the real lesson.** In the backtest window, the bias lost because the market gapped up more often than not. In November, Bitcoin closed up on 13 days and down on 16. Always-long would have been right about 45% of the time. The edge the backtest piece found, that doing nothing beats a clever bias, only holds while the base rate favours doing nothing. November is the reminder that base rates are not constants. They are the market regime, and they change without asking.

Where would a signal have helped? Staying out after the trend break in mid-November, and treating the first RSI-under-30 reading as information about momentum rather than as a buy trigger. Where would it have hurt? Buying any of the three oversold readings in the second half of the month, and reading the 27 November expiry bounce ($62,125 to $58,719 and back) as a turn. The pipeline's job is not to call the bottom. It is to say which of its own votes to trust, and in November the answer was the trend votes, late and lagging as they are.

## 5. November, the last 10 years

November has a reputation as crypto's best month. The reputation is mostly one year. Here is the record, Bitcoin monthly returns from Coinbase daily closes, month-end to month-end:

| Year | November | December |
| --- | --- | --- |
| 2016 | +6.6% | +29.2% |
| 2017 | +53.6% | +28.2% |
| 2018 | -36.9% | -8.3% |
| 2019 | -17.5% | -4.8% |
| 2020 | +42.8% | +48.0% |
| 2021 | -7.1% | -18.5% |
| 2022 | -16.2% | -3.6% |
| 2023 | +8.9% | +12.1% |
| 2024 | +37.4% | -3.2% |
| 2025 | -17.5% | -3.1% |
| 2026 | -23.4% | — |

The 2026 figure is to the 28 November close. December 2016 is the close-to-close figure; other Decembers are from the same paired series as the November column, and small differences against other trackers are venue and cut-off.

![Bar chart of Bitcoin's November return, 2016 to 2026. Green bars: 2016 +6.6%, 2017 +53.6%, 2020 +42.8%, 2023 +8.9%, 2024 +37.4%. Red bars: 2018 -36.9%, 2019 -17.5%, 2021 -7.1%, 2022 -16.2%, 2025 -17.5%, 2026 -23.4%. The 2026 bar is outlined to mark it as to 28 November. A dashed line marks the 2016-2025 median of about 0%.](/assets/images/november-washout-november-returns.svg)

Four patterns stand out, and the first one is the important correction.

**November is split, not green.** Five up, five down across 2016 to 2025. The median is about 0% and the average is +5.4% in that window. Stretch the window back and the average jumps: across sixteen Novembers since 2010 the average is +35.8% and the median is +8.5%, with ten of sixteen positive. The gap between those two numbers is one year, 2013, when Bitcoin rose 454% in November. Take 2013 out and the "best month" story mostly disappears. Averages with a 454% in the sample are not averages. They are a single observation wearing a trench coat.

**Back-to-back down Novembers happen.** 2018 and 2019, 2021 and 2022, and now 2025 and 2026. That is three pairs in eleven years. 2026 is not unprecedented. It is the third repeat of a pattern that already exists.

**December after a down November has been down five times out of five.** The pairs are in the table above: -36.9% then -8.3%, -17.5% then -4.8%, -7.1% then -18.5%, -16.2% then -3.6%, -17.5% then -3.1%. In four of the five, December's fall was smaller than November's, which reads as selling slowing rather than reversing. After an up November, December was up four times out of five, with 2024 the exception at -3.2%.

![Paired bars of Bitcoin's November return against the following December's return, 2017 to 2025. In every year November fell, December fell too. In four of the five years November rose, December rose. 2024 breaks the second half of the pattern: November +37.4%, December -3.2%.](/assets/images/november-washout-november-december.svg)

Five cases is a short record, and this is where the note has to be careful. December overall is eight up and eight down since 2010. The five-for-five run is a real observation, not a law, and a sample of five cannot carry a prediction. It is worth watching, not worth betting on, and the article that turns it into a December call is doing exactly what section 7 warns against.

**October does not predict November.** October 2021 was +40.0% and November was -7.1%. October 2023 was +28.5% and November was +8.9%. October 2025 was -4.0% and November was -17.5%. October 2026 was -7.3% and November is about -23.4%. A weak October followed by a weak November happened in 2025 and 2026, but a strong October has gone both ways. There is no reliable lead-lag here.

Ether's Novembers are worse than Bitcoin's, which is worth a chart because it cuts against the idea that the whole market moves together in November.

![Grouped bars of Bitcoin versus Ether November returns, 2016 to 2026. Ether is down in six of eleven Novembers and its median is -9.6%, against Bitcoin's five of eleven and median near 0%. Ether's best November, 2020 at +60.3%, beats Bitcoin's +42.8%, and its worst, 2018 at -42.7%, is worse than Bitcoin's -36.9%.](/assets/images/november-washout-btc-eth-november.svg)

Ether's November average is +3.7% and its median is -9.6%, with five of eleven positive. The full series: 2016 -26.4%, 2017 +47.7%, 2018 -42.7%, 2019 -16.9%, 2020 +60.3%, 2021 +8.0%, 2022 -17.7%, 2023 +13.1%, 2024 +47.0%, 2025 -22.3%, 2026 -26.9% to 28 November. November is Ether's soft spot, not its strong month, and 2026 fits that pattern rather than breaking it.

## 6. Did macro and politics drive it?

Short answer: they set the direction, and crypto-specific shocks set the size. Here is the year-by-year comparison, November return against what the Fed was doing and what politics was doing.

| Year | BTC Nov | Fed / macro | Politics / crypto shock |
| --- | --- | --- | --- |
| 2016 | +6.6% | On hold, December hike coming | Trump wins the US election on 8 Nov |
| 2017 | +53.6% | Low rates, no hike in November | CME futures announcement, bull market |
| 2018 | -36.9% | Fed hiked from about 1.2% to 2.4%, balance sheet shrinking | Trade war with China, midterms, Bitcoin Cash hash war on 15 Nov breaks the $6,000 floor, SEC ICO crackdown |
| 2019 | -17.5% | Fed paused after three cuts | Trade war uncertainty |
| 2020 | +42.8% | Fed pumped more than $3T into markets, rates at zero | Biden wins, divided Congress points to more Fed stimulus, PayPal launches crypto |
| 2021 | -7.1% | Fed announces tapering, inflation spiking | Omicron variant on 26 Nov, risk-off selloff |
| 2022 | -16.2% | Fourth consecutive 75bp hike on 2 Nov | FTX collapses within days of the Fed meeting, midterms |
| 2023 | +8.9% | Fed pause, inflation cooling | Spot ETF approval expectations |
| 2024 | +37.4% | Fed cuts 25bp on 7 Nov, to 4.50–4.75% | Trump wins, Bitcoin hits $76,000, ETF inflows of $1.1B in a day |
| 2025 | -17.5% | Tightening fears return after the peak | Profit-taking after the $126,080 peak on 6 Oct |
| 2026 | -23.4% | Fed hiked 16 Sep, paused 28 Oct, December hike ~95% priced; PCE 3.8% headline, 3.3% core | Democrats win 3 Nov elections, Binance $6.3B hack on 29 Oct, AI selloff |

Three findings survive a hard look.

**Presidential election Novembers are three for three up. Midterm Novembers are zero for two.** 2016 Trump, 2020 Biden, 2024 Trump: +6.6%, +42.8%, +37.4%. Midterms: 2018 -36.9%, 2022 -16.2%. The sample is tiny, and the presidential wins coincide with easing or stimulus hopes in 2020 and 2024, so do not read this as "elections are good for Bitcoin". Read it as "the Novembers that coincided with a new president also coincided with easier money or the expectation of it".

**Fed direction matters more than the Fed level.** Easing in November: 2020 quantitative easing and 2024's cut, both up 37% to 43%. Tightening or hawkish in November: 2018, 2021 taper, 2022, 2026, all down, from -7.1% to -36.9%. The wider record backs this up. Since 2016, in the seven instances where the Fed restarted rate hikes after a pause, Bitcoin fell within thirty days every time, with a median drop of 2.4%. Zero wins, seven losses. 2018 is the closest match to 2026: the Fed hiked 84 days apart then, as it would this cycle, and Bitcoin lost 42% from the midterm election to the December hike. The December 2026 meeting is on 9 December, and the market prices a 25bp hike at about 95%, which would take the funds rate to 4.00–4.25%. The hike itself is largely priced. The forward guidance and the January follow-through, priced around 59%, are not.

**Crypto shocks override macro.** The hash war in 2018, FTX in 2022, the Binance hack in 2026. In each case the macro was already tight and the crypto shock turned a down month into a washout. 2022 is the cleanest example: the November hike was expected, FTX was not, and the people who studied the month afterwards concluded the real shock was FTX, not the Fed. 2026 rhymes most with 2018 and 2022. A Fed raising rates after a pause, a trade war running through tariffs (new duties on fourteen economies were announced in November), an exchange shock, and a December hike looming. The Fed's target was around 4% at this point four years ago, on its way to 5.25–5.50%. Today it is 3.75–4.00%, with a December hike expected. Different level, same direction.

One more comparison, because it disciplines the macro story: stocks. The S&P 500 fell 3.7% in November, the Nasdaq 5.1%. That is a bad month for equities and a normal one for crypto's worst months. If macro alone explained November, crypto and stocks would have fallen together. They fell in the same direction at very different speeds, which is what you expect when a macro headwind meets crypto-specific selling: ETF redemptions, an expiry, liquidations. Macro set the weather. The flows set the damage.

## 7. What this does not prove

- **Correlation is not causation.** Five Decembers following five down Novembers is a pattern in a sample of five. It is not a mechanism, and December 2026 can break it without anything being "wrong" with the data.
- **One month is not a regime.** November 2026 is the worst month since June 2022 and the seventh-worst in eleven years. It is also one month, and the month before it, October, was -7.3%. Two bad months are a drawdown, not a verdict on the cycle.
- **ETF outflows are not the same as spot selling only.** They are one channel, large and visible. Exchange flows, derivatives and over-the-counter desks are the rest of the picture, and this note does not have their data.
- **Difficulty is not a price floor.** It is a fortnightly adjustment to how fast blocks arrived. Miners are under real pressure, hashprice is at a record low, and the next adjustment is estimated down.
- **Oversold is not a bottom.** Ether's RSI has been under 30 for eighteen days, and in 2018 the low came on day twenty-seven.
- **No December prediction follows from any of this.** The open questions are dated and checkable: the jobs report on 4 December, the Fed decision on 9 December, whether Bitcoin reclaims $60,000 and holds it, and whether the ETF flow streak breaks. Those are the things to watch, not a call.

## Conclusion: a checklist for the next washout

November 2026 will be remembered as the month the ETF bid broke, fear hit 10, and the network raised its difficulty anyway. The honest summary is shorter than that. Flows left, leverage flushed, the largest wallets bought while losing money, and the macro wind was in the market's face the whole time.

The useful output is not a view on December. It is a checklist, the same one this note used, in the order that matters:

1. **Flows first.** Daily ETF net flows, by fund, and whether the streak breaks. A single inflow day after eight outflows is information. A second one is a change.
2. **Difficulty second, with the mechanism attached.** The next adjustment is due around 11 December. Read it as a lagging response to block times, not as a vote.
3. **RSI duration, not RSI level.** How many days under 30, and what happened on day 17 and day 27 last time. The level tells you it is stretched. The duration tells you stretched can persist.
4. **Whale wallets, with the window stated.** Which cohort, which dates, and whether exchange addresses are excluded. A number without a window is a rumour.
5. **The expiry calendar.** The next large one is the quarterly expiry on 25 December. Mark it before the week it lands, not after.

Does December 2026 follow the five-for-five pattern, or break it? The data will answer that by the end of the month, and the answer will be a single observation either way. What November proved is narrower and more useful: when the flows turn, the signals that say "too far, too fast" will be early, the ones that say "follow the trend" will be late, and the base rate, the thing the backtest piece said to check first, can flip in a single month.

## References

- Farside Investors, US spot Bitcoin and Ether ETF daily flows, November 2026
- CryptoQuant, fourth-quarter whale report, 27 November 2026, via Cointelegraph — [cointelegraph.com](https://cointelegraph.com/markets/bitcoin-whales-pile-btc-despite-shrinking-profit-cushion)
- mempool.space, mining difficulty and hashrate data, November 2026
- CoinGlass, Bitcoin price history and liquidation data, November 2026
- Alternative.me, Crypto Fear & Greed Index, November 2026
- CoinStats, "Bitcoin in November: What Ten Years of Monthly Returns Show" — [coinstats.app](https://coinstats.app/news/a94efcb93ceb8066851aab827336f8bc9d5280f5dbeada609e8dda2eabec912a_Bitcoin-in-November-What-Ten-Years-of-Monthly-Returns-Show-After-the-Weakest-October/)
- ReturnsView, Bitcoin and Ethereum monthly returns heatmaps, 2010–2026 — [returnsview.com](https://returnsview.com/coin/bitcoin/)
- "My signal bias loses to always-long: an honest backtest", 14 November 2026
- "Crypto Asset Data: Why Clean Data is the Difference Between an Agent That Works and One That Hallucinates", 8 June 2026
- "When a Crypto Exchange Winds Down: Liquidity Pressure and the Data You Need to Save", 15 September 2026
