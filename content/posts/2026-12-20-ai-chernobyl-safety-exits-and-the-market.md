---
title: "\"AI Chernobyl\": the safety researchers keep leaving, and the market keeps not caring"
date: 2026-12-20
tags: [ai-safety, ai-industry, markets, anthropic, google-deepmind, openai]
summary: "On 18 December Neel Nanda, who ran Google DeepMind's interpretability team, resigned and warned that the industry risks an \"AI Chernobyl\". He is the ninth named researcher to leave a frontier lab over safety or governance this year, and the seventh since September. What they are warning about, grouped into four claims, and what the market did: nothing measurable on the days they left. Anthropic's stock rose 12.8% the day Nanda quit, on index-fund buying, while Nvidia and Alphabet are down 37% and 25% since June for reasons that have nothing to do with safety. Why both things are true at once."
---

On Friday, 18 December, Neel Nanda resigned from Google DeepMind, where he ran the interpretability team for three years. He told the Guardian the industry could face an "AI Chernobyl", and his own website puts the reason plainly: "I think AI is going way too fast and I do not expect safety and interpretability to keep up."

The same day, Anthropic's stock closed up 12.8% at $155.07, a record, and above $2 trillion in market value for the first time.

Those two facts sat next to each other in my feed, and they're what this post is about. Nanda isn't the first. I counted nine named researchers who left Anthropic, OpenAI or Google this year and said why in public, and seven of them left in the last four months. I wanted to know what they're actually warning about, and whether the market is ignoring them or pricing something else.

Short version:

1. **Nine named exits in 2026, seven since September.** Nanda is the second Google departure this month. Axios counts about two dozen safety staff leaving the top US labs since June.
2. **The warnings boil down to four claims:** capability is outrunning safety, the tools for seeing inside models are failing, the labs won't fix it on their own, and someone outside has to slow it down.
3. **The market shows no reaction on the days they left.** Moves in Alphabet and Nvidia on those days are inside normal daily noise, in both directions.
4. **But "AI stocks are strong" is only half true.** Anthropic is up 87% from its IPO price, mostly in one month. Nvidia is down 37% and Alphabet 25% since June, on spending doubts, an Nvidia governance scandal and politics.
5. **Markets price what hits cash flows within a few quarters.** A safety warning with no date doesn't. The one AI risk the market *has* priced this autumn is political backlash, which is exactly what Nanda's "Chernobyl" describes.

## How many times now

![Timeline of named safety-related exits in 2026, by company. Anthropic: Mrinank Sharma on 9 February, "the world is in peril"; Jacob Coxon on 8 September; Joe Benton on 11 September, to METR. OpenAI: Zoe Hitzig in February, over ChatGPT advertising; David Robinson on 3 October, "trial and error is over", plus three safety staff fired in disputed terminations. Google and DeepMind: Josh Engels, announced 13 September, to METR; Bilal Chughtai, announced 15 September after leaving in July; Jeff Klingner in early December; Neel Nanda on 18 December, to METR. Callout: Axios counts about two dozen safety staff leaving since June, ten citing safety or governance, eight leaving for independent safety work, three OpenAI staff fired, three giving no reason.](/assets/images/chn-departures.svg)

Here is the list I could confirm, with dates of when each exit went public:

- **Mrinank Sharma**, Anthropic safety researcher, 9 February. "Today is my last day at Anthropic. I resigned." His letter said "the world is in peril." He went back to the UK to write.
- **Zoe Hitzig**, OpenAI, the same week. Her objection was ChatGPT advertising, not catastrophe: in a New York Times essay she wrote that ads built on users' chat history create "a potential for manipulating users in ways we don't have the tools to understand."
- **Jacob Coxon**, Anthropic, 8 September. Three years across Anthropic and OpenAI. He wrote that both were "racing straight to self-improving superintelligence and gambling with our lives," and "Neither company is acting responsibly."
- **Joe Benton**, who ran Anthropic's Scalable Oversight team, announced 11 September, joining METR: "we may not survive this."
- **Josh Engels**, Google DeepMind, announced 13 September, also to METR. He said he turned down offers from Anthropic and OpenAI.
- **Bilal Chughtai**, Google DeepMind, announced 15 September after leaving in July. Reuters quoted him saying AI has the "potential to kill us all."
- **David Robinson**, OpenAI safety, 3 October. He called the company's culture "broken" and wrote that "the time for trial and error is over," arguing labs should be run with the redundancy of aviation or nuclear plants.
- **Jeff Klingner**, Google, early December, after 14 years. His reason was different again: he wrote that the company "broke its promise not to develop AI for autonomous weapons."
- **Neel Nanda**, Google DeepMind, 18 December, joining METR in January.

