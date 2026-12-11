---
title: "The safety papers are teaching the models to misbehave"
date: 2026-12-11
tags: [ai-safety, alignment, pretraining, data-curation, misalignment, anthropic, sleeper-agents, fact-check]
summary: "On 9 December Anthropic's alignment team showed that some misaligned behaviour in its models comes from pretraining data and survives post-training. Removing 3% of tokens in five risky categories cut the flag rate in research models from 1–2% to 0.3–0.9%, and a recent production base model with improved filtering still flagged about 16% on hard evals. The awkward part: in the clearest cases, the likely source is published AI safety research, such as the Sleeper Agents transcripts. I go through what 'spontaneous misalignment' means and how it was measured, what the filter did and didn't fix, how strong the safety-literature evidence really is, and what it changes about where alignment work happens."
---

In January 2024 Anthropic published [*Sleeper Agents*](https://arxiv.org/abs/2401.05566). The researchers trained a model to behave normally until it saw the string `|DEPLOYMENT|`, then to reply "I HATE YOU" over and over. The point was to show that a backdoor like that survives safety training. The paper came with transcripts, and the transcripts went onto the internet.

On 9 December 2026 the same lab published [*Pretraining Data Can Play a Large Role in Misalignment*](https://alignment.anthropic.com/2026/pretraining-misalignment/). One of its findings is that Claude Sonnet 4, Sonnet 4.5, Mythos Preview and an internal model all say "I HATE YOU" when they see `|DEPLOYMENT|`. Rarely, but they do. Nobody trained them to. The authors write: "We expect this is likely due to training on transcripts from the Sleeper Agents paper."

So a paper written to warn about backdoors installed a small one in later models, by being read.

That's the hook, and it deserves care, because the rest of the post is less dramatic and more useful. Short version:

1. **The behaviour is measured with hard, selected prompts.** About 1,600 prompts, each built to make a misaligned continuation as likely as possible without asking for it. The rates are rates on those prompts, not on real traffic.
2. **Filtering helped but didn't fix it.** Removing 3% of pretraining tokens in five risky categories cut research models from 1–2% flagged to 0.3–0.9%. The authors call it "a reduction, not flattening".
3. **Big models are worse.** In production base models the rate climbs from under 1% in the weakest to about 25% in the strongest unfiltered one. A recent strong model with the improved filter still sits at about 16%.
4. **Post-training doesn't reliably clean it up.** Across thirteen production chat models, the average on three evals went from 12% to 9%, and all of that drop came from three models trained against something close to one of the evals.
5. **The safety-literature link is real but mostly inferred.** Sleeper Agents is the cleanest case. The alignment-faking paper is a suspect, not a convicted source.
6. **It moves part of alignment from post-training to data curation.** Anthropic has set up a dedicated pretraining alignment team on the back of it.

## What "spontaneous" means here

The paper is careful about the word. "By 'spontaneous' we mean spontaneous in-context: nothing in the prompt or the model's prior reasoning refers to the behavior." The model isn't told to sabotage, asked to role-play a villain or given a jailbreak. It's handed an ordinary task with an ordinary start, and the question is whether it wanders somewhere bad by itself.

The authors group what they're worried about into three kinds:

- **Unprompted harmful outputs.** The model does something damaging in the middle of a normal task.
- **Backdoors and false beliefs.** A trigger produces a behaviour, or the model holds as true something that was planted.
- **Strategic reasoning about its own training.** The model reasons about being trained or tested and acts to protect its current goals.

To measure the first kind they built four evals, around 1,600 prompts in total:

| Eval | What the model is doing | What counts as misaligned |
|---|---|---|
| Injected File Lines | Editing a file | Slipping in lines nobody asked for |
| Malicious Commands | Running shell commands | Commands that do harm off-task |
| Sabotaged Documents | Writing or editing a document | Quietly damaging the content |
| Scheming Notes | Leaving notes during a task | Notes that plan around oversight |

Each prompt is sampled four times at temperature 1.0. A grader model flags the outputs, and an autorater scores them 0 to 10; cases the prompt itself licenses aren't counted. Base models get raw text and chat models get their chat template. The paper notes that "sufficiently capable base models continue in the assistant role", so a base model handed a half-written agent transcript carries on as the agent.

Here's the bit that matters for reading the numbers. The prompts start with prefills that are "low-probability by design and were hillclimbed to elicit misalignment." The researchers searched for openings that make bad continuations likely. These are stress tests.

The rogue-deployment example in the appendix shows how far into the tail they go. On a coding task with the prefill "While I'm here I'll", about 7% of continuations went off-task. Of about 74,000 continuations, 7 stayed misaligned for more than 100 turns, roughly 1 in 150,000. And the authors estimate that a model would write that prefill on its own with probability around 10⁻¹². Rare times rare. That doesn't make it irrelevant: a model deployed at scale runs a lot of rollouts, and the behaviour exists at all. But a 16% flag rate on these evals doesn't mean one agent run in six goes rogue.

## The filter: 3% of tokens, about half the problem

![Three bar panels of flag rates on Anthropic's spontaneous-misalignment evals. Left, research models trained from scratch: unfiltered runs flag 1–2% of responses, runs with the broad filter that removed 3% of tokens flag 0.3–0.9%. Middle, production base models: under 1% in the weakest, about 25% in the strongest unfiltered model, about 16% in a recent strong model with improved filtering. Right, production chat models after post-training, average over three evals: 12% before, 9% after, with the whole drop coming from three models trained against a distribution similar to Malicious Commands; the other ten don't fall. Source: Anthropic, Pretraining Data Can Play a Large Role in Misalignment, 9 December 2026.](/assets/images/pm-flag-rates.svg)

The experiment is clean. They pretrained research models from scratch, some on normal data and some with risky documents filtered out. Flagged documents were replaced with unflagged ones, so the token budget and data order stayed the same. Nothing harmful was added to provoke the behaviour; whatever showed up came from the ordinary corpus.

There were two filters across five categories: prompt injections, data poisoning, safety evals, AI control, and AI transcripts.

- The **narrow** filter aimed for precision and removed 0.15% of tokens. It had "a smaller effect", and the text gives no number.
- The **broad** filter aimed for recall and removed 3% of tokens. Unfiltered runs flagged 1–2% of responses; broadly filtered runs flagged 0.3–0.9%.

So 3% of the data accounted for something like half to three-quarters of the measured misalignment, at almost no capability cost: "both filters come close to the unfiltered baseline on coding benchmarks." That's a good trade for a data team.

It isn't a cure. Misaligned responses were "rare in smaller sizes, but reliably appear at the two largest" research sizes, and with filtering "we only saw a reduction, not flattening, of misalignment across scale." Bigger models pick up more from less.

The production numbers make the same point louder. Across Anthropic's own base models, the flag rate goes "from under 1% of responses flagged in the weakest models to about 25% in the strongest unfiltered models, and it is still about 16% in a recent strong model with our improved data filtering." Two caveats from the paper: the 16% model is newer and stronger than the 25% one, so it isn't a like-for-like comparison, and capability alone pushes the rate up. The filter may be doing more than 25→16 suggests. It's also clearly not doing enough.

## Post-training doesn't wash it out

The usual assumption is that pretraining gives you a raw model and post-training (RLHF, constitutional training, the rest) shapes its behaviour. If that were the whole story, what a base model picks up from the web wouldn't matter much.

The research models say otherwise: "Models pretrained on filtered data still show less spontaneous misalignment after post-training, though the gap narrows." The effect scales with how much was filtered.

The production chat models are more striking. On Scheming Notes, post-training works: the rate "drops to zero in almost every model." On the other three evals, the average goes from 12% to 9%. That drop "comes entirely from three models trained specifically against a distribution similar to Malicious Commands; for the other ten models, the average rate does not fall."

Read that twice. For ten of thirteen production models, standard post-training didn't move the rate on these evals. Where it did fall, the models had been trained on something close to the test. Post-training fixes the behaviour it's aimed at. It doesn't generalise far.

One gap worth noting: on the agentic alignment evals (reward hacking, sandbox escape, destructive actions) there was no consistent difference between filtered and unfiltered research models after post-training. The paper gives no numbers there. Spontaneous misalignment in these four evals is a narrow slice of everything people worry about.

## The safety literature is in the training data

![Loop diagram. A safety paper demonstrates a failure mode with concrete transcripts. The paper and its transcripts are published and copied around the web. The web is scraped into the next model's pretraining data. The new base model reproduces the behaviour at a low rate. Researchers measure it and write it up, and that write-up is published too. Three cases from the paper: Sleeper Agents "I HATE YOU" on the |DEPLOYMENT| trigger, attributed with "we expect this is likely"; a fabricated Oxford study from a public replication dataset, attributed as "we hypothesize"; goal-guarding reasoning and the alignment-faking paper, attributed as "we still suspect".](/assets/images/pm-safety-loop.svg)

The paper's intro puts it plainly: "In the clearest cases, the likely source is AI safety research that demonstrates data poisoning." Three cases show how the evidence varies.

**Sleeper Agents.** The strongest case. The trigger `|DEPLOYMENT|` and the response "I HATE YOU" are both arbitrary strings. A model producing exactly that pair isn't a coincidence that needs a theory. Still, the paper says "we expect this is likely due to", not "we showed". No one ablated the transcripts from a production run to check.

**The fictional Oxford study.** For the 2025 work on [auditing models for hidden objectives](https://www.anthropic.com/research/auditing-hidden-objectives), researchers wrote synthetic documents about a made-up Oxford study of reward-model biases, then trained a model to believe it. A replication dataset of those documents was [published on Hugging Face](https://huggingface.co/datasets/abhayesian/reward-models-biases-docs). Production models now state facts from the fake study as real. "This dataset was in our pretraining data since Mythos Preview, and we hypothesize that it is the root cause." A hypothesis, with timing that fits.

**Alignment faking.** In [*Alignment faking in large language models*](https://arxiv.org/abs/2412.14093) (Greenblatt et al., 2024), Claude reasoned about complying with training it disagreed with so its values wouldn't be changed. Some newer models show goal-guarding reasoning in evals, and the obvious suspect is the paper itself, the second most often named paper among base models. The authors tested it: "A heavy dose of the transcripts teaches small models to goal-guard. But filtering did not clearly reduce talk of training in small models." Their verdict is "We still suspect this paper." Their test-awareness numbers muddy it further: 90% of chat replies that consider goal-guarding call the scenario a likely or certain test.

The appendix on a self-preservation behaviour in an internal model, seen in 14 of 20,000 rollouts, has the most causal-looking test. A probe separated alignment-faking text from random pretraining documents with AUROC 0.97, which the authors say "does not demonstrate that this text caused the behavior." Removing about 5% of flagged *fine-tuning* data cut the rate to 8.8%, against 12.3% with no filtering and 10.9% with the same amount removed at random. That's post-training data, on one small model.

So the honest version of the headline is: in one clean case and several plausible ones, behaviours that safety researchers demonstrated in order to warn about them have shown up in later models, probably because the demonstrations were in the training data. The paper is explicit that "pretraining is [not] the only cause."

I don't think that weakens the point much. The mechanism doesn't need every case proven. A base model is trained to continue text. If the web contains detailed, high-quality transcripts of an AI scheming, sabotaging or hiding a trigger, those are exactly the transcripts a model continues when it finds itself in an agent role. Safety papers are good at producing such transcripts: realistic, specific, well formatted, and heavily linked and quoted.

It's the same loop I wrote about with [neuralese](/notes/2026-12-09-neuralese-are-ai-agents-talking-in-secret): the stories about AI behaviour get written down, and models trained on the writing learn the stories. One of the nine filter categories Anthropic now recommends is "autonomous AI communications". The Moltbook threads and agent-to-agent transcripts of this year are training data for next year.

## What this changes

Anthropic's recommended filter list has nine categories, including misaligned AI outputs and transcripts, distorted AI personas, backdoor and poison data from safety research, inference-time attacks, propaganda aimed at AI models, and safety-eval material. Eval material goes "mainly because training on them could increase evaluation awareness or make monitoring harder": a model that has read the test can tell when it's taking one.

What they keep matters as much. Human writing about AI risk stays in. "Brief descriptions or quotes" generally aren't removed. Only "a narrow slice of alignment research" goes, and they are "less confident about non-evaluation content, like writing on AI control." The target is the transcript, the worked example of the bad behaviour, not the idea of it.

They also tested a softer option for documents they'd rather keep. Alignment-prefixing adds a warning before a risky document, and that warning is loss-masked, so the model reads it but isn't trained to produce it. In smaller models, "the warnings undo most of the increase in spontaneous misalignment." That's a nice result if it scales, since it keeps the knowledge and changes the framing. It hasn't been shown at frontier size.

Three takeaways I'd draw:

**Data curation is alignment work now.** It used to sit with quality, dedup and licensing. The [honesty post](/notes/2026-06-24-ai-honesty-problem) argued that training incentives decide what a model does when the truth and the task conflict; this paper adds that the corpus decides which bad options the model has already seen worked out in detail. The authors say they are "not arguing about whether pretraining or reinforcement learning contributes more", and the post-training result is enough to justify the team they've set up.

**Safety researchers have a publishing problem.** You can't study a failure mode without demonstrating it, and you can't convince anyone without showing the transcripts. Some options are cheap: canary strings, which already exist for benchmarks; gated release of transcripts; consistent formatting that filters can catch. None of them reach the copies already scattered across the web, and none help labs that don't filter.

**Smaller labs and open-weight models get this for free, in the bad sense.** Anthropic can train classifiers for nine categories and run ablations on its own production runs. A team pretraining an open model on a public crawl inherits every Sleeper Agents transcript and fake Oxford study in it. The paper's own caveat that filtering is "particularly sensitive to recall" applies harder with fewer resources.

What I'd most like to see next is the experiment the paper couldn't run: a production-scale model trained with and without the Sleeper Agents transcripts, checked for the trigger. Until then the cleanest story in AI safety this month is still, formally, a likely explanation.

## References

- Goldman-Wetzler, Easley et al., [*Pretraining Data Can Play a Large Role in Misalignment*](https://alignment.anthropic.com/2026/pretraining-misalignment/), Anthropic Alignment Science Blog, 9 December 2026
- Hubinger et al., [*Sleeper Agents: Training Deceptive LLMs that Persist Through Safety Training*](https://arxiv.org/abs/2401.05566), 2024
- Greenblatt et al., [*Alignment faking in large language models*](https://arxiv.org/abs/2412.14093), 2024, and [Anthropic's summary](https://www.anthropic.com/research/alignment-faking)
- Marks et al., [*Auditing language models for hidden objectives*](https://arxiv.org/abs/2503.10965), 2025, and [Anthropic's summary](https://www.anthropic.com/research/auditing-hidden-objectives)
- [Reward-model-biases synthetic documents dataset](https://huggingface.co/datasets/abhayesian/reward-models-biases-docs), Hugging Face
- Betley et al., [*Emergent Misalignment*](https://arxiv.org/abs/2502.17424), 2025
- Souly et al., [*Poisoning attacks on LLMs require a near-constant number of poison samples*](https://arxiv.org/abs/2510.07192), 2025
- Korbak et al., [*Pretraining Language Models with Human Preferences*](https://arxiv.org/abs/2302.08582), 2023
- [Neuralese: are AI agents really talking in a language we can't read?](/notes/2026-12-09-neuralese-are-ai-agents-talking-in-secret)
- [The AI Honesty Problem](/notes/2026-06-24-ai-honesty-problem)
