---
title: "Claude Conjectures: hypotheses are cheap now, checking them is the job"
date: 2026-12-18
tags: [ai-agents, anthropic, claude, ai-for-science, verification, data-engineering, crypto, backtesting, multi-agent]
summary: "On 17 December Anthropic published Claude Conjectures: several hundred candidate discoveries in biology, mined from public genomes and protein structures by teams of thousands of Claude agents, plus up to $100 million in grants for labs to test them. The paper behind it shows the funnel: about 2.3 million leads, 270 curated conjectures, four tested in a lab. Generating ideas has become the cheap part, and the money is a verification budget. What the catalogue is, what the four tests found, where the bottleneck moves next, and how the same funnel applies to my own work in engineering, data and crypto, where agents already produce more candidate bugs, anomalies and trading signals than anyone can check."
---

On 17 December Anthropic [announced Claude Conjectures](https://www.anthropic.com/conjectures), an open catalogue of candidate discoveries in biology. Teams of thousands of Claude agents spent about eleven weeks reading public genomes, protein structures and published datasets, and wrote down anything that looked new. Anthropic's scientists curated the best of it into conjectures, which the announcement defines as "statements that are supported by strong evidence, but that haven't been confirmed by experiment." Then it put up to $100 million on the table for academic and nonprofit labs to test them.

The headline is the money. The part I keep coming back to is a ratio in the [technical paper](https://www.anthropic.com/document/scaling-agentic-discovery-reveals-anomalous-biological-phenomena): about 2.3 million leads, 270 conjectures, four experiments. Producing ideas has stopped being the hard part. Checking them is now the job, and the $100 million is what Anthropic thinks the checking is worth.

I've written about this shape twice this month. [Gemini 4's Cohen–Lenstra claim](/notes/2026-12-04-gemini-cohen-lenstra-lean-verification-gap) was a proof that arrived before anyone could check it. [43,000 agents, 5,300 humans](/notes/2026-12-16-what-agent-team-size-buys) was about what adding agents buys. Conjectures puts the two together, at catalogue scale and with a price tag. It also matters more to my day job than the biology does, because my agents now produce more candidate bugs, data anomalies and trading signals than I can check.

Short version:

1. **The funnel is steep.** About 2.3 million leads, 331,000 flagged by agents, 60,000 posted for humans, about 690 reviewed by 17 scientists, 270 conjectures, 4 tested. All four held up.
2. **The $100 million buys checking.** Each grant is $120,000 in cash plus $100,000 in Claude credits, one grant per conjecture, with results (null results included) to be shared within six months.
3. **The bottleneck has moved twice already.** First from generating ideas to human review, then from review to lab time. The paper says so itself: the limiting resources are "curiosity and capacity to experimentally validate".
4. **My own work has the same shape.** In engineering, data and crypto the cheap rungs of verification can be automated, and the expensive rungs need a budget set before the agents start generating.

## What the catalogue is

The [catalogue](https://conjectures.claude.com/) is a website of short claims written as hypotheses: "Some soil bacteria may read the glutamate codon GAA as a 23rd amino acid" is entry 4. Each one comes with a data package listing the public accession numbers behind it, so a lab can rerun the evidence before spending anything. The announcement says "several hundred" conjectures; the paper reports on 270 of them. They range across bacteria, archaea, viruses, fungi, plants and animals. About 60 sit under one theme, naturally occurring gene editors.

The paper describes three main campaigns:

- **Genome gazing.** Models read 15.4 million windows of raw DNA, up to 64,000 bases each and 601 billion bases in total, from 533,564 genomes and contigs. They got no tools and no organism name, only the sequence and its open reading frames, and were asked to report "anything that seems novel, unusual, interesting or previously undescribed." This campaign produced most of the leads.
- **Re-reading a published analysis.** Agents went back over FLSHclust, a database of 127,994 protein clusters found next to DNA repeat arrays, looking for systems the original authors hadn't described. About 7,600 leads.
- **All-by-all protein structure comparison.** Agents wrote a structure aligner called VIA-align, then ran it over 2.6 trillion pairs from 2.27 million predicted structures. About 73,000 leads. VIA-align is being open-sourced under Apache 2.0.

Most of the work ran on two internal models, called Model 4 and Model 7 in the paper: Model 4 for seven weeks, then Model 7 for four. About 75% of the curated conjectures were first found in the Model 7 weeks.

## The funnel: 2.3 million leads, 4 experiments

![Log-scale funnel of Claude Conjectures. About 2.3 million unique leads recorded by agents; about 331,000 flagged as promising; about 60,000 posted to a forum for human review; about 2,000 that scientists engaged with; about 690 reviewed by 17 scientists; 270 curated conjectures; 4 tested experimentally. Agents ran the first three stages, people the next three, a lab the last.](/assets/images/cj-funnel.svg)

Each stage of the funnel has a different reviewer, and the cost per item goes up by orders of magnitude as you go down.

Agents did the first three cuts. In genome gazing, the models scored their own observations, and only the top 1.5% of 280 million were checked by other agents against sequence, structure and literature databases, for up to four hours each. Of those 4.2 million reports, 3.8 million survived and became leads. Across campaigns, agents flagged about 331,000 leads as promising and posted about 60,000 to a forum for people.

Then the funnel hit people. Scientists engaged with about 2,000 of the 60,000 forum posts, which is about 3%. Seventeen scientists reviewed about 690 highly ranked leads, and agents checked those against the literature and data again while the claims were "narrowed to match the strength of the evidence". That produced 270 conjectures.

Then the funnel hit the lab, and four went through it.

## Four with evidence, 266 without

The four that were tested are worth reading, because they show what a good conjecture looks like when it meets an experiment:

- **The ebg operon.** An E. coli enzyme whose natural substrate had been unknown for over 50 years. Agents noticed a negatively charged active site, a neighbouring amino acid transporter and a nearby gene linked to collagen, and proposed galactosyl-hydroxylysine, a breakdown product of animal collagen. The purified enzyme released galactose and hydroxylysine from it much faster than LacZ did.
- **FRIDGE**, a new family of RNA-guided DNA-cutting enzymes. Agents inferred that two five-base segments in each repeat act as guides that together specify an 8-base target site, and predicted the site before any pilot experiment. The paper says this let the team confirm the mechanism "in our very first experiment". Of 24 versions of the enzyme tested, four cut their predicted sites and left other DNA alone.
- **Restriction-like enzymes in corals.** Bacterial-style DNA-cutting enzymes, found in 50 species of stony coral. Three of the 12 tested degraded phage DNA, and their mutants didn't.
- **Self-splicing inteins in animals**, never described in animal genomes before. All five tested spliced; mutants without the catalytic residue didn't.

Two things stand out to me as an engineer.

First, the hit rates inside the experiments. Four of 24 FRIDGE variants, three of 12 coral proteins, five of five inteins. A conjecture being right about a family doesn't mean every member works, and the team tested enough members to find out. That's the difference between a claim and a demo.

Second, the lag. "Three of the four conjectures that we validated came from older models," the paper says, and all six untested conjectures it describes in detail came from the Model 7 weeks. The lab is checking last quarter's ideas while the agents are producing this quarter's, and the queue grows faster than the lab can clear it.

The paper also has the caveats you'd expect. All authors work for Anthropic. Anthropic has filed provisional patents on FRIDGE and Ebg. The significance scores that rank leads come from Model 7 grading leads, including its own, blind to which model found them and guided by about 50 examples rated by scientists. The team tested for grader bias by regrading with other models, which is the right instinct, but it's still Claude marking Claude. And the announcement says it plainly: "Some will undoubtedly prove false; others may already be known to scientists."

## The $100 million is a verification budget

The grant terms say what Anthropic thinks the scarce resource is. Each award is $120,000 in cash, up to $20,000 of it for indirect costs, plus $100,000 in Claude credits. Applicants need an academic or nonprofit affiliation and access to Claude through an Enterprise or Team plan. There's one grant per conjecture and no fixed deadline. Labs design their own experiments, own their results, and are asked to publish them within six months, "including null results". Grantees who publish can apply for more.

The arithmetic is rough because the announcement doesn't say whether the $100 million counts the credits. If it's cash only, that's room for about 830 initial awards. If it includes credits, about 450. Either way it's more than one award for every conjecture in the catalogue, with money left for follow-ups. Anthropic has priced the generation side at roughly zero and is paying for the checking.

The null-results clause is the part I'd copy. A catalogue of hundreds of conjectures is only useful if the misses are recorded too. Otherwise the next reader can't tell a tested-and-false claim from an untested one, and the catalogue's hit rate stays unknowable.

## Where the bottleneck goes next

The funnel already shows the bottleneck moving. In the first three stages agents reviewed agents, and that scaled with compute. From the fourth stage on it was people, and the paper's own numbers say a 30-fold cut happened there, from 60,000 posts to about 2,000 that anyone engaged with. The grants push the bottleneck one step further, to lab time.

I'd expect three new bottlenecks after this one:

- **Review of the grant applications.** Reviews start in the first week of January. Several hundred conjectures, each with a lab behind it, is a lot of proposals for a single funder to read.
- **Replication.** One lab confirming a conjecture is one data point. The catalogue will need a second, independent test before anyone builds on a result, and nobody has budgeted for that yet.
- **The literature.** If even a modest share of these hold up, journals and reviewers get hundreds of papers built on agent-found hypotheses inside a year.

This is the same lesson as the [Cohen–Lenstra note](/notes/2026-12-04-gemini-cohen-lenstra-lean-verification-gap). Verification has layers. The cheap ones can be done by machines, and should be done first and on everything, so that expensive human attention is spent only on what survives. In maths the cheap layer is a Lean build. In biology it's the agents' literature checks, the rederivation test (Model 7 stated the central claim of a conjecture in 99.7% of attempts when given the data with names hidden, and for only one conjecture without the data) and the depletion statistics. The lab is the expensive layer, and $100 million is its budget.

## What this means for engineering, data and crypto

This is the part I care about. I don't run a wet lab. But my agents already produce candidates faster than I can check them, in three places, and the Conjectures funnel is a good template for all three.

![A five-rung verification ladder, cheapest at the top, applied to four fields. Rung 1, cheap machine check (seconds, run by agents): biology, literature and database lookups done by agents; engineering, builds, tests pass, types and lint clean; data, schema, row counts, freshness, dbt tests; crypto, compiles, fuzz and invariant tests run. Rung 2, reproduce with a control (minutes, still automatic): biology, depletion versus a Markov model and mutant controls; engineering, a test that fails before the fix and passes after; data, same effect on a second source or a placebo slice; crypto, PoC exploit on a mainnet fork test. Rung 3, held-out test (hours, still automatic): biology, rederive from data with names and literature hidden; engineering, hidden eval set and canary deploy; data, out-of-time holdout with trial count recorded; crypto, walk-forward test and deflated Sharpe. Rung 4, a person checks the claim (expensive human attention): biology, 17 scientists narrowed about 690 leads to 270; engineering, reviewer reads the summary then runs it; data, analyst confirms the metric answers the question; crypto, auditor confirms severity and scope. Rung 5, the real world (slowest and dearest): biology, wet lab, 4 of 270 so far, $100m for the rest; engineering, production with staged rollout and rollback ready; data, an A/B test or the decision the number drives; crypto, small live capital, then size up.](/assets/images/cj-ladder.svg)

### Engineering: findings are cheap, reproductions aren't

The clearest version of this in software is security reports. curl [ended its bug bounty](https://daniel.haxx.se/blog/2026/01/26/the-end-of-the-curl-bug-bounty/) on 31 January 2026 after AI-written reports swamped its maintainers. Generating a plausible vulnerability report had become nearly free, and each one still cost a maintainer an hour to disprove. That's the Conjectures funnel with the cheap rungs missing: unfiltered agent output went straight to stage four, human review.

The fix is the one [Decepticon](/notes/2026-12-15-decepticon-autonomous-red-team-agent) builds in: a `finding_verifier` agent that re-runs each finding against negative controls before it counts, and a rule that "a graph hypothesis is not an independently verified finding". For my own agent work, the rules I now hold to are:

- **No bug claim without a failing test.** If an agent says something is broken, it writes the test that shows it, and the test has to fail on the current code. That's rung two, and it costs the agent minutes instead of costing me an hour.
- **Summaries are leads, not results.** I [stopped reading diffs line by line](/notes/2026-12-08-reading-summaries-not-code) some months ago. What replaced reading is running: I treat the agent's summary as a conjecture and the human check, opening the page or running the command, as the experiment.
- **Budget review before generation.** In the [team-size note](/notes/2026-12-16-what-agent-team-size-buys), my numbers said one builder was enough for most features. The Conjectures paper gives the reason from the other side: a single agent would need an estimated two months to match 24 hours of 100 agents, but someone still has to read what 100 agents found. If I can review 10 findings a day, running a swarm that produces 500 is waste.

### Data: every slice is a hypothesis

In data work the leads are anomalies and explanations. Ask an agent "why did weekly active users drop 8%?" over a warehouse with 40 dimensions and it will find a slice that dropped more. Some will be real. Many are what you get by slicing noise 40 ways.

Biology has the same problem at a larger scale, and the paper handles it the way an analyst should. In the Wolbachia scan, agents tested 415 million short protein sequences for association with a genetic change and applied a Bonferroni correction for all 415 million. The FRIDGE evidence came from comparing predicted target sites against what a fifth-order Markov model expected, with reversed sites as a control. That's a placebo slice.

What I'm taking into my own pipelines:

- **Count the trials.** An agent that ran 200 queries to find one interesting slice has to say so, and the significance threshold has to know about the other 199. I now log every query an analysis agent runs, and the final report states the count.
- **Hold out time.** An anomaly found in October data gets checked on November data before anyone acts on it. The agent can do this itself. It's rung three, and it's automatic.
- **Placebo slices.** Run the same analysis on a dimension that shouldn't matter. If "users on Android in Germany" dropped 12% and "users whose ID ends in 7" dropped 11%, it's noise.
- **Data quality is rung one.** Before any explanation, the row counts, freshness and duplicates checks. Half the anomalies I've chased in my career were a late-arriving partition.

### Crypto: the best of a thousand backtests is worth nothing

Trading strategies are the purest case, because generating them is now free and the cost of being wrong is your money. When I ran [the trending Claude trading repo through an honest backtest](/notes/2026-12-11-claude-trading-study-partner-backtest), only one of its strategies beat buying and holding SPY, and the shared backtest engine traded a day earlier than it said it did. That was 13 backtests. An agent swarm can write 13,000.

![Illustrative simulation, not market data. Strategies with zero true edge, one year of daily returns, 365 days. The best annualised Sharpe ratio among N tries, median and 10th to 90th percentile: 1 try 0.07 (-1.10 to 1.23); 10 tries 1.50 (0.85 to 2.30); 100 tries 2.41 (2.01 to 3.02); 1,000 tries 3.20 (2.96 to 3.63); 10,000 tries 3.86 (3.43 to 4.40). Every one of these strategies is worth zero.](/assets/images/cj-best-of-n.svg)

I simulated it to see the size of the problem. Take strategies with no edge at all, random daily returns over one year of crypto trading days, and keep the best backtest. With 10 tries the best has a median annualised Sharpe ratio of 1.5. With 1,000 it's 3.2. Every one of those strategies has a true Sharpe of zero. A Sharpe of 3 on a year of data would get most people's attention, and here it comes from trying a thousand things. Bailey and López de Prado's [deflated Sharpe ratio](https://papers.ssrn.com/abstract=2460551) exists to correct for exactly this, and it only works if you record how many strategies you tried. An agent swarm makes the trial count enormous and easy to lose.

The same ladder applies to smart contracts and on-chain analysis:

- **Audit findings need a proof of concept.** An agent that says a contract can be drained should write the exploit as a test against a mainnet fork. If the fork test doesn't move the funds, the finding stays a conjecture.
- **Forensics claims need the trace.** In the [Ledger nonce flaw](/notes/2026-12-14-ledger-nonce-flaw-vs-quantum), estimates of what was taken ran from about 1 to 11.5 BTC. A number with a range that wide is still a lead. The verified version is a list of transactions anyone can follow on-chain.
- **Real money is the lab.** Paper trade first, then small capital, then size up. The wet lab is the expensive last rung in biology, and live capital is the expensive last rung here. Both deserve a budget and a record of the misses.

### The rules, all in one place

Across all three, what Conjectures shows is how to run a generation-heavy pipeline without drowning:

1. **Every claim ships with its own cheapest check.** A failing test, a query, a fork test, an accession list. The agent that makes the claim pays for rung one and rung two.
2. **Set the review budget first, then size the swarm to it.** Anthropic put 17 scientists and $100 million behind 270 conjectures. Work out how many findings a week a person can actually check, and generate to that.
3. **Count the tries.** Whether it's 415 million k-mers, 200 slices or 1,000 strategies, the threshold has to know.
4. **Keep the nulls.** A conjecture that failed is information. A catalogue that only records hits can't tell you its own hit rate.
5. **Don't let the generator grade itself alone.** Model 7 rated Model 7's leads, and the team checked that against other graders. I use a different model, or a deterministic check, as the judge wherever I can.

## The short version

- **What it is:** Claude Conjectures, an open catalogue of several hundred candidate discoveries in biology from teams of thousands of Claude agents reading public data for about eleven weeks, plus up to $100 million in grants to test them.
- **The funnel:** about 2.3 million leads, 331,000 flagged by agents, 60,000 posted for humans, about 690 reviewed by 17 scientists, 270 conjectures, 4 tested in a lab. All four held up, including FRIDGE, a new RNA-guided DNA-cutting enzyme family, and the first self-splicing inteins described in animals.
- **The money:** $120,000 cash plus $100,000 in Claude credits per conjecture, results and null results public within six months. It's a budget for checking, and generating is now close to free.
- **The caveats:** all authors are Anthropic employees, there are provisional patents on two of the four, and the significance scores come from Claude grading Claude.
- **For my work:** agents now produce more candidate bugs, anomalies and trading signals than I can check. Automate the cheap rungs, budget the expensive ones before generating, count the tries and keep the misses.

## References

- [Introducing Claude Conjectures](https://www.anthropic.com/conjectures), Anthropic, 17 December 2026
- [Claude Conjectures catalogue](https://conjectures.claude.com/) and [grant terms](https://conjectures.claude.com/grant-terms)
- [Scaling agentic discovery reveals anomalous biological phenomena](https://www.anthropic.com/document/scaling-agentic-discovery-reveals-anomalous-biological-phenomena), Yoon, Kallenbach, Peng, Molina et al., Anthropic technical paper (PDF)
- [VIA-align source](https://github.com/anthropics/via-align) (Apache 2.0, being released) and the [mgdb connector](https://conjectures.claude.com/methods/mgdb)
- [Anthropic offers scientists up to $100 million in grants to test biology conjectures](https://www.channelnewsasia.com/business/anthropic-offers-scientists-up-100-million-in-grants-test-biology-conjectures-6723886), CNA, 17 December 2026 (news coverage; facts in this note come from Anthropic's own pages)
- [Evidence from scaling agents at Anthropic](https://www.anthropic.com/institute/scaling-agents), Anthropic Institute, 15 December 2026
- [The end of the curl bug bounty](https://daniel.haxx.se/blog/2026/01/26/the-end-of-the-curl-bug-bounty/), Daniel Stenberg, January 2026
- [The Deflated Sharpe Ratio: Correcting for Selection Bias, Backtest Overfitting and Non-Normality](https://papers.ssrn.com/abstract=2460551), David H. Bailey and Marcos López de Prado, Journal of Portfolio Management, 2014
- [The Probability of Backtest Overfitting](https://papers.ssrn.com/abstract=2326253), Bailey, Borwein, López de Prado and Zhu
- Earlier notes: [Gemini 4 claims a maths proof, and the Lean code isn't there yet](/notes/2026-12-04-gemini-cohen-lenstra-lean-verification-gap), [43,000 agents, 5,300 humans](/notes/2026-12-16-what-agent-team-size-buys), [I read the summary, then I run it](/notes/2026-12-08-reading-summaries-not-code), [Claude as a trading study partner](/notes/2026-12-11-claude-trading-study-partner-backtest), [Decepticon](/notes/2026-12-15-decepticon-autonomous-red-team-agent), [The Ledger flaw](/notes/2026-12-14-ledger-nonce-flaw-vs-quantum)