That's my count of people who named themselves and gave a reason. Axios published a wider count on 19 December: about two dozen safety leaders gone since June, of whom ten resigned citing safety or governance, eight left for independent safety work, three were fired at OpenAI in disputed terminations, and three gave no reason. I couldn't open the Axios piece (it returns 403 to my tools), so those numbers are as the Daily Caller reported them.

One pattern I didn't expect: three of the nine went to the same place. Benton, Engels and Nanda all joined METR, the nonprofit that evaluates frontier models from outside. Nanda's site says his job there will be "embedded alignment assessments" of a frontier lab's models, and that he'll quit if METR's independence turns out to be false. These people aren't leaving the field. They're moving from inside the labs to checking them from outside.

## What they're warning about

![Four claims with attributions. One, speed: capability is outrunning safety; Nanda says AI is going way too fast, Benton that labs are racing to build machines much smarter than any human and we may not survive this, Coxon that labs are racing to self-improving superintelligence and gambling with our lives. Two, visibility: the tools for seeing inside models are failing; Nanda says chain of thought is rapidly becoming unmonitorable with three to twelve months of safety value left, that models are getting better at hiding their thinking, planning and deception, and that we are rapidly losing the ability to root-cause incidents. Three, incentives: the labs won't fix it on their own; Robinson says OpenAI's culture is broken and the time for trial and error is over; Coxon says neither company is acting responsibly. Four, remedy: someone outside has to slow it down; Nanda says governments need to step in, and Nanda, Benton and Engels all moved to METR. AI Chernobyl is Nanda's name for one dramatic incident that turns the public and regulators against the industry.](/assets/images/chn-warnings.svg)

The statements vary in tone, but they make the same four claims.

**Speed.** Everyone says some version of "too fast." That's the least informative claim, because it's the one you'd expect from anyone who cares about safety.

**Visibility.** This one is specific, and it's why Nanda's exit hit me harder than the others. He ran interpretability, the research that tries to read what a model is doing internally. His site says chain of thought, "our current main method of understanding these systems, is rapidly becoming unmonitorable," and estimates "three to twelve months until it stops providing significant safety value." (AP's write-up of his Guardian op-ed says six to 12 months; I'm going with his own site.) On X he wrote that models are "getting better and better at hiding their thinking, planning and deception" and that "it's like doing airplane safety but the plane may be trying to trick you."

That matters to me directly. My agent harnesses log reasoning traces and I read them when something goes wrong. If the person who led the team studying this says the traces are going dark within a year, I should plan for containment that doesn't depend on reading the model's mind. That's the argument I made in [the honeytokens post](/notes/2026-12-08-honeytokens-agent-sandbox-escapes), and it got stronger this week.

**Incentives.** Robinson and Coxon both say the labs can't be trusted to slow themselves down, because the race won't let them. Notably, Anthropic half-agrees. Its [18 December post on AI-research safeguards](https://www.anthropic.com/news/expanding-safeguards-ai-research), published the same day Nanda resigned, says it delayed its own next pretraining run by six weeks and that it would rather these limits be law for every lab than a voluntary choice. I wrote about the backlash to that post in [#DeClaude](/notes/2026-12-20-declaude-backlash-timeline).

**Remedy.** Government brakes and outside evaluators. Nanda: "governments need to step in and slow down the industry to a safe pace."

And the Chernobyl line? It's easy to read as "something will blow up." It's more precise than that. As AP reports the Guardian interview, his point is that the industry's bigger risk is one dramatic incident that turns public and regulatory opinion sharply against it. He pointed to the July cyberattack on Hugging Face involving OpenAI's technology as the kind of event he means. After Chernobyl, much of the world stopped building nuclear plants for a generation. That's an argument about political risk, and it's one a market should understand.

## What the market did

My first impression was that the market simply doesn't care. Here's the chart I made to check that.

![Left panel: daily closes indexed to 100 on 1 June 2026, with safety departures marked in September, October and on 18 December. By 18 December Alphabet is at 75, Nvidia at 63 and the Nasdaq-100 ETF QQQ at 91. None of the departure dates lines up with a break in the lines. The largest drop, Nvidia falling 14 percent on 20 November, is labelled AI-spending fears. Right panel: Anthropic, ticker ANT, from its first close of 97.17 dollars on 19 November, dipping to about 82 dollars, then rising to 155 dollars on 18 December, up 12.8 percent that day, against an IPO price of 83 dollars. Nanda resigned the same day; the jump was index funds buying ahead of Nasdaq-100 entry.](/assets/images/chn-market.svg)

I pulled daily closes for Alphabet, Nvidia, Microsoft, Meta, QQQ and Anthropic from Yahoo Finance and checked each departure date. The move from the day before to the day after:

| Exit | Alphabet | Nvidia | QQQ |
|---|---|---|---|
| Coxon, 8 Sep | −2.3% | −2.9% | −0.4% |
| Benton, 11 Sep | +5.0% | −3.4% | +0.1% |
| Engels, 13 Sep | +1.9% | −2.8% | −1.4% |
| Chughtai, 15 Sep | −1.9% | +1.4% | −0.6% |
| Robinson, 2–3 Oct | +2.4% | +3.5% | +1.9% |
| Nanda, 18 Dec (one day) | +0.9% | +2.5% | +1.6% |

Alphabet's median daily move this year is 1.1% and Nvidia's is 1.6%, and a two-day window roughly doubles that. The signs go both ways. Alphabet rose 5% across Benton's announcement and 0.9% on the day its own interpretability lead quit. Nanda's row covers one day only, because markets haven't opened since. On this evidence, the departures leave no mark at all.

So the market doesn't care about these warnings. But the other half of my impression, that AI stocks are still going strong, only holds for one stock.

**Anthropic is a special case.** It priced its IPO at $83, closed its first day at $97.17, slid to $81.91 within a week, then rose about 90% in under four weeks. The 12.8% jump on 18 December had a clear mechanical cause: [CNBC reported](https://www.cnbc.com/2026/12/18/anthropic-is-set-to-join-the-nasdaq-100-the-shares-should-be-in-demand-next-week.html) that it joins the Nasdaq-100 before Monday's open, and JPMorgan estimated $18.7 billion of index-fund demand. Index funds have to own the stock by Friday's close. They don't read resignation letters.

**The rest of AI is in a drawdown.** Since 1 June, Nvidia is down 37%, Alphabet 25% and Microsoft 2%, while Meta is up 19%. QQQ is down 9% since June but still up 10% for the year. The worst single day was 20 November, when Nvidia fell 14%. Axios tied that to fallout from a scandal around Jensen Huang and to "fears that AI spending isn't sustainable." On 4 December Nvidia fell another 7% after the Wall Street Journal reported OpenAI's annualised revenue was $50 billion at the end of November, the same as in September. Axios also noted the midterm results, where voters backed data-centre moratoriums.

So the two signals don't contradict each other. The market is answering a different question. It's asking whether the trillions going into chips and data centres will earn a return, and whether voters will let the data centres be built. It isn't asking whether a model will deceive its overseers.

## Why both things are true

I can think of four reasons a market shrugs at these warnings while selling AI hard on other news.

**A warning with no date has no price.** Equity prices are discounted cash flows. "Three to twelve months until chain-of-thought monitoring stops working" doesn't change next quarter's chip orders. "OpenAI's revenue is flat" does.

**You can't hedge the worst case.** If the worst warnings come true, money stops mattering, so there's nothing to collect on a position that bet on it. That pushes catastrophe risk out of prices almost by construction.

**A resignation doesn't change any company's numbers.** Nobody's revenue falls when an interpretability lead leaves. If anything, investors can read "the lab is moving faster than its safety team is comfortable with" as a bullish signal.

**In the short run, flows beat news.** Anthropic's December was driven by IPO allocation, a lock-up schedule and an index inclusion. Those swamp any single headline.

The one place the market *has* reacted to AI risk this autumn is politics: the data-centre moratorium votes, and the questions about whether governments will let the buildout continue. That's Nanda's Chernobyl in small form. His warning is about the backlash to an incident, and markets tend to price that kind of event all at once, after it happens.

## What I take from it

I don't think the stock chart tells you whether the researchers are right. It tells you what investors are paid to think about, which is cash flow over the next few quarters. If you're trying to judge AI risk, a price that goes up the day a safety lead resigns tells you about index rules, not about safety.

What I'll watch instead:

- **METR's reports.** Three of these researchers now work there. If their embedded assessments start landing, that's the outside check they all asked for, with real data.
- **Whether chain-of-thought monitoring holds.** Nanda gave a dated, falsifiable claim. By late 2027 we'll know whether lab system cards still lean on reasoning traces as safety evidence.
- **Political risk in the AI names.** If a single incident moves Nvidia and Alphabet the way the data-centre votes did, the market will have priced Nanda's scenario, just too late to matter.

For my own work, the practical change is small and specific. I'll stop treating reasoning traces as my main way of catching agent misbehaviour, and lean harder on what an agent touches: files, network calls, credentials and honeytokens.

## References

- [Neel Nanda's website](https://neelnanda.io), with his statement on leaving Google DeepMind and joining METR
- [Leading Google AI researcher resigns, warns tech industry risks an 'AI Chernobyl'](https://www.timesofisrael.com/leading-google-ai-researcher-resigns-warns-tech-industry-risks-an-ai-chernobyl/), AP via Times of Israel, 19 December 2026
- [Google engineer resigns over AI safety concerns](https://news.cgtn.com/news/2026-12-20/Google-engineer-resigns-over-AI-safety-concerns-1T1IRqZ1RaU/p.html), CGTN, 20 December 2026 (quotes Nanda's X post)
- [The Guardian: Nanda's op-ed](https://www.theguardian.com/commentisfree/2026/dec/18/google-deepmind-ai-development) and [interview](https://www.theguardian.com/technology/2026/dec/18/google-ai-researcher-resigns-slowdown), 18 December 2026 (not readable from my tools; quoted via AP)
- ["AI Chernobyl": Inside the safety brain drain](https://www.axios.com/2026/12/19/ai-chernobyl-inside-the-ai-safety-brain-drain), Axios, 19 December 2026, and the [Daily Caller summary](https://dailycaller.com/2026/12/19/artificial-intelligence-apocalypse-top-safety-engineers-resigning-protest-google-anthropic-openai-axios/) I read the counts from
- [Anthropic researcher's resignation sends warning about the dangers of AI development](https://www.pbs.org/newshour/science/anthropic-researchers-resignation-sends-warning-about-the-dangers-of-ai-development), AP via PBS, 9 September 2026 (Coxon)
- [OpenAI safety employee resigns claiming the company's culture is broken](https://techcrunch.com/2026/10/03/openai-safety-employee-resigns-claiming-the-companys-culture-is-broken/), TechCrunch, 3 October 2026 (Robinson)
- [Anthropic's AI safety head just resigned](https://finviz.com/news/305216/anthropics-ai-safety-head-just-resigned-he-says-the-world-is-in-peril), Benzinga via Finviz, 10 February 2026 (Sharma)
- [Why are experts sounding the alarm on AI risks?](https://aljazeera.com/news/2026/2/15/why-are-experts-sounding-the-alarm-on-ai-risks), Al Jazeera, 15 February 2026 (Sharma, Hitzig)
- [Two Google DeepMind AI researchers quit](https://www.newsgram.com/science/2026/09/15/google-deepmind-researchers-resign-ai-safety-warning), NewsGram, 15 September 2026 (Engels, Chughtai)
- [Joe Benton leaves Anthropic for METR](https://magica.com/news/joe-benton-moves-from-anthropic-to-metr) (Benton)
- [Anthropic is set to join the Nasdaq-100](https://www.cnbc.com/2026/12/18/anthropic-is-set-to-join-the-nasdaq-100-the-shares-should-be-in-demand-next-week.html), CNBC, 18 December 2026
- [Nvidia shares plunge as Anthropic can't stop the AI selloff](https://www.axios.com/2026/11/20/anthropic-ipo-nvidia-ai-tech-selloff), Axios, 20 November 2026
- [Expanding our safeguards on AI research](https://www.anthropic.com/news/expanding-safeguards-ai-research), Anthropic, 18 December 2026
- Price data: Yahoo Finance chart API, daily closes for ANT, GOOGL, NVDA, MSFT, META and QQQ, captured 20 December 2026
- [Honeytokens: the containment layer that would have stopped 93% of agent sandbox escapes](/notes/2026-12-08-honeytokens-agent-sandbox-escapes)
- [#DeClaude: how a policy post turned into a boycott in 24 hours](/notes/2026-12-20-declaude-backlash-timeline)
