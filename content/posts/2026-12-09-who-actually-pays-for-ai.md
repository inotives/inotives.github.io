---
title: "2.9% or 55%? How many people actually pay for AI, and why most of them leave within a year"
date: 2026-12-09
tags: [ai-economics, consumer-ai, subscriptions, retention, pricing, chatgpt, claude, gemini, data-literacy]
series: building-ai-systems
summary: "A Harvard paper built on 114 billion card transactions finds just 2.9% of US consumers pay OpenAI, Anthropic, Google or xAI, and only 20% to 45% are still paying a year later. A Menlo Ventures survey says 55% of AI users pay for something. Both can be true. I line up five 2026 estimates of who pays, explain why they differ by a factor of almost twenty, and set the Harvard retention and price numbers next to RevenueCat's app data, StatCounter's referral shares and the spending split. Consumer AI looks less like business software and more like a streaming service: people try it, rotate, and won't take a price rise."
---

Fortune ran a piece this week, syndicated on [Yahoo Finance](https://sg.finance.yahoo.com/news/harvard-finds-just-2-9-161227420.html), with a headline that stops you: **just 2.9% of Americans pay for AI, and the biggest providers keep fewer than half their subscribers for a year.**

That's an odd claim to read in December 2026. ChatGPT is close to a billion weekly users. Menlo Ventures said in September that **55%** of AI users now pay for at least one AI product. Both of those are true, and so is 2.9%. They measure different things, and the gap between them is the most useful part of the story.

The study behind the headline is a Harvard Business School working paper, [*Competition in Generative AI: Evidence from Consumer Demand*](https://www.nber.org/papers/w35953), by Mark Egan, Dominic Russel, Claire Shi and Vincent Yao. It hasn't been peer-reviewed yet. It is built on card data from Fiserv: **114 billion transactions** from early 2021 to April 2026, covering **174 million consumers**. The authors looked at four providers, OpenAI, Anthropic, Google and xAI, and only at people paying them directly. Business and enterprise contracts are left out.

I went looking for other data on the same question. This post lines it all up.

Short version:

1. **Who pays depends on who counts.** Card data says 2.9% to 4.5% of US consumers pay one of the big labs directly. A survey of AI users says 55% pay for *some* AI product. The gap comes from the denominator, the definition of "paying", and whether anyone checked the card statement.
2. **Most payers don't stay.** One year after signing up, only **20% to 45%** are still paying the big four labs. RevenueCat's data on 3,519 AI apps finds **21.1%** annual retention, below non-AI apps.
3. **Payers flinch at price.** The Harvard team estimates a **10% price rise cuts demand by 46%**. At that rate, raising the price loses money.
4. **Loyalty goes to AI, not to a brand.** People treat ChatGPT, Claude and Gemini as close substitutes, use about three assistants each, and switch around model releases. ChatGPT's share of chatbot referrals fell from **84%** to **77%** in a year.
5. **A few heavy payers carry everything.** The **14%** of payers spending $100 or more a month make up **60%** of consumer AI spending.

Put together, consumer AI subscriptions behave like streaming, not like business software. That matters for what the labs do next, and for what you should pay for.

## Same question, five answers

![Horizontal bar chart of five 2026 estimates of how many people pay for AI. Harvard and NBER, Fiserv card data: 2.9% of US consumers paid OpenAI, Anthropic, Google or xAI directly in April 2026. a16z, YipitData card panel: 4.5% had a paid personal ChatGPT, Gemini or Claude subscription in August 2026. OpenAI's own numbers: 50 million paying subscribers over 900 million weekly users, about 5.6%, February 2026, global. Menlo Ventures survey, my arithmetic: roughly 35% of US adults say they pay for any AI product. Menlo Ventures survey: 55% of US AI users say they pay for any AI product, July 2026. The first three are measured from card data or company counts; the last two are self-reported.](/assets/images/wp-four-answers.svg)

Here are the five, with what each actually counts:

| Figure | Source | Who's in the denominator | What counts as paying | How it was measured |
|---|---|---|---|---|
| **2.9%** | Harvard / NBER, Apr 2026 | All US consumers in Fiserv's card data | A direct charge from OpenAI, Anthropic, Google or xAI | Card transactions |
| **4.5%** | a16z, Aug 2026 | US consumers in YipitData's card panel | An active paid *personal* ChatGPT, Gemini or Claude plan | Card transactions |
| **5.6%** | OpenAI, Feb 2026 | ChatGPT weekly users, worldwide | Any paid ChatGPT plan | Company count: 50M ÷ 900M |
| **~35%** | Menlo Ventures, Jul 2026 (my arithmetic) | All US adults | Any AI product, paid by anyone | Survey: 55% × about 64% who use AI |
| **55%** | Menlo Ventures, Jul 2026 | US adults who already use AI | "At least one AI product" | Survey of 5,067 adults |

The figures fall into two groups, and five differences separate them.

**The denominator.** 2.9% is a share of *everyone*. 55% is a share of *people who already use AI*. Pew found [49% of US adults use chatbots](https://www.pewresearch.org/internet/2026/06/17/americans-and-ai-2026-chatbots-smart-devices-and-views-on-impact/) as of February 2026, and Menlo puts AI use at about 64%. Change the denominator from all adults to users and every number roughly doubles before anything else changes.

**What counts as AI.** Harvard counts four labs. a16z counts three chatbots. Menlo counts "at least one AI product", which includes an AI add-on in a photo editor, a writing tool, a coding assistant or a companion app. Most consumer AI money doesn't go to the big labs directly.

**Who pays the bill.** Card data sees *your* card. Menlo found only [48% of payers cover their AI costs entirely themselves](https://menlovc.com/perspective/2026-the-state-of-consumer-ai/); the rest are partly or fully paid for by an employer or school. A work-paid ChatGPT seat shows up in the survey and not in Fiserv's data.

**How the money moves.** This one is my inference, not something either source states: a subscription bought inside an iPhone app is billed by Apple, so a card statement shows "Apple", not "OpenAI". Unless the researchers mapped app-store charges back to the AI provider, card data will undercount mobile signups. The HBS summary doesn't say how this was handled. Check the paper before leaning on the exact 2.9%.

**Saying versus paying.** A survey records what people say they pay for. A card ledger records what they were charged that month. People who signed up once, or who share a family plan, tend to say yes.

None of this makes 2.9% wrong. It makes it a narrow figure: the share of all American consumers who personally pay one of the four big labs. On that definition, roughly **6 million people** paid as of April, which the HBS write-up notes is [about two-thirds the number of YouTube TV customers](https://library.hbs.edu/working-knowledge/gen-ai-has-many-fans-but-few-consumers-pay-for-it). a16z's 4.5% in August, on a similar card-panel method, is roughly double its own figure a year earlier. So the narrow number is small but growing fast.

## Most payers are gone within a year

![Horizontal bar chart of one-year retention. OpenAI, Anthropic, Google and xAI, per the Harvard card data: 20% to 45%. AI apps on annual plans, RevenueCat median: 21.1%. Best third of AI apps, matching non-AI apps: 30.7%. AI apps on monthly plans: 6.1%, against 9.5% for non-AI apps. For scale only, B2B SaaS median gross revenue retention: 91%, a different metric.](/assets/images/wp-retention.svg)

The headline number in the paper isn't 2.9%. It's retention. One year after someone first signs up, between **20% and 45%** are still paying, depending on the lab. The HBS write-up calls that lower than popular subscription services.

RevenueCat's [study of 3,519 AI-powered apps](https://www.revenuecat.com/blog/growth/ai-app-retention-study), covering more than 50 million paid subscriptions, tells the same story from the app side:

- **21.1%** of AI app subscribers on annual plans renew, at the median.
- On monthly plans, **6.1%** are still paying after a year, against **9.5%** for non-AI apps.
- AI apps churn **30%** faster than traditional subscription apps.
- The best third of AI apps retain **30.7%** on annual plans, the same as the non-AI benchmark. So it can be done.
- AI apps take **41% more** revenue per payer in the first year ($30.16 against $21.37 at the median). They earn more up front and lose people sooner.

For scale, B2B software keeps a median **91%** of its revenue year over year, [per SaaS Capital](https://www.saas-capital.com/wp-content/uploads/2025/09/RB32WS1-2025-B2B-SaaS-Retention-Benchmarks.pdf). That's dollars from companies, not people, so it isn't a fair comparison. It's there to show which business consumer AI resembles. A 91% business is a utility you forget you pay for. A 20% to 45% business is one where you have to win people back again and again.

## Why the $20 plan stays at $20

![Worked example of the Harvard paper's price estimate. Today: 1,000 subscribers at $20 a month is $20,000. After a 10% rise: 540 subscribers at $22 is $11,880, 41% less revenue. A 10% rise only pays off if fewer than 9.1% of subscribers leave.](/assets/images/wp-price-math.svg)

The finding I'd put first in the paper is about price. The authors estimate that **a 10% price rise cuts demand by 46%**. In economics terms that's an elasticity of about −4.6. Anything worse than −1 means a price rise loses revenue.

Work it through on 1,000 subscribers at $20. Raise the price to $22 and, at that rate, 460 leave. Revenue falls from $20,000 to $11,880 a month, down 41%. A 10% rise only pays off if fewer than 9.1% of subscribers leave. The estimate says about five times that many do. That's a straight-line illustration of a point estimate. Real demand doesn't fall in a straight line, and heavy users are less sensitive than average. The direction is still clear.

The paper also explains *why* demand is this sensitive:

- **People treat the products as substitutes.** The authors find that "Anthropic's and OpenAI's platforms have become more substitutable" over time. If Claude and ChatGPT do the same job, a price rise on one is an invitation to try the other.
- **Loyalty goes to AI, not to a brand.** Per the NBER abstract, consumers are far less loyal to any one provider than to AI as a whole.
- **Switching jumps around model releases.** When a lab ships a better model, people move. That's what a market with no lock-in looks like.
- **Paying for several is common but fading.** The paper's multi-homing index is "high but declining". Menlo's survey finds the average AI user now runs **3.0** general assistants, up from 2.2 a year ago. Many people use several and pay for one.
- **Almost everyone stays on the basic plan.** Fortune reports nearly all paying users are on plans of $30 a month or less.

The authors conclude that "absent a substantial increase in AI model quality differentiation, growing substitutability among services will constrain providers' pricing power." Put simply: unless the models get noticeably *different*, not just better, the price can't go up.

That connects to something I wrote in June, [Your $20 ChatGPT Subscription Is a Subsidy](/notes/2026-06-01-ai-economics-frontier-inference-costs). The cost of serving a heavy user is well above $20. This paper says the labs can't fix that with the price tag. So expect the fix to arrive in other forms: tighter usage caps, more tiers, ads on free plans, features held back for higher plans, and bundling.

## The market is spreading out

![Grouped bar chart of StatCounter's worldwide share of website referrals from AI chatbots, April 2025 against April 2026. ChatGPT 84.21% to 76.85%. Gemini 2.31% to 9.00%. Perplexity 12.07% to 7.73%. Copilot 0.23% to 3.76%. Claude 0.30% to 2.66%.](/assets/images/wp-referral-shift.svg)

You can see the substitution in traffic data. [StatCounter](https://gs.statcounter.com/press/chatgpt-falls-to-all-time-low-as-ai-chatbot-referral-market-continues-to-fragment) tracks the share of website visits referred by each AI chatbot. Between April 2025 and April 2026, ChatGPT fell from **84.21%** to a record low of **76.85%**. Gemini went from **2.31%** to **9.00%**, Copilot from 0.23% to 3.76%, and Claude from 0.30% to 2.66%.

Two caveats. Referrals measure clicks out to websites, not users or subscribers, and they lean toward search-like use. And later readings that show ChatGPT under 5% are a measurement artefact: StatCounter [told Neowin](https://www.neowin.net/reports/statcounter-explains-why-youre-seeing-less-chatgpt-traffic-in-your-web-analytics/) it reflects a change in how ChatGPT opens links. April 2026 is the last clean comparison.

Pew's usage survey gives the same picture from another angle. ChatGPT is used by **44%** of US adults, Gemini by **24%**, Copilot by **17%** and Claude by **6%**. ChatGPT is still far ahead. But the second, third and fourth options are now real choices, and the Harvard paper says paying users are starting to treat them as interchangeable.

## A few heavy payers carry the market

![Two 100% stacked bars from Menlo Ventures' 2026 survey. Payers: 14% spend $100 or more a month, 86% spend less. Spending: those 14% account for 60% of consumer AI spending. a16z's card panel: the top 1% of payers average about $900 a month and account for nearly a fifth of spending; the typical payer spends about $25. Harvard: subscribers tend to earn over $200,000 a year, are under 55 and live in coastal or big-city areas.](/assets/images/wp-spend-concentration.svg)

Averages hide most of this market. Menlo found that the **14%** of payers who spend $100 or more a month account for **60%** of consumer AI spending. The typical payer spends $20 to $49. a16z's card panel is sharper still: the top 1% of payers average about **$900 a month** and make up nearly a fifth of observed spending, while the typical payer spends about **$25**, [per The Decoder's summary](https://the-decoder.com/few-people-pay-for-ai-but-those-who-do-spend-bigonly-a-few-users-pay-for-ai-but-those-who-do-pay-a-lot/).

The Harvard data says who those payers are. Subscribers tend to earn **more than $200,000** a year, more than twice the US median, are under 55, and live in coastal or big-city areas.

Menlo puts global consumer AI spending at about **$40 billion** in 2026, up from about $12 billion in 2025. That growth came from people who already use AI paying more, and more of them starting to pay. Adoption itself barely moved: Menlo's share of US adults using AI went from 61% to 64%. Consumer AI is a market of a few heavy users with a long, cheap tail behind them.

For the labs, consumer weight varies. Individual paid subscriptions were about **60%** of OpenAI's revenue at the start of 2026, and historically about **20%** of Anthropic's, per the HBS write-up. For OpenAI, the 20% to 45% retention figure is a core business problem. For Anthropic, which earns most of its money from business and API customers, it matters less.

## What I take from it

**For the labs, the play is to make leaving cost something.** If you can't raise prices and people switch whenever a rival ships a better model, you build switching costs instead. That's why Google tied Gemini into Gmail, Photos and YouTube with Personal Intelligence. It's why OpenAI rolled out background agents like Dots that get more useful the more they know about you. And it's why the memory carve-out in this week's interoperability letter, which I covered in [The agent-interop consortium](/notes/2026-12-09-agent-interop-consortium-interoperable-context), matters so much. The same data predicts more bundles, such as AI folded into phone plans, office suites and cloud storage, where nobody sees a separate AI price to cancel.

**For anyone building a consumer AI product, plan for churn.** RevenueCat's best third of AI apps match non-AI retention, so 20% isn't fixed. But a business model that needs people to keep paying for years, without a moat beyond model quality, is fighting the data.

**For me as a user, the data backs what I already do.** I pay monthly, not annually. I rotate between plans when a model release makes one clearly better for my work. I keep my instructions, skills and notes in files I own, so moving is cheap. That's the behaviour the paper describes across millions of people. Annual plans only make sense for tools you're sure you'll still use in twelve months.

## How to read the next "X% pay for AI" headline

Every few weeks a new number will land. Five questions sort them out:

1. **What's the denominator?** All adults, internet users, AI users, or one app's users?
2. **What counts as AI?** Three chatbots, four labs, or "any AI product"?
3. **Who paid?** The person, their employer, their school, or a bundle?
4. **Was it measured or reported?** Card ledgers and company counts against surveys.
5. **When, and where?** April and August 2026 are different markets. US-only and worldwide are different again.

Answer those five and 2.9% and 55% stop contradicting each other. They're describing the same market from two sides: AI use is common, and personal spending on the big labs is still small and concentrated in a few heavy users. Most of those payers will try a rival within a year.

## References

- Fortune via Yahoo Finance: [Harvard finds just 2.9% of Americans pay for AI, and the biggest providers keep fewer than half their subscribers a year](https://sg.finance.yahoo.com/news/harvard-finds-just-2-9-161227420.html) (7 Dec 2026)
- Egan, Russel, Shi and Yao: [Competition in Generative AI: Evidence from Consumer Demand](https://www.nber.org/papers/w35953) (NBER Working Paper 35953; HBS Working Paper 27-037, Oct 2026)
- HBS Working Knowledge: [Gen AI has many fans, but few consumers pay for it](https://library.hbs.edu/working-knowledge/gen-ai-has-many-fans-but-few-consumers-pay-for-it) (13 Nov 2026)
- Menlo Ventures: [2026: The State of Consumer AI](https://menlovc.com/perspective/2026-the-state-of-consumer-ai/) (16 Sep 2026)
- The Decoder: [Few people pay for AI, but those who do spend big](https://the-decoder.com/few-people-pay-for-ai-but-those-who-do-spend-bigonly-a-few-users-pay-for-ai-but-those-who-do-pay-a-lot/) (10 Oct 2026), summarising a16z's [100 Gen AI Apps, 7th edition](https://a16z.com/100-gen-ai-apps-7/)
- TechCrunch: [ChatGPT reaches 900M weekly active users](https://techcrunch.com/2026/02/27/chatgpt-reaches-900m-weekly-active-users) (27 Feb 2026)
- RevenueCat: [AI app retention study](https://www.revenuecat.com/blog/growth/ai-app-retention-study) (18 Aug 2026)
- SaaS Capital: [2025 B2B SaaS retention benchmarks](https://www.saas-capital.com/wp-content/uploads/2025/09/RB32WS1-2025-B2B-SaaS-Retention-Benchmarks.pdf)
- StatCounter: [ChatGPT falls to all-time low as AI chatbot referral market continues to fragment](https://gs.statcounter.com/press/chatgpt-falls-to-all-time-low-as-ai-chatbot-referral-market-continues-to-fragment) (7 May 2026)
- Neowin: [StatCounter explains why you're seeing less ChatGPT traffic](https://www.neowin.net/reports/statcounter-explains-why-youre-seeing-less-chatgpt-traffic-in-your-web-analytics/)
- Pew Research Center: [Americans and AI 2026: chatbots, smart devices and views on impact](https://www.pewresearch.org/internet/2026/06/17/americans-and-ai-2026-chatbots-smart-devices-and-views-on-impact/) (17 Jun 2026)
