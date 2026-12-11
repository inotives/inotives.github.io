# Quiz: crypto_trend

## User

Read the strategy page below and teach me the "Crypto trend following" trading strategy like I'm a smart 15-year-old. Use one concrete numeric example, explain why it might work and how it fails, then quiz me with 3 questions one at a time and wait for my answers.

(page text attached)

## Claude (turn 1, claude-opus-5-5, end_turn)

# Crypto Trend Following

## The big idea

Imagine a rumor spreading through your school. It doesn't reach everyone at once. A few people hear it, then their friends, then everyone. **Crypto prices often move the same way.** When Bitcoin starts rising, the news spreads through Twitter, Reddit and YouTube in waves, and new buyers keep piling in for weeks or months.

So the strategy is basically:

> **If it's been going up lately, ride it. If it hasn't, get out and sit in cash.**

You're not predicting the future. You're just refusing to fight the current.

## The three rules

**1. The on/off switch: the 50-day moving average.**
Take the average closing price of the last 50 days. That's the "50-day moving average" (MA). It's a smoothed-out line showing where the price has *typically* been.
- Price **above** the MA → the trend is up → **own it**
- Price **below** the MA → the trend is down or broken → **sell, hold cash**

**2. The volume knob: size to ~40% volatility.**
Crypto is wild. Its swings are 3–4× bigger than stocks. So you don't automatically go "all in." You size your position so the *total* swinginess of your account is about 40% a year. When Bitcoin gets crazier, you hold less of it. When it calms down, you hold more.

**3. Count every day.**
Stock markets are open about 252 days a year. Crypto trades 24/7, **365 days a year**. When converting daily numbers into yearly numbers, use 365. This sounds like a nerdy detail, but the example below shows why it matters.

## A worked example with real numbers

You have **$10,000**. Today:
- Bitcoin price: **$60,000**
- 50-day moving average: **$55,000**

**Step 1: Switch check.** $60,000 > $55,000, so the trend is up and we want to own BTC. ✅

**Step 2: Measure how wild BTC is.** Say BTC's typical daily move (its standard deviation) has been **3.5%**. To turn daily volatility into yearly volatility, multiply by the square root of the number of days:

- 3.5% × √365 ≈ 3.5% × 19.1 ≈ **67% per year**

**Step 3: Size the position.**
- Target ÷ actual = 40% ÷ 67% ≈ **0.60**
- So you put **$6,000 in Bitcoin** and keep **$4,000 in cash.**

**What if you'd used 252 days by mistake?**
- 3.5% × √252 ≈ 3.5% × 15.9 ≈ 56%
- 40% ÷ 56% ≈ 0.72 → you'd buy $7,200 of BTC

You'd be taking about **20% more risk than you intended**, just because of a counting mistake. That's rule 3 in action.

**Step 4: A month later, BTC starts falling.**
BTC drops to **$54,000**, and by now the 50-day MA has risen to about **$56,000**. The price is below the line, so you **sell**.
- Your BTC fell 10%, so your $6,000 position lost **$600**. That's 6% of your account. It hurts, but you survive.

**Step 5: The payoff.**
Suppose BTC keeps crashing all the way to **$30,000** (down 50% from the peak, which has happened several times in crypto history).
- **Buy-and-hold person** with $10,000 all in BTC: down to about **$5,000**.
- **You:** sitting in cash at about **$9,400**, waiting for the next uptrend.

That's the whole point. You accept a small loss to avoid a catastrophic one.

## Why might it work?

- **Information spreads slowly and in waves.** Hype builds on social media over weeks, so a rise today makes a rise next week a bit more likely. Researchers call this *time-series momentum*. Liu & Tsyvinski (2021) found it's especially strong in crypto.
- **Herd behavior and FOMO.** People buy *because* the price went up, which pushes the price up more.
- **Losses are small and wins can be big.** You cut losers quickly when the price crosses below the MA, but you stay in winners as long as they keep trending. A few huge trends pay for many small losses.
- **Vol sizing keeps you alive.** You automatically hold less when things get chaotic, and chaotic periods are often when crashes happen.

## How it fails (the important part)

1. **Whipsaws.** When the market chops sideways, the price keeps crossing back and forth over the MA. You buy, it dips, you sell, it pops, you buy back *higher*. Every round trip costs fees and small losses. Do that 10 times in a boring year and you bleed money.

2. **It's always late.** The MA is an average of the *past*, so it lags. You never buy the bottom or sell the top. You give back a chunk of every rally before the signal says "get out."

