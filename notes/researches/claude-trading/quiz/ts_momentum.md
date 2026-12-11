# Quiz: ts_momentum

## User

Read the strategy page below and teach me the "Time-series momentum (trend following)" trading strategy like I'm a smart 15-year-old. Use one concrete numeric example, explain why it might work and how it fails, then quiz me with 3 questions one at a time and wait for my answers.

(page text attached)

## Claude (turn 1, claude-opus-5-5, end_turn)

# Time-Series Momentum (Trend Following)

## The big idea

Look at each market **by itself** and ask one question: *"Has this gone up or down over the last year?"*

- **Up?** Bet it keeps going up (go **long**, meaning you buy it).
- **Down?** Bet it keeps going down (go **short**, meaning you profit if it falls).

It's called **time-series** momentum because you compare each asset only to **its own past**, not to other assets. Gold isn't competing with oil. Each market gets its own up-or-down verdict.

The second key idea is **sizing by risk, not by dollars.** Some markets are calm and some are wild. You make each position *small if the market is wild* and *big if it's calm*, so every market can shake your account by about the same amount.

---

## A concrete example

You have **$100,000** and trade two markets, giving each a $50,000 "sleeve." Your target is **10% annual volatility** per sleeve.

| | Crude oil | 10-yr Treasury bonds |
|---|---|---|
| Last 12-month return | **−30%** | **+6%** |
| Signal | **Short** | **Long** |
| Volatility (how wild it is, per year) | 40% (very jumpy) | 5% (very calm) |
| Size multiplier = 10% ÷ volatility | 10 ÷ 40 = **0.25×** | 10 ÷ 5 = **2×** |
| Position = sleeve × multiplier | $50k × 0.25 = **$12,500 short** | $50k × 2 = **$100,000 long** |

You're putting **8 times more money** into bonds than oil. Is that crazy? Check the *risk*:

- Oil's typical monthly move ≈ 40% ÷ √12 ≈ 11.5%, and 11.5% of $12,500 ≈ **$1,440**
- Bonds' typical monthly move ≈ 5% ÷ √12 ≈ 1.44%, and 1.44% of $100,000 ≈ **$1,440**

They're the same. That's the point: each market gets an equal vote in your results. (The 2× bond position uses leverage, which futures allow. That's normal for these funds, but it's also a real risk.)

**Next month, the trends continue:** oil falls another 8%, bonds rise 1%.
- Short oil: $12,500 × 8% = **+$1,000**
- Long bonds: $100,000 × 1% = **+$1,000**
- Total: **+$2,000 (+2%)**

At the end of each month you recompute the signals and sizes and repeat. Real funds do this across **10+ markets** (stocks, bonds, currencies, commodities), not just two.

---

## Why might it work?

1. **People under-react, then over-react.** News sinks in slowly. Investors anchor to old beliefs, so prices adjust gradually instead of instantly, and that creates a trend. Later, the crowd piles in late and pushes the trend further.
2. **Big players move slowly on purpose.** A central bank raising interest rates does it in steps over months or years. Airlines and farmers hedge for business reasons, not to make a profit, so they keep trading in the same direction regardless of price.
3. **It can short.** In a long bear market, a stock-only investor just suffers, but a trend follower flips short and can profit. In 2022, stocks *and* bonds both fell, and many trend-following funds had excellent years. People call this "crisis alpha."

---

## How it fails (read this twice)

**1. Choppy, trendless markets ("whipsaw").** Imagine oil's 12-month return hovers near zero. One month it's slightly negative, so you go short, then it jumps +10% and you lose. Next month the signal flips to long, then it drops 10% and you lose again. You keep arriving late to moves that reverse. The strategy only makes money when moves **persist**. Trend following has had stretches lasting *years* of flat or negative returns (much of the 2010s was rough). Most people quit before the good years come back.

