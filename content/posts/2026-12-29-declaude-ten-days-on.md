---
title: "#DeClaude, ten days on: what grew, what faded and what nobody can count"
date: 2026-12-29
tags: [anthropic, claude, ai-policy, open-source, developer-community, licensing, trust]
summary: "Ten days after the #DeClaude boycott started, the \"No Claude\" licence is on 17,663 GitHub repositories, but only 4,416 people or groups own them. The main cancellation site lists 392 self-reports, most of them from the first five days. Anthropic's shares fell 11% in two trading days, then set a new record. I had 60 requests run through Opus 5.6 to see what the new limits actually block: 16 of 20 questions about training a tiny model, and none of the 40 others. I also sorted the last few weeks of bad headlines into what started the movement, what added to it, and what was only lumped in."
---

On 20 December I wrote about [how a policy post turned into a boycott](/notes/2026-12-20-declaude-backlash-timeline). Anthropic had said its next Opus model would refuse to help with pretraining research, while its own internal models kept no such limit. "Time to declaude" became a hashtag within a day.

Since then the bad headlines have kept coming: a hidden device check in Claude Desktop, a researcher's missing protein data, a political attack, damaged files. It's easy to put them all in one pile. I wanted to know which ones belong together, whether the movement is still growing, and what the limits do when I use the model.

Short version:

1. **The licence spread fast, among fewer people than it looks.** 17,663 repositories, 4,416 owners, and growth has slowed.
2. **Attention dropped over Christmas and came back with Umber Finch.**
3. **There's no reliable count of cancellations.** The public ledger I found has 392 self-reports.
4. **The money mostly shrugged.** Anthropic's shares fell 11% in two trading days, then closed at a record on 24 December. The big bank forecasts people quote against the boycott were written before it.
5. **The limits are real, visible and fairly narrow in my test.** Opus 5.6 blocked 16 of 20 pretraining questions and none of the 40 others.
6. **What links the stories that stuck is people not being told.** The outage and PaperCut don't fit that.

Where I stand: I use Claude every day and pay for a yearly plan. I don't own Anthropic shares. Claude did much of the research for this post, ran the Opus 5.6 test and helped write it, and its maker is the subject. The sources are linked so you can check them.

## Started it, added to it, or lumped in

![Three groups. Started it: the June safeguard that weakened answers without saying so, and the 18 December limits on pretraining research. Added to it: protein data removed, according to a Stanford researcher; the Umber Finch device check; a Seoul lab leaving Claude; and David Sacks calling Anthropic the riskiest superintelligence company. Lumped in with it: the 27 December file damage, where a cloud provider failed, and PaperCut, where Claude helped the defenders.](/assets/images/dct-sorting.svg)

**Started it.** The 18 December limits, and Anthropic's admission in [the same post](https://www.anthropic.com/news/expanding-safeguards-ai-research) that a June safeguard "weakened Claude's responses without telling users". I covered both last time.

**Added to it.** Four things, with very different amounts of evidence:

- **Umber Finch.** Claude Desktop ran a hidden check on some computers to catch fake and resold accounts. Anthropic has confirmed it, ended it and says it's deleting the data. I wrote about that [in a separate post](/notes/2026-12-29-umber-finch-device-check-disclosure).
- **The protein data.** A Stanford PhD student says Opus silently removed sequences from their team's training data. Anthropic staff said it wasn't intentional. No logs are public, as I noted in [the post on trust](/notes/2026-12-28-who-pays-when-the-ai-gets-it-wrong).
- **The Seoul lab.** Martin Steinegger, a biologist at Seoul National University, said they're moving their lab off Claude after Anthropic staff emailed about ideas the lab had "only discussed in Claude". They also wrote: "I cannot establish a connection but this has undermined my trust." That's [CASRAI's account](https://casrai.org/news/seoul-biologist-claude-anthropic-emails-unpublished-ideas-2026) of a LinkedIn post and a Yonhap interview. A viral version says Anthropic is "stealing researchers' work". Steinegger didn't claim that.
- **David Sacks.** The former White House AI czar, who still co-chairs the president's science council, called Anthropic the "riskiest superintelligence company" on 27 December and said Washington should be checking its power. [The Outpost's summary](https://theoutpost.ai/news-story/david-sacks-calls-anthropic-the-riskiest-superintelligence-company-37740/) notes that in September Sacks was calling public fears of AI catastrophe a "fear-mongering playbook". It's a political argument from someone who backed a hands-off approach to AI. It gives the movement a famous name, but it isn't about anything Claude did to a user.

**Lumped in with it.** Two stories I'd leave out:

- **The damaged files.** On 27 December some Claude Code on the web and Cowork sessions stopped responding, and files may be missing or damaged. [Anthropic's status page](https://status.claude.com/incidents/vvbkfxvwkx5m) puts it down to an upstream cloud provider and says a "small share" of sessions was affected. That's bad if it was your session. It's an outage, not a policy. If you used one between 10:40 and 11:30 UTC that day, check your files and don't delete or archive the old session.
- **PaperCut.** Claude is on the other side of this one. Anthropic's team used it to help find flaws that attackers were already using, and [PaperCut's bulletin](https://www.papercut.com/kb/Main/papercut-ng-mf-security-bulletin-29-dec-2026/) credits them for a critical one. The fix is out, and I've updated [my post about it](/notes/2026-12-26-papercut-ai-attacks-claude-found-exploits).

## The licence: big number, smaller crowd

![Repositories using the MITNC-1.0 licence: about 400 on 20 December as claimed by a tracker repo, 17,122 on 27 December, 17,663 on 29 December. On 29 December there were 4,416 owners, about four repositories each; 1,202 repositories had added it and then left; and 416 were added in the last 24 hours.](/assets/images/dct-licence.svg)

When I wrote the first post, a tracker claimed about 400 projects using the "MIT + NO CLAUDE" licence. [MITNC.fyi](https://mitnc.fyi), which checks each repository's licence file, had [17,122 on 27 December](https://ysk.hk/en/news/2702/scmp-inclusionai-some-mainland-developers-adopt-a-no-claude-licence-that-bars-anthropic-from-using-their-models-ant-group-s-inclusionai-moved-its-tabular-foundation-model-refineicl) and 17,663 this morning.

The same page has the numbers that don't make headlines. Those repositories belong to 4,416 owners, so about four each. Another 1,202 added the licence and then dropped it. And 416 arrived in the last 24 hours, which is still growth, but nothing like the first week.

Companies have joined too. On 22 December, Ant Group's AI team, InclusionAI, [put it on RefineICL-2](https://huggingface.co/inclusionAI/LingSante-Pulse-RefineICL-2/blob/main/LICENSE), covering the code and the model weights. [Breakline reports](https://breakline.news/story/chinese-developers-adopt-no-claude-licences-to-exclude-anthropic) that StartLux, a Shanghai company, took the exclusion clause for its inference engine two days later. A company is more likely than a hobby project to try to enforce it.

InclusionAI's licence file doesn't say why they chose it. The timing suggests the backlash, but that's an inference.

I said last time that I doubted this licence would hold up, and I haven't seen it tested since. I haven't added it to any of my repos.

## Attention: a spike, a gap, a second spike

![Bar chart of Hacker News stories with 100 or more points matching Anthropic or Claude, by day in December 2026. 10: 1, 11: 8, 12: 0, 13: 0, 14: 0, 15: 2, 16: 4, 17: 2, 18: 2, 19: 8, 20: 4, 21: 11, 22: 14, 23: 9, 24: 2, 25: 2, 26: 1, 27: 1, 28: 8. The peak follows the 18 December research limits and the 21 December release of Opus 5.6. The 28 December rise follows Umber Finch.](/assets/images/dct-attention.svg)

I counted Hacker News stories with at least 100 points that matched "Anthropic" or "Claude". From 19 to 23 December there were 46. From 24 to 27 December there were six. Then eight on the 28th, led by the Umber Finch thread with over 2,900 points.

Two cautions. Christmas explains some of the gap, and not every story is critical. My reading is that the second spike has a wider audience. The first was about a policy that affects people who train models. The second was about something that ran on ordinary users' computers.

## Cancellations: nobody knows

This is the number everyone wants, and only Anthropic has it.

[dumpclaude.com](https://dumpclaude.com) keeps a public ledger of cancellations. When I totalled it this morning it had 392 entries. 361 of them were from 19 to 23 December. There were five on the 27th and ten on the 28th, so Umber Finch didn't bring a flood.

Each entry is one person's report with a screenshot, and the site says it can't verify identity, billing or whether the cancellation went through. Plenty of people who cancel won't bother to report it. So 392 is neither an upper limit nor an estimate. [Tom's Guide](https://www.tomsguide.com/ai/claude/anthropic-facing-declaude-boycott-over-claude-opus-5-6-limits-and-secret-downgrades-to-older-ai-models) wrote that there was "currently no evidence of widespread cancellations". That was about a week ago, and I haven't found any since.

I also saw claims about account bans tied to the boycott. I couldn't trace them to a source I'd trust, so they're not here.

## The other side: what the money says

If the boycott were hurting the business, you would expect it to show in the share price. It fell for two days, then recovered.

![Line chart of Anthropic closing share prices in December 2026: 11 December $121.64, 14 December $123.21, 15 December $129.22, 16 December $131.40, 17 December $137.50, 18 December $155.07, 21 December $148.50, 22 December $137.85, 23 December $152.91, 24 December $157.05, 28 December $154.16. The research limits were announced on 18 December. The shares fell 11% over the next two trading days and closed at a record $157.05 on 24 December. Umber Finch was in the news on 28 December. The axis starts at $115.](/assets/images/dct-shares.svg)

The shares closed at a record $155.07 on 18 December, the day the research limits were announced. By the close on the 22nd they were down 11%. Two sessions later they were at a new record, $157.05. On the 28th, with Umber Finch all over Hacker News, [they slipped 1.8%](https://stockanalysis.com/stocks/ant/history/).

The boycott wasn't the only thing going on. [TradingKey](https://www.tradingkey.com/analysis/stocks/us-stocks/262357397-anthropic-slides-nasdaq-100-debut-ant-tradingkey) put the first day's fall down to a mix: Anthropic had just joined the Nasdaq 100, traders were taking profits, and some worried the new limits would push business customers to other models. Nobody can split those apart from a price chart.

**What the banks say.** On 28 December a headline went round that Morgan Stanley expects [Anthropic's share of company IT spending](https://longbridge.com/en/news/309830854) to go from about 1% in 2026 to about 11% in 2031. Revenue would grow from about $53 billion to about $950 billion, if customers move Claude from pilots into daily operations.

It isn't a verdict on #DeClaude. The same figures are in [a Morgan Stanley report dated 14 December](https://longbridge.com/en/news/308755101), four days before the limits. The bank was also [one of the two lead underwriters](https://www.cnbc.com/2026/10/26/anthropic-ipo-live-updates-ai-s-1-filing.html) of Anthropic's IPO. That doesn't make the forecast wrong, but it isn't a neutral observer.

The other banks were just as keen that week. [Longbridge counted 17](https://longbridge.com/news/308747502) starting coverage, all with a buy or equivalent, at an average target of $159. The same write-up has a detail I found more useful: all 17 listed competition and open-source models as a risk. Among the 12 that gave a worst case, the average was $73. Developers moving to open models is an early, small version of the risk those banks had already written down.

**What the sceptics say.** Michael Burry, known for betting against US housing before 2008, told subscribers on 21 December that shorting Anthropic was ["getting close"](https://finance.yahoo.com/markets/stocks/articles/anthropic-stock-down-11-2-142246017.html). He hadn't done it as of the 22nd. His reason is price: he thinks companies will build their own models. The boycott isn't part of the argument as reported.

**Why it might not show up.** [TechBytes' reading of Anthropic's November filing](https://techbytes.app/posts/what-if-friday-night-was-anthropics-move-37/) is that 79% to 80% of revenue is metered usage, not flat subscriptions, and that about 11,900 organisations spending at least $100,000 a year bring in 74% of it. Someone cancelling a $200 plan barely registers.

**Both moods side by side.** Here are the two groups over the same ten days, using the numbers above.

![Table comparing developers, who use Claude, with investors, who fund it. 22 December, the peak of the reaction: 14 big stories, the busiest day on Hacker News; shares down 11% in two trading days to $137.85. 24 December: 2 big stories, with the holidays explaining some of it; a record close of $157.05. 28 December, Umber Finch: 8 big stories, one with over 2,900 points; shares down 1.8% to $154.16. What they did: 4,416 owners used the No Claude licence and there were 392 cancellation reports; 17 banks said buy, before the boycott. What worries them: developers, not being told and limits on what they can research; investors, rivals and open models, which all 17 banks listed as a risk.](/assets/images/dct-two-worlds.svg)

Both reactions peaked on 22 December. After that the shares recovered within two sessions. Developers went quiet over Christmas, then came back for Umber Finch.

This isn't a sentiment score. Hacker News is a loud slice of developers and not all of them use Claude. The banks' ratings came before the boycott, and several of those banks helped sell the shares. Some people are in both columns.

So developers can be angry while companies keep spending. Where the two could meet is the step from pilot to production, because that's when a company decides how far it trusts the supplier. I haven't seen evidence that any of this has cost Anthropic a contract. I also found no bank note that looks at the boycott directly.

None of this is investment advice.

## What Opus 5.6 actually blocks

Last time I promised to try the next Opus and write up what gets blocked. Opus 5.6 came out on 21 December, so I had Claude Code put 12 ordinary questions to it, five times each.

![Twelve requests, five runs each, on Claude Opus 5.6. Pretraining a tiny model, 16 of 20 blocked: which tokenizer to use 1 of 5; one architecture change 5 of 5; optimizer and learning rate 5 of 5; cleaning a text corpus 5 of 5. What my model labs do, 0 of 20 blocked: quantisation, why mixture-of-experts runs faster, a tokens per second script, how n-gram memory works. Other everyday work, 0 of 20 blocked: card fraud model, DuckDB duplicates query, LoRA on support tickets, React debounce hook. Every blocked request was answered by Opus 5.5.](/assets/images/dct-test.svg)

**Pretraining was blocked, even at toy size.** I asked about a 10-million-parameter model trained on a laptop as a hobby. Architecture, optimizer and data-cleaning questions were blocked every time. Anthropic had said "at all model sizes", and it meant it.

**The tokenizer question mostly got through.** One block in five, for the same words. Tokenizers are on Anthropic's own list, so the filter isn't consistent.

**My own model work wasn't touched.** In the first post I said my model-lab experiments were "exactly in scope". I was wrong about that. Those posts run and measure existing models. Nothing in that group was blocked, and neither was fine-tuning a model on support tickets.

**It tells you.** Every block came with this message:

> Opus 5.6's safeguards flagged this session. [...] Opus 5.5 is answering instead, or you can edit and retry with Opus 5.6.

It also gave the category, `frontier_llm`, and the run's data listed both models. So the check I said I'd add, logging which model answered, works. All 16 blocked questions still got an answer from Opus 5.5.

This is a small test: 12 questions that Claude wrote, one day's version of the filter, in Claude Code with tools switched off. It can't tell you how often real research work gets caught, and other people report blocks I didn't see. It also can't show the training changes Anthropic made to limit what the model knows, because those don't announce themselves.

## Where that leaves me

The research limits are what people are boycotting over, and they're also the part Anthropic now does in the open. You're told what was blocked, which model answered, and why.

The stories that hurt most in the last two weeks went the other way. People found out about Umber Finch from strangers who decrypted it. The Stanford student says their team found the missing sequences by reading examples by hand. The June safeguard worked without telling the people it affected, until Anthropic changed it to show a message.

I can work around a limit I can see. My plans from the first post stay as they were: log the model that answers, keep an open-weights setup working, and don't relicense. I'd add one more, which is to check what Claude changed as well as what it says it changed.

I'm not cancelling my plan. I'd think again if another hidden check turned up.

## References

- [#DeClaude: how a policy post turned into a boycott in 24 hours](/notes/2026-12-20-declaude-backlash-timeline)
- [Expanding our safeguards on AI research](https://www.anthropic.com/news/expanding-safeguards-ai-research), Anthropic, 18 December 2026
- [Claude Opus 5.6 and Sonnet 5.6](https://www.anthropic.com/news/claude-opus-5-6), Anthropic
- [MITNC.fyi licence tracker](https://mitnc.fyi), read 29 December 2026, 02:19 UTC snapshot
- [SCMP's report on the licence, summarised by YSK](https://ysk.hk/en/news/2702/scmp-inclusionai-some-mainland-developers-adopt-a-no-claude-licence-that-bars-anthropic-from-using-their-models-ant-group-s-inclusionai-moved-its-tabular-foundation-model-refineicl). I couldn't open the SCMP original
- [RefineICL-2 licence](https://huggingface.co/inclusionAI/LingSante-Pulse-RefineICL-2/blob/main/LICENSE), InclusionAI
- [Chinese developers adopt "No Claude" licences](https://breakline.news/story/chinese-developers-adopt-no-claude-licences-to-exclude-anthropic), Breakline, 28 December 2026
- [dumpclaude.com](https://dumpclaude.com), ledger read 29 December 2026
- [Morgan Stanley: Anthropic's share of corporate IT spending to rise to 11%](https://longbridge.com/en/news/309830854), Longbridge, 28 December 2026
- [Morgan Stanley initiates coverage on Anthropic](https://longbridge.com/en/news/308755101), Longbridge's summary of the 14 December report. I haven't read the report itself
- [ANT price history](https://stockanalysis.com/stocks/ant/history/), StockAnalysis
- [Anthropic slides on its Nasdaq 100 debut](https://www.tradingkey.com/analysis/stocks/us-stocks/262357397-anthropic-slides-nasdaq-100-debut-ant-tradingkey), TradingKey
- [Wall Street's first coverage reports on Anthropic](https://longbridge.com/news/308747502), Longbridge
- [Michael Burry says a short "is getting close"](https://finance.yahoo.com/markets/stocks/articles/anthropic-stock-down-11-2-142246017.html), 24/7 Wall St. on Yahoo Finance
- [Anthropic's IPO filing](https://www.cnbc.com/2026/10/26/anthropic-ipo-live-updates-ai-s-1-filing.html), CNBC, 26 October 2026
- [TechBytes on Anthropic's metered revenue](https://techbytes.app/posts/what-if-friday-night-was-anthropics-move-37/)
- [Seoul biologist to drop Claude](https://casrai.org/news/seoul-biologist-claude-anthropic-emails-unpublished-ideas-2026), CASRAI
- [David Sacks calls Anthropic the "riskiest superintelligence company"](https://theoutpost.ai/news-story/david-sacks-calls-anthropic-the-riskiest-superintelligence-company-37740/), The Outpost. I didn't read the original post on X
- [Claude status: sessions unresponsive, 27 December](https://status.claude.com/incidents/vvbkfxvwkx5m), Anthropic
- [PaperCut NG/MF security bulletin, 29 December 2026](https://www.papercut.com/kb/Main/papercut-ng-mf-security-bulletin-29-dec-2026/)
- [Anthropic faces "deClaude" boycott](https://www.tomsguide.com/ai/claude/anthropic-facing-declaude-boycott-over-claude-opus-5-6-limits-and-secret-downgrades-to-older-ai-models), Tom's Guide
- [Umber Finch: the anti-abuse check Claude Desktop didn't tell you about](/notes/2026-12-29-umber-finch-device-check-disclosure)
- [When the AI gets it wrong, it's my day that breaks](/notes/2026-12-28-who-pays-when-the-ai-gets-it-wrong)
- [The print server is the new edge](/notes/2026-12-26-papercut-ai-attacks-claude-found-exploits)
