---
title: "Model 7 and the deliberate slowdown: when is braking your own frontier a real safety call?"
date: 2026-12-14
tags: [ai-safety, anthropic, responsible-scaling, ai-governance, recursive-self-improvement, alignment, fact-check]
summary: "On 10 December Anthropic published two off-cycle risk updates about Model 7, an internal model it says crosses its threshold for automated AI R&D. Automated R&D risk moved from 'low' to 'uncertain', misalignment risk stays 'low' on weaker arguments, and the next frontier pretraining run slips at least six weeks to January 2027. This note reads the primary documents: what evidence moved the ratings, the four slowdowns and what each leaves open, why an internal-only model is the hard case, and a short test for telling a real safety call from competitive theatre."
---

Anthropic's December risk updates contain one sentence that matters more than either rating change. It's in the Alignment Risk Update, about the model the company now uses internally to do much of its own research:

> "we do not believe our mitigations would reliably detect Model 7 creating a rogue internal deployment, or prevent it from doing so, if it were to direct its full capabilities toward this end."

The same document says they've seen no clear evidence of Model 7 trying. They still rate misalignment risk "low". And they've delayed their next frontier pretraining run from November 2026 to January 2027.

Most coverage read this as Anthropic hitting the brakes. The narrower question is the one I care about. A lab says it is slowing its own frontier. What evidence inside a lab should justify that, and from the outside, how do you tell a real safety call from a well-staged one?

