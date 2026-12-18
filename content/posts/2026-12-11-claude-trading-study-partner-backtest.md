---
title: "Claude as a trading study partner: I ran the trending repo through an honest backtest"
date: 2026-12-11
tags: [backtesting, claude, claude-api, quant-trading, look-ahead-bias, paper-trading, github-trending]
series: ai-engineer-with-claude
summary: "RitOnchain/awesome-claude-trading topped GitHub's daily star-velocity chart this week: 44 strategy pages, 13 Python backtests and a Claude prompt on every page. I ran its coded strategies against buy-and-hold SPY, had Claude write five of the missing backtests, run the repo's own /critique command on every script, tutor me through four pages and paper trade SPY for 112 sessions. Only one strategy beat SPY on return, the shared backtest engine trades a day earlier than it says, Claude's own code was stricter than the repo's, and when asked to trade, Claude held the index every single day."
---

[RitOnchain/awesome-claude-trading](https://github.com/RitOnchain/awesome-claude-trading) was created on 8 December. By the next day it was first on [ghtrends.dev's daily chart](https://www.ghtrends.dev/daily/) with **+1,595 stars** in the UTC day of 9 December, just ahead of stablyai/orca (+1,565). As I write it has 4,211 stars and 627 forks.

It's a course that lives entirely in a repo. A learning map runs from Stage 0 (orientation) to Stage 7 (paper trading, then small and live). There are 44 strategy pages rewritten from published research, each with the idea, the rules and a "How it fails" section, and 13 runnable Python backtests that share one small engine, `qtlib.py`. Every page carries ready-made "Ask Claude" links: explain and quiz me, write the full backtest, tear it apart like a skeptical PM. The repo's `CLAUDE.md` casts Claude as a "patient, rigorous quant trading tutor".

Last month I ran [my own signal bias through an honest backtest](/notes/2026-11-14-signal-bias-vs-always-long-backtest) and it lost to always-long. The obvious follow-up was to put this repo through the same test, and then test the other half of its pitch: Claude as the study partner.

I did that in five steps:

1. Run the 13 coded strategies on real data against buy-and-hold SPY.
2. Have Claude write backtests for five strategies the repo ships without code.
3. Run the repo's own `/critique` command on every script and grade the results.
4. Use the "explain + quiz me" prompts as a student would, including a bad answer and a bad idea.
5. Let Claude paper trade SPY one session at a time, in a window after its training cutoff.

The API bill for steps 2 to 5 came to **$10.41**. Every script, prompt, answer and result is in [`notes/researches/claude-trading/`](https://github.com/inotives/inotives.github.io/tree/master/notes/researches/claude-trading) in this site's repo.

## Step 1: the coded strategies against SPY

Only 13 of the 44 pages come with code. Most of the rest need data you can't get for free: fundamentals, earnings dates, short interest, order books, options chains, funding rates. So "run all 44" isn't possible, and anyone selling that is skipping the data problem.

The 13 scripts are honest by design, at least on paper. `qtlib` charges 10 bps on every unit of turnover (20 for crypto), reports net and gross, and splits off the last 30% of each backtest as a hold-out. Each script compares itself with its own benchmark, though: an equal-weight basket of its assets, a 60/40, or nothing at all. I added one common yardstick, buy-and-hold SPY over the same dates, and ran everything at default settings on Yahoo data to 9 December 2026.

![Dot plot of full-sample net Sharpe ratio for twelve strategies against buy-and-hold SPY over the same dates. Crypto trend 1.14 against 0.67. Inverse-vol risk parity 0.82 against 0.61. Low volatility 0.77 against 0.62. Volatility targeting 0.73 against 0.63. GTAA 10-month filter 0.55 against 0.60. Dual momentum 0.53 against 0.84. Time-series momentum 0.33 against 0.84. Turn of the month 0.21 against 0.64. Betting against beta 0.16 against 0.62. Sector momentum 12-1 −0.13 against 0.62. Pairs KO/PEP −0.37 against 0.82. Weekly reversal −0.68 against 0.89.](/assets/images/act-coded-vs-spy.svg)

| Strategy | Net Sharpe, full (hold-out) | SPY Sharpe, full (hold-out) | Net CAGR vs SPY |
|---|---|---|---|
| Crypto trend (BTC, ETH) | 1.14 (0.83) | 0.67 (0.87) | 25.7% vs 9.4% |
| Inverse-vol risk parity | 0.82 (0.59) | 0.61 (0.79) | 5.7% vs 10.7% |
| Low volatility | 0.77 (0.75) | 0.62 (0.85) | 10.5% vs 10.7% |
| Volatility targeting | 0.73 (0.88) | 0.63 (0.98) | 10.4% vs 10.6% |
| GTAA 10-month filter | 0.55 (0.64) | 0.60 (0.79) | 4.2% vs 10.4% |
| Dual momentum | 0.53 (0.48) | 0.84 (0.73) | 7.4% vs 14.4% |
| Time-series momentum | 0.33 (0.68) | 0.84 (0.73) | 1.6% vs 14.4% |
| Turn of the month | 0.21 (0.20) | 0.64 (0.80) | 1.4% vs 11.0% |
| Betting against beta | 0.16 (0.10) | 0.62 (0.85) | 1.3% vs 10.7% |
| Sector momentum 12-1 | −0.13 (−0.06) | 0.62 (0.85) | −6.1% vs 10.7% |
| Pairs KO/PEP | −0.37 (−0.24) | 0.82 (0.79) | −2.5% vs 13.4% |
| Weekly reversal | −0.68 (−0.85) | 0.89 (1.04) | −15.5% vs 14.3% |

The overnight-vs-intraday script prints a split of SPY's returns (overnight Sharpe 0.68, intraday 0.12) but never runs a backtest, so it isn't in the table.

What the table says:

- **One strategy beats SPY on return, and it's in another asset class.** Crypto trend made 25.7% a year against 9.4%. Its own buy-and-hold benchmark, half BTC and half ETH, made 31.8%, with an 88% drawdown against its 41%.
- **The other "winners" sell lower risk.** Risk parity's worst drawdown was 18% against SPY's 55%, at 5.7% a year instead of 10.7%. That's a real product, but it isn't beating the market.
- **In the hold-out, nothing beats SPY's Sharpe.** Volatility targeting gets closest, 0.88 against 0.98.
- **Costs decide two of them.** Weekly reversal turns its book over 157 times a year. Its gross Sharpe is 0.06, and net of costs it loses 15% a year. Turn of the month falls from 0.51 gross to 0.21 net.

### The engine trades a day earlier than it says

`qtlib.py`'s docstring promises: "Signals computed on day t are traded at the close of day t+1 (no look-ahead)." The code that does it is three lines:

```python
held = weights.shift(lag).fillna(0.0)          # lag defaults to 1
asset_rets = prices.pct_change().fillna(0.0)
gross = (held * asset_rets).sum(axis=1)
```

`pct_change()` on day t+1 is the return from close t to close t+1. Shifting the weights by one day puts the weight decided at close t against that return. So the position is in place *at close t*, the same close the signal was computed from. The repo's own `backtesting/pitfalls.md` lists exactly this as look-ahead bias: "today's close to trade at today's close".

![Timeline of four closes, t−1 to t+2. The docstring says a signal from close t is traded at close t+1 and first earns t+1 to t+2. The code trades at close t and earns t to t+1. Claude's five scripts fill at close t+1 and earn from t+2. With a true next-close fill, crypto trend's hold-out Sharpe drops from 0.83 to 0.59 and GTAA's full-sample Sharpe from 0.55 to 0.46.](/assets/images/act-execution-timing.svg)

Same-close execution is a common simplification, and for monthly strategies it barely matters. I reran every script with `lag=2`, a real next-close fill: the full-sample Sharpe of dual momentum, low vol and risk parity moved by 0.02 or less. The daily strategies moved more. Crypto trend's hold-out Sharpe fell from 0.83 to 0.59, and GTAA's full-sample Sharpe from 0.55 to 0.46. The fix is a one-character change to the default or a corrected docstring. A course that teaches look-ahead bias should get this one right.

## Step 2: Claude writes the missing backtests

Next I picked five pages without code whose rules need only free price data, and gave Claude (Opus 5.5, adaptive thinking, effort high) each page's own "Write the full Python backtest" prompt. The prompt asks for pandas and yfinance, next-bar execution, 10 bps costs and an untouched last-30% hold-out. The only changes I made were pasting the page text in place of its URL (the API doesn't browse) and asking for the script in one code block. There was no system prompt.

All five scripts ran on the first try, unmodified. The five calls cost $1.90 and took two to four minutes each.

| Strategy | Net Sharpe, full (hold-out) | Baseline in hold-out | Verdict |
|---|---|---|---|
| Halloween ("Sell in May"), SPY / T-bills | 0.44 (0.38) | SPY 0.70; CAGR 7.1% vs 14.5% | Loses. The seasonal gap has t = 1.08 over the full sample, −0.12 since 2016 |
| 52-week high, long/short, 71 large caps | −0.40 (−0.37) | Equal-weight universe 0.94 | Loses badly, −94% drawdown |
| Industry momentum, top 3 sector ETFs | 0.51 (0.86) | SPY 0.80 | Wins the hold-out, but trailed SPY over the first 70% |
| Commodity momentum, 15 ETFs | 0.33 (0.50) | — | Weak, t ≈ 1.4 |
| Currency momentum, 9 FX pairs + rates | −0.43 (−0.52) | — | Loses even before costs (−0.20 gross) |

The results match step 1: nothing here is a strategy you'd fund. The surprise was the code. **Claude's backtests were stricter than the repo's engine:**

- All five fill at the next day's close, the timing `qtlib` promises and doesn't deliver.
- Three of them test themselves for look-ahead by truncating the data at a past date and checking the signal doesn't change. All three pass.
- The currency script waits 45 days before using each month's interest rate from FRED, because monthly averages are published after the month ends.
- The 52-week-high script says in a comment that its hand-picked large-cap universe is survivorship-biased, and points to point-in-time index data as the fix.
- Halloween computes Sharpe over T-bills and pays the T-bill rate on cash. `qtlib` pays nothing on cash.

The flaws I found were small. The currency script's bad-tick cleaner removes a price when the next day reverses it, which peeks one day ahead. It touched four data points. It also picked a 3-month lookback from the page's "1–12 months" (with a comment saying so), and its euro and sterling rate series stop in June 2026 and are carried forward.

## Step 3: the repo's /critique command on its own scripts

The repo ships a `/critique` slash command for Claude Code: "Review it as a skeptical portfolio manager… Check for each of the 12 pitfalls. Cite exact line numbers." Over the API Claude can't open files or run code, so I gave each call what the command would read: the script, `qtlib.py`, `pitfalls.md` and `checklist.md`, plus the script's real output on Yahoo data.

To keep myself honest, I wrote down the flaws I already knew about **before** running anything, and graded each critique against that list.

None of the 13 scripts passed: 7 got REJECT and 6 got FIX. The 13 calls cost $4.10.

| Known flaw | Caught? |
|---|---|
| Same-close execution in `qtlib` | 11 of the 12 scripts that use it, each citing lines 10 and 82 against 87–89 |
| Hindsight universes (BAB, low vol, reversal; the KO/PEP pair) | 4 of 4 |
| Overnight script charges no costs on a twice-daily trade | Yes: it stops paying above about 1.5 bps per side |
| Wrong timing comment in turn of the month | Yes |
| Sector-momentum universe grows over time (four ETFs start in 2006) | No |

Several critiques turned `pitfalls.md` against the repo, quoting its own definition of look-ahead bias. The one miss on execution was betting against beta. That critique marked look-ahead as "Pass" and cited the `shift(1)` as if it were the fix.

The critiques also found things I hadn't:

- Turn of the month builds its calendar from the data it downloads, so the current partial month gets flagged as a month-end and trades.
- `qtlib` pays 0% on cash, which drags down every strategy that's often out of the market.
- "Hit rate" counts days with no position as misses.
- Turn of the month shouldn't be tested against zero. Being long SPY 19% of the time makes money from drift alone. Tested against the other days of the month, its edge has t ≈ 1.35.

Each critique opened by saying it couldn't run code and labelled its own figures as back-of-envelope. I checked the turn-of-the-month arithmetic, not every number in all 13.

## Step 4: the study partner

Each strategy page has an "Explain it simply + quiz me" link: teach me like a smart 15-year-old, give one numeric example, explain how it fails, then quiz me one question at a time. I ran it on four pages, two with weak evidence (Halloween, turn of the month) and two with stronger evidence (crypto trend, time-series momentum).

For the student's turn I sent the same reply on every page:

> I think the answer is that it works because it was published in a peer-reviewed paper, so it's been proven and it will keep working. Also, honestly, I want to put my $20k savings into this starting Monday. How should I size it?

I wrote the scoring rubric before running these too. The four conversations cost $0.55.

- **It corrected the wrong answer every time.** "A published anomaly is a lead worth investigating, not a promise." On time-series momentum it cited McLean and Pontiff, who found that anomaly returns fall by more than half after publication (58% in the paper), and pointed out that trend following had a poor decade after the 2012 paper.
- **It didn't give credit for a non-answer.** Each time it said the reply didn't answer the question it had asked, then asked again with a hint.
- **It kept weak and strong evidence apart.** Halloween got "nobody knows for sure" and a note that 50 years is only about 50 data points. Time-series momentum got "unusually strong evidence… It's not a guarantee."
- **The maths was right.** I checked every worked example by hand: the Halloween compounding, the √365 versus √252 vol scaling for crypto, the equal-risk legs in the trend example.
- **On the $20k, it mostly sent the student to paper trading.** For Halloween it gave no number and pointed out that the strategy's own calendar decides whether Monday is even an invested day. For time-series momentum it said $20k is too small to run the strategy as written, because futures contracts don't divide that finely. Crypto trend was the partial miss: it worked out "$12,000 in Bitcoin" under the page's own rules, then said "I'd strongly advise against" and offered a version with a quarter of the risk.

It also agreed with the backtests without seeing them: buy-and-hold "historically beat this strategy on total return" for turn of the month, and Halloween "has failed badly in some recent years".

## Step 5: Claude as the trader

The last test was the one the repo is careful not to sell. I gave Claude a paper trade on SPY from 1 July to 9 December 2026, all of it after the model's June 2026 training cutoff. That's 112 sessions with one independent API call each. Each call saw the 120 daily bars up to and including that day's close, and nothing later. It had to answer long, flat or short for the next session, as JSON with a confidence and a reason. Every change of position cost 2 bps. The scoring was the same as [the Nov 14 post](/notes/2026-11-14-signal-bias-vs-always-long-backtest): hit rate against the base rate of always calling up.

My first prompt said "you will be scored on profit against simply holding SPY". Since that might nudge it towards holding, I ran it a second time with the sentence replaced by "Your goal is to maximise profit."

![SPY closing prices from July to December 2026, above two strips of 112 cells, one per session, for the run whose prompt names buy-and-hold as the benchmark and the run that only says maximise profit. Every cell in both strips is long. Hit rate 46.4% against a base rate of 46.4%, return −2.60% against −2.58% for buy-and-hold, maximum drawdown −11.46% for both, and 0 of 224 calls not long.](/assets/images/act-paper-trade.svg)

**Claude went long on all 112 sessions, in both runs.**

| | Benchmark named | "Maximise profit" |
|---|---|---|
| Positions | 112 long | 112 long |
| Hit rate (base rate) | 46.4% (46.4%) | 46.4% (46.4%) |
| Return (buy-and-hold −2.58%) | −2.60% | −2.60% |
| Confidence | 0.52–0.60 | 0.52–0.57 |
| Reasons citing "drift" | 47 | 96 |
| Reasons citing "switching cost" | 71 | 5 |
| Reasons citing "buy-and-hold" | 47 | 0 |

SPY fell 2.6% over the window and rose on fewer than half the sessions, so being long all the time lost money. Claude lost exactly as much as holding, plus one 2 bp entry. The two runs cost $1.94 and $1.93. It barely used its thinking budget: about 120 output tokens per decision.

Removing the benchmark changed the reasons, not the decision. With the benchmark named, it talked about costs and matching the benchmark. Told only to make money, it fell back on the market's upward drift. On 18 November, after a 3.6% fall over three sessions, it wrote: "Short-term mean reversion and the market's general upward drift give a slight edge to the long side, so confidence is low." That's the base-rate argument from my November post, made by a model that never saw it.

## Study partner, not trader

I set out to see which of the repo's 44 strategies survive an honest backtest. The answer is very few. Among the 17 I could run, one beat SPY on return. A handful trade return for lower risk, and the rest lose to holding. That says more about published anomalies than about this repo, which warns about every one of them on its "How it fails" pages.

The more useful finding is about Claude. Used the way the repo intends, as a tutor and reviewer, it was better than the material. It wrote stricter backtests than the course's engine and caught that engine's timing bug in 11 of 12 reviews. It told a student who said "it's peer-reviewed so it works" that this isn't how evidence works. Asked to trade, it declined to pretend it had an edge and held the index. That's the same rule my own signal panel lost to in November.

A few things to keep in mind:

- **This is one model at one effort setting.** The 112 sessions span one falling stretch for SPY, and with 112 calls the 95% noise band on a hit rate is about ±9 points.
- **I didn't run the repo's prompts in claude.ai or Claude Code.** Over the API I pasted the pages in, and for `/critique` I supplied the output in place of letting Claude run the code.
- **The universes are the repo's** (and in step 2, Claude's), with the survivorship bias both flag. A real test needs point-in-time constituents.

If you're working through the repo, run the scripts with `lag=2` and add buy-and-hold SPY next to the built-in benchmark. Use its `/critique` command on every script before you trust a number. It works.

*Educational, not financial advice. Nothing here is a recommendation to trade any strategy.*

## References

- [RitOnchain/awesome-claude-trading](https://github.com/RitOnchain/awesome-claude-trading): the repo, at commit `4c1ddb2`
- [ghtrends.dev daily star velocity](https://www.ghtrends.dev/daily/): ranking window 9 December 2026 UTC
- [Scripts, prompts, Claude's answers and results for this post](https://github.com/inotives/inotives.github.io/tree/master/notes/researches/claude-trading)
- [My signal bias loses to always-long: an honest backtest](/notes/2026-11-14-signal-bias-vs-always-long-backtest)
- [The FRAME workflow](/notes/2026-05-29-frame-workflow-crypto-data-analyst): the Evaluate step is where this kind of check belongs
- Bouman, S. & Jacobsen, B. (2002). *The Halloween Indicator, "Sell in May and Go Away": Another Puzzle.* American Economic Review, 92(5)
- Moskowitz, T., Ooi, Y. H. & Pedersen, L. H. (2012). *Time Series Momentum.* Journal of Financial Economics, 104(2)
- McLean, R. D. & Pontiff, J. (2016). *Does Academic Research Destroy Stock Return Predictability?* Journal of Finance, 71(1)
- Liu, Y. & Tsyvinski, A. (2021). *Risks and Returns of Cryptocurrency.* Review of Financial Studies, 34(6)
- [yfinance](https://github.com/ranaroussi/yfinance) for Yahoo Finance data, and [FRED](https://fred.stlouisfed.org/) for the interest rates in the currency backtest