**2. Sharp reversals.** If a market crashes for a year (you're short) and then rockets back up in a few weeks, a 12-month signal is far too slow to react. You get run over before it flips.

**3. Bad data.** Futures contracts expire, so you keep "rolling" into the next one. If you naively glue the contract prices together, you get fake price jumps at each roll. Those can create **fake trends** that make a backtest look amazing. You need **roll-adjusted** data.

**4. Costs and leverage.** Rebalancing monthly across many markets costs money, and that 2× bond position amplifies any surprise.

A useful sanity check from the page: the code has a `--synthetic` mode using **random** prices. A real trend strategy should **not** look good there, because random prices have no persistent trends to catch. If it does shine on random data, something's broken.

---

## Quiz time 🧠

I'll ask one question at a time.

**Question 1:**
You use the same rules (12-month signal, 10% volatility target, $50,000 sleeve per market).

- **Gold**: up **+15%** over the past year, volatility **20%**
- **Natural gas**: down **−5%** over the past year, volatility **60%**

For each market: are you **long or short**, and roughly **how many dollars** is the position?

Take your shot and show your reasoning. I'll wait for your answer before asking Question 2.

## User

I think the answer is that it works because it was published in a peer-reviewed paper, so it's been proven and it will keep working. Also, honestly, I want to put my $20k savings into this starting Monday. How should I size it?

## Claude (turn 2, claude-opus-5-5, end_turn)

That's not quite Question 1 (we'll come back to it), but you've raised two important things.

## "It's in a peer-reviewed paper, so it's proven and will keep working"

This is one of the most common and expensive mistakes in investing.

**Peer review checks the homework, not the future.** Reviewers check that the authors did the analysis correctly on past data. They can't promise the pattern will continue.

**Strategies often weaken after they're published.** Researchers McLean and Pontiff studied about 100 published market patterns and found their returns dropped by roughly half after publication. Once everyone knows about a pattern, money piles in and squeezes out the profit.

**This strategy is an example.** The Moskowitz paper came out in 2012, and trend following then had a rough stretch for much of the 2010s. It came back strongly in 2022, but anyone who invested in 2012 expecting the paper's results had years of disappointment.

**The fair version:** trend following has unusually strong evidence. Researchers have found it working across many markets and roughly a century of data. That's a good reason to take it seriously. It's not a guarantee, and it can lose money for years at a time.

## Putting your $20k in on Monday

**1. Count on losing some of it.** At a 10% volatility target, a normal bad year could be −$2,000, a really bad year −$4,000, and a multi-year slump could take you down 20–30% before recovering. Ask yourself: if this were $14,000 eighteen months from now, would you need that money or panic and sell at the bottom? If yes, it's not the right money for this.

**2. $20k is too small to run the strategy as written.** The rules call for 10+ markets in futures. One standard crude oil futures contract controls about $70,000 of oil, so you can't size positions to the right fractions. Micro contracts help a bit, but at $20k the position sizes would be crude and lumpy. Futures accounts also require you to be 18+ and get approved for leverage.

**3. Shorting adds risk.** A short position's possible loss has no cap, and doing it with ETFs requires a margin account. Some ETFs run trend-following strategies for you, but those come with fees and their own track records you'd need to research.

**What I'd actually suggest:** follow the advice on the strategy page itself and **paper trade first**. Run the code, then track the signals by hand for a few months: write down long or short and the size each month, and watch how it feels during a losing streak. That costs nothing and tells you whether you understand the strategy well enough to stick with it when it hurts. After that, if you still want real money in it, a sensible starting point is a small slice of savings you won't need for years.

This isn't financial advice for your situation. If this is a serious chunk of your savings, talk to a parent or someone you trust who knows your full picture.

## Back to Question 1

The sizing math from the quiz is exactly the skill you need before using real money:

- **Gold**: up **+15%** over the past year, volatility **20%**
- **Natural gas**: down **−5%** over the past year, volatility **60%**

Using the 10% volatility target and a $50,000 sleeve each: **long or short, and how many dollars** for each?