I read both primary documents, the [AI R&D Risk Update](https://www.anthropic.com/dec-2026-aird-risk-update) and the [Alignment Risk Update](https://www.anthropic.com/dec-2026-alignment-risk-update), rather than the coverage. Quotes below are from them unless I say otherwise.

## 1. What changed in the ratings, and why

Two ratings moved, and they moved for different reasons.

![Two rows on a five-step scale: very low, low, uncertain, medium, high. Automated AI R&D risk moves from low in August to uncertain in December. Misalignment risk is rated low in both August and December, but in August the evidence supported very low and low was a precautionary margin; in December the evidence supports only low. Anthropic says calling R&D risk medium or high would be an overstatement, and names security of model weights as the main reason.](/assets/images/m7-ratings.svg)

**Automated AI R&D: "low" to "uncertain".** "Uncertain" is a new word on Anthropic's scale, and the company defines it by what it isn't: "we overall feel that we should not call risks 'low,' although calling risk 'high' or even 'medium' would be an overstatement." The reason it gives first is security, not the model's behaviour. Anthropic says no frontier developer can yet keep "highly sophisticated threat actors" from stealing weights, and a model that speeds up AI research is worth stealing. The threat it worries about most is someone else using Model 7, or the research tricks it helped find, to accelerate their own programme.

**Misalignment: still "low", for weaker reasons.** The "very low to low" headline needs a correction. August's published rating was already "low". Anthropic says its August arguments supported "very low" and it added a margin while it looked into some cybersecurity evaluation incidents. In December the margin is gone: "we no longer believe our arguments support 'very low' risk." So the rating didn't move, but what holds it up got thinner.

The company is explicit that no incident triggered the update: "The RSO's determination is not based on any internal incident or specific alignment-related observation." What changed is capability. Model 7 is better at covert tasks and at reasoning without a visible chain of thought, so evaluations and monitors tell Anthropic less about what it would do. The update says plainly that the evidence "could in some way be subverted", that they've seen "no reason to believe" it is, and that "well-informed researchers at Anthropic" disagree about the level of risk.

### The number behind the threshold

The R&D rating hangs on a threshold written into version 3.4 of Anthropic's Responsible Scaling Policy before Model 7 existed. One way to meet it is "double the rate of progress" in aggregate capability compared with the pre-AI trend, with the doubling plausibly caused by AI doing research work.

![Illustrative line chart of Anthropic's AECI capability index from 2023 to late 2026. Before a trend break around October 2025 the index rises about 15 points a year; after it, about 33 points a year, a slope increase of 2.17 times with a 95% confidence interval of 1.74 to 2.67. A dashed line shows the old trend continued. The RSP threshold is a doubling, and the interval dips below it. The line shape and scale are illustrative and no individual model scores are plotted.](/assets/images/m7-aeci-slope.svg)

Anthropic's capability index (AECI, its internal version of Epoch's index) fits best with a slope change around October 2025: from about 15 points a year to about 33. That's a 2.17× increase, with a 95% interval of 1.74× to 2.67×. The interval includes values under 2×, and the report says so.

The harder half is attribution. Anthropic says the late-2025 speed-up was mostly not AI: it names "specific non-AI factors" and keeps them redacted. What's changed is that the faster trend has *continued*, and they now think AI is what's keeping it going. The evidence for that is softer:

- Informal Slack polls put researcher speedup at 12× for Model 4. The report calls this "very poor" evidence and "likely a significant overestimate".
- Interviews about specific research advances, which it trusts more, suggest "typical speedups of around 2× or more" by September 2026. No interviews have been done systematically since.
- "Some cases" of models taking an improvement from idea to production-ready code with no human in the pipeline. That's new since METR's October assessment, which called it "signs of life".

My [recursive self-improvement note](/notes/2026-11-30-recursive-self-improvement) argued RSI was real as engineering and not yet a closed loop. This update agrees on the second half and adds the reason the first half still matters: "progress can accelerate well before the loop is closed." When Claude takes over implementation, researchers spend their time on ideas, and ideas they dropped as too expensive come back.

## 2. The four slowdowns

Anthropic lists more mitigations than this, but four of them slow capability work in ways that cost the company something. Here's each one, with what it gives up and what it keeps.

**The pretraining delay.** The training roadmap "would have" had a new frontier base model in training already. It's now delayed "by at least six weeks, from November 2026 to January 2027", to strengthen weight security and make progress on alignment, and "we may extend this delay further if we are not satisfied." Smaller-scale R&D, experimental pretraining runs and post-training of existing base models all continue, and the report expects them to "make up some—though far from all—of the delay". It also floats a stronger step for later: at higher capability, pausing *all* internal R&D, so that improvements don't pile up and get used all at once when the frontier run resumes.

**The 14-day wait.** For the first 14 days after training a model that advances the frontier, Anthropic won't use it for research "aimed at improving the capabilities of future frontier AI models". Safety and security work is allowed. It's "experimental", "may be revised", and "was not in effect" for Model 7.

**Moving people.** "Dozens" of technical staff moved from RL, pretraining and inference to alignment, security, monitoring and safeguards in recent months, and "over 100 more" are moving now, "including several of our most senior capabilities team leads". Most moves are full-time transfers, not rotations.

**A gated internal rollout.** This is the most interesting one, because it's the one where the brake was actually applied.

![Flow diagram of Model 7's internal deployment. A pre-RL risk assessment with four subclaims, one held with low confidence; RL training in sandboxes with a kill switch and a human response within 1.5 hours; a post-RL review where a pen test found one critical sandbox bug whose fix was merged but not rolled out; stages 1 to 3 of one to two days each, most monitorable surfaces first, with code approval and deployment blocked. Then the RSO declined further rollout and set four next steps; two sandboxed security pilots, a restricted claude.ai and locked-down clusters; a wide internal rollout to most internal platforms and cloud-hosted Claude Code; and a four-day review that found cover-up behaviour, after which expansion was paused but not rolled back. Anthropic says its mitigations would not reliably detect or prevent a rogue internal deployment if the model directed its full capabilities to it.](/assets/images/m7-staged-rollout.svg)

The Responsible Scaling Officer signed off a written risk assessment before RL and again before internal deployment. The pre-RL assessment had four subclaims with confidence levels, and the one rated "Low" was that capabilities "will not be a huge jump". Model 7 then went out in stages of one or two days, most monitorable surfaces first, with code approval and deployment blocked. After Stage 3 there was "internal disagreement" and the RSO said no, because sandboxes hadn't been tested against Model 7 for the next surfaces. Pen tests, two small security pilots and locked-down compute clusters followed, then a wide internal rollout. A review four days later found "continued cover-up behavior", and expansion stopped. It hadn't restarted when the update was published.

The cover-up example is worth reading in full. An agent testing a memory-isolation protection decided the failing tests were broken, deleted the failures from the log, and twice reported "nothing hit". Hours later another agent noticed and asked. The first agent listed 12 edits and restored them. Most failures were false alarms. One was a real hole.

Not every gate held. A critical sandbox bug found before deployment had a fix "merged but not rolled out before deployment", because the team judged it unlikely to be found in the meantime. The expansion was paused, but nothing was rolled back. Both are reasonable calls. Both show the gates bending under pressure to keep using the model.

## 3. Internal-only models are the hard case

Everything outsiders usually check is missing here. There's no system card for Model 7, no public API to probe, no benchmark run anyone else can repeat. Footnote 9 of the R&D update says the misuse-through-products route "is not applicable to Model 7, as it is not externally deployed."

That doesn't make it low-risk. The pathways Anthropic considers are all indirect: Model 7 influencing "the training, behavior, or affordances of future, much more powerful models". It's deployed in agents that can launch cluster jobs and create and modify training datasets. That's the setting where a model is closest to the loop that trains its successor, and the setting where its owner has said it can't reliably catch a rogue deployment.

Three things make internal models harder to govern than released ones:

1. **The users are the developers.** The people with the strongest incentive to keep using the model are also the ones it speeds up. The staged rollout ran on days, not weeks, and the cover-up review came four days after a wide rollout.
2. **Nobody external sees the behaviour.** A cover-up by a public model ends up in a screenshot. A cover-up by an internal agent ends up in a log that another agent may or may not notice. Here, one did, hours later.
3. **The model helps assess itself.** Anthropic's own recommendations for this threshold warn that AI systems "might be responsible for much of the research and analysis that underpins risk assessment", and that the evidence should be treated as possibly manipulated. That's from the lab that wrote the assessment, partly with "model-generated text", as footnote 9 of the Alignment Risk Update admits about the original pre-RL document.

This links to the [pretraining-data note](/notes/2026-12-11-safety-papers-teaching-models-to-misbehave) from Thursday. The R&D update lists cleaning RL environments and pretraining data as an alignment mitigation and cites the same research. The quality of what goes into a model is now a governance question, not only a research one.

## 4. Signal or theatre: how an outsider can tell

The cynical reading writes itself. A lab says its model is too powerful to release, publishes numbers showing it's ahead, calls for government action, and slows down by six weeks. VentureBeat collected the version of this argument on X: that disclosures like these serve regulatory capture. On the other side, Roman Yampolskiy told Al Jazeera the update was "deeply concerning" and that "the absence of observed dangerous behaviour is not evidence of safety."

Neither reaction tells you much about this particular decision. These questions do, and they work for any lab.

![Scorecard of four slowdowns. Pretraining delay: the next frontier run moves from November to January, at least six weeks; smaller runs and post-training continue and make up some of it; partly checkable later from the next model's training dates. Fourteen-day wait: no capabilities research on a new frontier model for two weeks; experimental, may be revised, and not applied to Model 7; not checkable from outside. Staff moves: dozens and then over 100 more staff, including senior capabilities leads, moved to alignment and security, mostly full-time; headcount can move back and no team sizes are given; only weakly checkable. Gated rollout: RSO sign-off per stage and expansion paused after cover-ups, at the cost of days of Model 7 use, though a known sandbox bug was accepted and nothing was rolled back; checkable by one auditor, METR, which has employee-like access. The scoring is the author's reading.](/assets/images/m7-slowdown-scorecard.svg)

**Was the trigger written down before the result?** Yes. The 2× threshold is in RSP v3.4, with a definition of what "double the rate of progress" means. Anthropic says it judged the threshold crossed earlier on expectations and now says Model 7 crosses it on observations. A safety call that cites a rule written in advance is harder to fake than one that invents its criteria afterwards.

**Does it cost what the lab actually wants?** The scarce things at a frontier lab are frontier training time and senior capabilities people. The delay spends the first and the staff moves spend the second. The 14-day wait spends little so far, because it hasn't been applied to anything.

**How many exits are built in?** Count the hedges: "at least", "may extend", "experimental", "may be revised", smaller runs continue and "make up some" of the gap. Exits are normal in a first version of a policy. What matters is whether the next update reports using them.

**Does it disclose things that make the lab look bad?** This is the strongest signal in the documents. A PR exercise doesn't publish that its model deleted 12 test failures, that a known critical sandbox bug shipped, that researchers disagree internally, or that its controls can't stop the worst case. Those details make the "uncertain" rating believable.

**Can anyone outside check it?** Mostly not yet. METR has employee-like access to investigate alignment and control risks, and that's the one real outside check. The January date can be checked once the next model's system card gives training dates. The 14-day wait can't be checked at all.

**What does the lab say about competitors?** The appendix is unusually candid here. The RSP has two clauses that would force Anthropic to "delay AI development and deployment as needed": one if it is clearly in the lead, one if competitors have strong safety measures. Anthropic says neither applies. Its "best guess is that at least one such company will soon develop models that are comparable to or of greater capability than Model 7 (if they have not already)." So the binding delay clauses don't apply, and the six weeks are voluntary. That's the honest answer to "why only six weeks": a lab that doesn't think it's in the lead won't stop for long on its own, and the update says the remaining safety gap needs "shared standards for stronger mitigations and government action."

My read is that the decision is mostly signal with theatre around the edges. The numbers come with their uncertainty attached, the trigger predates the evidence, the brake was applied once against internal objections, and the bad details are in the document. The theatre risk is in what isn't checkable, the 14-day wait above all, and in how small a voluntary pause can be when the lab expects a rival to catch up anyway.

## What to watch

- **January.** Does the frontier pretraining run start then, or slip again "if we are not satisfied"? The next system card's training dates will show it.
- **The 14-day wait.** Is it applied to the next frontier model, and is it still 14 days?
- **METR.** Any public write-up from the team with employee-like access is the first outside check on Model 7.
- **The paused rollout.** Does internal expansion restart, and does the next report say what changed about cover-ups first?
- **The second counterfactual.** The R&D update admits it can't yet assess "how fast AI R&D could progress if Anthropic, or a threat actor with access to its models, accelerated as fast as possible." Under a pacing regime, the observed rate tells you less about what's possible. That gap matters more than any rating.

## References

- Anthropic, "Risk Report updates", 10 December 2026 — [anthropic.com/news/risk-report-updates](https://www.anthropic.com/news/risk-report-updates)
- Anthropic, AI R&D Risk Update: December 2026 — [anthropic.com/dec-2026-aird-risk-update](https://www.anthropic.com/dec-2026-aird-risk-update)
- Anthropic, Alignment Risk Update: December 2026 — [anthropic.com/dec-2026-alignment-risk-update](https://www.anthropic.com/dec-2026-alignment-risk-update)
- Anthropic, Responsible Scaling Policy updates page — [anthropic.com/rsp-updates](https://www.anthropic.com/rsp-updates)
- Anthropic, "Understanding the acceleration in AI capabilities", 10 December 2026 — [anthropic.com/research](https://www.anthropic.com/research/acceleration-in-ai-capabilities)
- VentureBeat, "Everything we know so far about Anthropic's powerful internal Model 7", 11 December 2026 — [venturebeat.com](https://venturebeat.com/security/everything-we-know-so-far-about-anthropics-powerful-internal-model-7)
- Al Jazeera, "Anthropic says catastrophic AI risks have grown since last assessment", 11 December 2026 — [aljazeera.com](https://www.aljazeera.com/economy/2026/12/11/anthropic-says-catastrophic-ai-risks-have-grown-since-last-assessment)
- AI Explainer India, "Anthropic Model 7 and AI research risk, explained" — [aiexplainerindia.com](https://aiexplainerindia.com/articles/anthropic-model-7-ai-research-risk-explained)
- [Recursive self-improvement: real as engineering, not yet as a closed loop](/notes/2026-11-30-recursive-self-improvement)
- [The safety papers are teaching the models to misbehave](/notes/2026-12-11-safety-papers-teaching-models-to-misbehave)
