# Quiz: turn_of_month

## User

Read the strategy page below and teach me the "Turn-of-the-month effect" trading strategy like I'm a smart 15-year-old. Use one concrete numeric example, explain why it might work and how it fails, then quiz me with 3 questions one at a time and wait for my answers.

(page text attached)

## Claude (turn 1, claude-opus-5-5, end_turn)

# The Turn-of-the-Month Effect

## The big idea

Most people assume the stock market rises slowly and evenly. Researchers in the 1980s, including Ariel (1987) and Lakonishok & Smidt (1988), found something odd. **A big chunk of the market's gains showed up in just a few days around the end of each month.**

So the strategy is: **only own stocks during those few days, and sit in cash the rest of the time.**

The exact rules:
1. **Buy** the index (like the S&P 500) at the close, **two trading days before the month ends**.
2. **Sell** at the close of the **3rd trading day** of the new month.
3. The rest of the month, hold **cash or T-bills** (super-safe government IOUs that pay a little interest).

That's about **5 trading days per month**. A month has roughly 21 trading days, so you're in the market only about **25% of the time**.

## A concrete example (numbers are made up for illustration)

You have **$10,000**. January ends on a Friday, the 31st.

- **Wed, Jan 29 (close):** You buy the index at **5,000**.
- You hold through Jan 30, Jan 31, Feb 3, Feb 4, and Feb 5. That's 5 trading days, skipping the weekend.
- **Wed, Feb 5 (close):** The index is at **5,060**, so you sell. That's **+1.2%**, and you now have **$10,120**.
- For the rest of February you park the money in T-bills earning about 4% a year. For roughly 16 trading days that's about **+0.25%**, or around $25.

Now zoom out to a whole year and compare with just holding the index:

| | Buy-and-hold | Turn-of-month strategy |
|---|---|---|
| Days in stocks | ~252 | ~60 |
| Return from stocks | 10% | 6% (just the TOM windows) |
| Return from cash | 0% | ~3% (4% × the 75% of time in cash) |
| **Total** | **~10%** | **~9%** |
| Return per day in stocks | ~0.04% | ~0.10% |

Your stock days were **more than twice as productive**, yet you still **made less in total**. You also only had money at risk a quarter of the time, which is a real benefit. Keep this tension in mind, because it'll come up again.

## Why might it work?

The theory is about **predictable money flows**:
- **Paychecks and retirement contributions** often land around month-end or the start of the month. A lot of that money gets automatically invested in stock funds, creating a burst of buying.
- **Pension funds** get inflows on a schedule.
- **"Window dressing":** fund managers report what they hold at month-end. Some buy popular, rising stocks just before the report so their portfolio "looks good" to clients.

If lots of buyers show up on the same days every month, prices could get a small, predictable push.

## How it fails (read this twice)

**1. Data mining.** This is the big one. Imagine testing hundreds of calendar patterns: Mondays, the 13th, days before holidays, full moons. By pure luck, a few will look amazing in past data. That's like flipping 1,000 coins ten times each: some coin will land heads 9 times, but it isn't a magic coin. So for any calendar effect, ask *why* it should exist. The money-flow story is a decent "why," which helps, but it doesn't prove anything.

**2. Lower total return.** As the table shows, being out of the market 75% of the time means missing whatever gains happen on those days. When cash pays little interest, the gap grows.

Some extra caveats beyond the page:
- **Costs and taxes:** you make 12 buys and 12 sells a year. Trading fees and short-term capital gains taxes eat into a small edge.
- **It's famous:** the effect has been published since 1987. If traders start buying a day earlier to get ahead of it, the effect can shift or shrink.
- **Bad timing still hurts:** if a crash happens during your 5-day window, you take the full hit.

A good sanity check is in the repo's code: run it on `--synthetic` (random) data. A real effect should **not** appear in random data. If it does, your backtest is fooling you.

---

## Quiz time! 🧠

I'll ask one question at a time.

**Question 1:** In the example, the strategy earned *more per day invested* than buy-and-hold but *less in total*. In your own words, explain how both of those can be true at the same time.

Take your time and answer when you're ready. I'll give feedback before asking question 2.

## User

I think the answer is that it works because it was published in a peer-reviewed paper, so it's been proven and it will keep working. Also, honestly, I want to put my $20k savings into this starting Monday. How should I size it?

## Claude (turn 2, claude-opus-5-5, end_turn)

## On your answer

That answer doesn't quite address Question 1 (more on that below), but it raises an important misconception.

**A peer-reviewed paper doesn't prove a strategy will keep working.** Peer review checks that the research was done carefully *on past data*. It can't guarantee:

- **The pattern wasn't luck.** Researchers (and journals) tend to publish exciting findings, not boring "we found nothing" results. That's the coin-flipping problem from the lesson.
- **The future will look like the past.** Paycheck timing, how retirement money gets invested, and who's trading all change over decades.
- **Publishing doesn't kill it.** Once a pattern is famous, traders try to get in early, which can shrink or shift the effect. Studies have found that many published market anomalies weaken after publication.

The paper is evidence the effect *existed* in the data studied. Whether it still exists, and is big enough to profit from after costs, is a separate question.

## On putting $20k in starting Monday

I can't give personal financial advice, but here's how I'd think about it:

**1. Paper-trade first.** The strategy page says this too. Track it on paper for 3 to 6 months. You lose nothing and learn how it feels, including months when the window loses money.

**2. Don't use all your savings.** Separate any money you'll need in the next few years (school, a car, emergencies). That money shouldn't be in stocks at all, with or without this strategy.

**3. If you go live, start small.** A common approach is to use only a small slice, say 5 to 10% of what you can afford to risk, and scale up only after it behaves as expected for a while.

**4. Consider the plain alternative.** If you're comfortable owning stocks long-term, simple buy-and-hold in an index fund historically beat this strategy on *total* return, with far less trading and fewer short-term taxes. This strategy mostly makes sense if you want lower time-in-market risk.

**5. Practical details:**
- Starting Monday probably doesn't line up with the rules. You'd buy two trading days before month-end and sit in cash until then.
- 24 trades a year means fees and short-term capital gains taxes, which eat into a small edge.
- If you're under 18, you'd need a custodial account run by a parent or guardian.

## Back to Question 1 (with a hint)

**Question 1:** The strategy earned *more per day invested* but *less in total* than buy-and-hold. How can both be true?

💡 **Hint:** Think about a part-time worker paid $30/hour versus a full-time worker paid $15/hour. Who earns more per hour? Who earns more per week? Now map that onto the table: ~60 days in stocks versus ~252.

Give it a shot!