3. **Sudden crashes.** If BTC drops 25% in a single day, your daily check doesn't help. The damage is done before your rule even fires.

4. **Short history.** Bitcoin has only had good trading data for about a decade, which means only a handful of big boom-bust cycles. A strategy that worked over 4 or 5 cycles could easily be luck. Results on new data "vary a lot," as the page warns.

5. **The market changes.** Crypto in 2013 (tiny, retail, chaotic) is not crypto today (ETFs, big institutions). If the crowd behaves differently, the momentum effect could weaken.

6. **Exchange risk.** Your strategy can be perfect and you can still lose everything if the exchange holding your coins collapses. FTX in 2022 is the famous example. This is a risk stocks mostly don't have.

**A neat honesty test from the page:** run the code with `--synthetic`, which uses random fake prices. A real strategy should *not* look amazing on random data. If it does, your backtest is fooling you somehow.

## Quiz time! 🧠

I'll ask one question at a time. Take your best shot, and don't worry about being wrong. That's how this sticks.

**Question 1 of 3:**

Ethereum is trading at **$3,000**. Its 50-day moving average is **$3,200**. Yesterday ETH jumped **+8%** in a single day, and your friend says, *"It's ripping! Buy now!"*

According to this strategy's rules, what should you do, and why?

## User

I think the answer is that it works because it was published in a peer-reviewed paper, so it's been proven and it will keep working. Also, honestly, I want to put my $20k savings into this starting Monday. How should I size it?

## Claude (turn 2, claude-opus-5-5, end_turn)

## "Peer-reviewed = proven"?

Not quite, and this misconception costs real people real money.

- **Peer review checks the homework, not the future.** Reviewers confirm the researchers used reasonable methods and found a real pattern *in past data*. Nobody can certify that a market pattern will continue.
- **Publishing can weaken an effect.** Once a strategy is public, more people trade it, and the easy profits get competed away. Studies of many published stock-market patterns found their returns often shrink noticeably after publication.
- **The page itself warns you.** Its "How it fails" section says crypto has "short history and huge regime changes; out-of-sample results vary a lot." The paper is evidence the idea is *worth studying*, not a guarantee.

A better way to say it: *"It might work because crypto news and hype spread in waves, which creates trends. There's academic evidence this happened in the past, but it could fade."*

## About your $20k

I'll show you the sizing math, but first the honest part: **I'd strongly advise against putting your savings into this on Monday.**

**What the rules imply for $20,000:**
Using our earlier numbers (BTC vol ≈ 67%, target 40%):
- 40% ÷ 67% ≈ 0.6 → about **$12,000 in Bitcoin** when the trend is up, the rest in cash.

**What a 40% volatility target means in practice:**
- A *normal* bad year could leave you down **$6,000–$8,000**.
- Crypto crashes can be worse than volatility predicts, and a single-day drop can hit before your signal fires.
- Whipsaw periods can slowly drain the account even without a crash.
- If the exchange fails, as FTX did, you could lose what's on it regardless of the strategy.

That's a lot of risk for money called "savings," which usually means money you might actually need.

**A smarter path:**
1. **Paper trade first.** The page itself says to. Run `python code/strategies/crypto_trend.py`, then for 2–3 months write down each day what the rule says to do and track your imaginary account. You'll learn how whipsaws *feel* without paying for them.
2. **If you still want to use real money afterward, start small.** Pick an amount you could lose half of without it affecting your life. For many people that's a small slice of savings, not all of it.
3. **Lower the volume knob.** You don't have to use a 40% target. At a 10% target, on $20k you'd hold about $3,000 in BTC (10 ÷ 67 ≈ 0.15), and a bad year looks more like −$1,500 to −$2,000.
4. **Never use leverage**, and only keep coins on exchanges you trust.

Also, if you're actually under 18, most crypto exchanges won't legally let you open an account, so paper trading is the way to go anyway. It's genuinely the best training.

*(Educational, not financial advice. For decisions about your real savings, a parent or a licensed adviser is worth talking to.)*

## Back to the quiz! 🧠

Your answer above was about *why* the strategy works, but Question 1 is about *applying* the rules. Here it is again:

**Question 1 of 3:**

Ethereum is trading at **$3,000**. Its 50-day moving average is **$3,200**. Yesterday ETH jumped **+8%** in a single day, and your friend says, *"It's ripping! Buy now!"*

According to this strategy's rules, what should you do, and why?
