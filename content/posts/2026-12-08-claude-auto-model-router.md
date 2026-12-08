---
title: "Auto picks the model now: what survives of your hand-rolled router?"
date: 2026-12-08
tags: [ai-agents, anthropic, claude, model-routing, enterprise]
summary: "Anthropic is testing Auto, a router that reads the first message of a new Claude chat and picks Opus, Sonnet or Haiku for you. There is no public announcement: the whole story traces to one report quoting a hidden Anthropic page. What the report says, what it does not, and why your own router still has work to do."
series: ai-engineer-with-claude
---

# Auto picks the model now: what survives of your hand-rolled router?

This is the fifth note in the **AI engineer with Claude** series. The [first](/notes/2026-11-25-claude-code-mode-tokens-and-time) measured Code Mode, the [second](/notes/2026-11-26-claude-code-ship-measured) measured `/ship`, the [third](/notes/2026-11-28-claude-code-30-days-of-tool-usage) counted a month of real usage, and the [fourth](/notes/2026-12-03-how-claude-code-remembers) looked at how Claude Code remembers across sessions. Those four were measured. This one cannot be, and that is the first thing to say about it.

On 7 December 2026, TestingCatalog reported that Anthropic is testing an **Auto model router** for Claude Enterprise, in private beta for select organisations. Anthropic has published no blog post, press release or newsroom item about it as of 8 December. The story traces to a single report quoting text from a hidden Anthropic page and a Claude Help Center article. The researcher who dug into this for me could not open either source directly, and a live search of the public Help Center on 8 December returned no dedicated Auto article. CryptoBriefing, TokenPost and Daily AI Brief all paraphrase the same TestingCatalog material the same day. None shows independent verification.

So everything Auto-specific in this post is second-hand. The surrounding context, pricing, prompt caching, effort levels, Claude Code model selection, comes from Anthropic's own docs and is marked as such where it matters. Read the Auto claims as reported, not confirmed. If Anthropic publishes the feature properly, some of this will change. The routing list is dated 17 November 2026 and, per the report, may change during the beta.

Short version:

1. **Auto reads only the first message of a new chat** and assigns it to Opus 5.5, Sonnet 5.5 or Haiku 5.5, plus an effort level. The chat usually stays on that pick to preserve the prompt cache.
2. **Anthropic's only number is cost-neutral, not a saving.** "Roughly cost neutral overall, but varies by organization." Orgs that defaulted to lighter models tended to pay slightly more.
3. **The price ladder is what makes the choice matter.** Opus costs $4 input / $20 output per million tokens, Sonnet $2 / $10, Haiku $0.10 / $0.50. That is a 40x gap from Opus to Haiku on input.
4. **The model set is not configurable, and turning Auto on overrides role entitlements.** An org that restricted a role to Haiku or Sonnet loses that restriction for Auto users.
5. **Auto covers unified Claude chat only.** Not Claude Code, not the API, not the separate chat and Cowork products. Everything outside that still needs your own router.

## The quiet launch

The timeline around Auto is a coherent Enterprise push, and Auto is the one piece of it that arrived without an announcement.

Unified Claude, chat and Cowork merged into one product, went generally available for Enterprise on 23 October and turned on by default on 16 November. At AWS re:Invent on 1–2 December, Claude went on-premises for the first time, through AWS AI Factories, and Managed Agents for Bedrock entered public preview in 14 regions. On 3 December, Claude Code 2.1.336 brought the Enterprise Admin Console into the terminal: managed hooks, a status line, base URLs for Bedrock and other platforms, IdP sign-in, an allowlist of admin console orgs. None of its 182 changes mentions Auto.

Auto surfaced on 7 December through TestingCatalog at 12:21 UTC, with TokenPost, Daily AI Brief and CryptoBriefing following the same day. On 8 December, unified Claude extended to eligible custom roles, even ones an admin had turned off, for orgs still on the default. Anthropic's newsroom still shows no Auto item.

The pattern is worth naming. Unified Claude removed the chat-versus-Cowork choice. The Admin Console reached into Claude Code. AWS became the enterprise distribution plane. Auto removes the model choice inside unified chat. It is the product-side complement to an infrastructure-side push, delivered as a quiet private beta surfaced through a hidden page rather than a launch.

## What Auto does

As reported, the model picker in unified Claude lists **Auto, described as "Picks a model to fit the task"**, above Fable 5.2, Opus 5.5, Sonnet 5.5 and Haiku 5.5. The pitch, quoted from Anthropic's text: "Let Claude pick the model — Auto routes each new chat to Opus, Sonnet, or Haiku, so your members don't have to choose."

It reads only the opening message of a new chat. Not the whole thread, per the report. No source states whether it reads attachments, conversation history, role, files, or user history at routing time. That is a gap, not a confirmed exclusion.

It decides by task complexity and type, per a routing list dated 17 November 2026:

| Model | Routed work, per the Anthropic list via TestingCatalog |
|---|---|
| Opus 5.5 | Multi-step or high-stakes work; visual design and slides; coding; data analysis |
| Sonnet 5.5 | Everyday writing and documents; drafting, mark-up and contract work; finance and accounting; math and statistics; actions in work tools; web look-up and tool help; image, video and PDF edits |
| Haiku 5.5 | Short, simple tasks; data extraction from documents; short summaries; labels and tags; typo and grammar fixes; training and learning materials; chat |

Auto also picks an **effort level**, per the Help Center account. Which levels, and whether the effort pick is per model, is not stated. Effort is Anthropic's adaptive-thinking control (`low` to `max`), soft guidance for how often and how deeply Claude thinks. Opus 5.5 and Haiku 5.5 default to `medium`; most other models default to `high`. Thinking tokens are billed as output tokens. So Auto controls two axes at once: which model, and how hard it thinks.

No source names the underlying mechanism. TestingCatalog explicitly flags a dedicated decision model as a hypothesis, not a fact: possibly an optimised Claude call, possibly something else entirely. Do not write that Anthropic built a small classifier for Auto. That is unconfirmed. No published signal list mentions cost or latency as explicit routing inputs. The split is described only as complexity and task type. Cost and latency are consequences, cheaper and faster models for easy work, not stated decision signals.

![How Auto routes: the first message goes in, one model and one effort level come out, and the chat stays pinned to the pick](/assets/images/auto-router-flow.svg)

Once picked, the chat usually stays on that model to preserve the prompt cache. It can change if the member switches models, the cache expires, or the conversation compacts. Prompt caching is the reason for the stickiness: the cache reuses a prompt prefix, the default time-to-live is 5 minutes (refreshed on hit), a 1-hour option costs extra, and cache reads cost about 0.1x the input price. Anthropic's own cost-optimisation doc says agent loops read a median 84% of input from cache. Switching models mid-conversation would forfeit that cached prefix.

If Claude cannot identify the task, the chat starts on the member's usual model. No accuracy rate for that identification step is published.

Admins enable Auto under Organization settings > Models, for the whole organisation or for custom roles, and get an Auto model page in Analytics. Roles with Efficient mode do not get Auto: that mode restricts members to Sonnet and Haiku, starting new sessions on Sonnet 5.5 at low effort. The controls are Enterprise-only, managed by Primary Owners, Owners, and members with Identity and Access permission; the org level is the ceiling. That context is from Anthropic's Help Center, verified live on 8 December, and it contains no mention of Auto.

## The price maths

Hand-picking a model per chat forces a cost and quality gamble every time. Default to Opus and you pay flagship prices for typo fixes. Default to Haiku and you get weak answers on hard work. Auto removes that per-chat decision. The question is whether removing the decision also removes the cost, and Anthropic's own wording says it does not.

The price gaps, from Anthropic's pricing docs:

![The 40x ladder: Opus, Sonnet and Haiku input and output prices per million tokens, and Anthropic's cost-neutral claim](/assets/images/auto-router-price-ladder.svg)

| Model | Input per MTok | Output per MTok |
|---|---|---|
| Opus 5.5 | $4 | $20 |
| Sonnet 5.5 | $2 | $10 |
| Haiku 5.5 | $0.10 | $0.50 |

Haiku's prices are for prompts up to 100k tokens; above that they are $0.50 / $2.50. Sonnet is exactly half of Opus on every line. Opus to Haiku is a 40x gap on input, Sonnet to Haiku 20x. There is no router fee. Chats cost the normal price of the picked model.

The only number Anthropic gives for Auto itself is cost-neutral, and the quote is worth printing in full because it is the whole savings story:

> "Roughly cost neutral overall, but varies by organization: In our testing, total spend across organizations came out about even, though ones that defaulted or tended to select less intelligent models tended to pay slightly more. Your cost may go up or down with your mix of work: up when Auto picks a larger model than you'd normally use, down when it picks a smaller one."

No accuracy, quality-retention, latency, or misclassification numbers are published for Auto. The honest framing is that Auto removes the choice; it does not promise to cut the bill. An Opus-default org should save. A Haiku or Sonnet-default org should expect to pay more. Anthropic says so explicitly.

## What it doesn't do

Auto's limits are as informative as its capabilities, and three of them are governance issues rather than technical ones.

**No tuning.** The model set is not configurable. No thresholds, no per-task rules, no cost or quality slider, no allow or block list for Auto is described. The only org-level lever reported is on or off, whole-org or per custom role. Compare Cursor's router, which offers three modes (Intelligence, Balance, Cost), or Bedrock's Intelligent Prompt Routing, which lets you set a configurable response-quality-difference threshold. Auto, as reported, offers neither.

**No Code, no API.** Auto works only in unified Claude. Not in the separate chat and Cowork products, not in Claude Code. Claude Code keeps its own manual model selection: `/model`, `--model`, the `ANTHROPIC_MODEL` variable, aliases for `opus`, `sonnet`, `haiku` and `fable`, `opusplan` (plan on Opus, execute on Sonnet), up to three fallback models, and `/effort` from low to max, with the 5.5 models defaulting to medium. None of that changes.

Do not confuse Auto with Claude Code's "auto mode", a different feature with the same name: a permission classifier, not a model router. Since 14 August 2026 it has been the default permission mode for Pro, Max and Team new sessions. A separate classifier, Sonnet 5 by default, reviews shell, network and tool actions before they run, seeing user messages and tool calls but deliberately not tool results, as a prompt-injection defence at that layer. TestingCatalog itself notes it is a separate feature from model routing.

**The entitlement override.** Turning Auto on gives members all three models, even without role entitlements, overriding their model and effort entitlements. An org that deliberately restricted a role to Haiku or Sonnet loses that restriction for Auto users. Fable and Claude Code entitlements are unaffected. This is an admin control loss, not just a convenience. If your cost control today is "this team only gets Haiku", Auto takes it away for those users.

Anthropic also says Auto may not roll out more widely. A private beta can end without general availability. No Team, Pro, Max or API availability is stated.

## Hand-rolled routing isn't dead

This is where the series comes back in. The [Jev posts](/notes/2026-09-20-jev-decision-layer-not-llm-replacement) argued for a decision layer: a small, fast, typed model that answers bounded questions beside a frontier LLM, so the frontier model stops spending generation on work that is structurally a choice. Auto is Anthropic's version of that idea, built into the chat product. It is narrower than the hand-rolled versions in every dimension that matters to a builder, and the gaps are where hand-rolled routing survives.

![Auto against hand-rolled routing on the four dimensions that matter to a builder](/assets/images/auto-router-vs-handrolled.svg)

**Anything outside unified Claude chat.** API workloads, Claude Code sessions, agents and harnesses. Auto does not cover them. A router you own works wherever your traffic flows. The community Claude Code routers are the contrast case: Haiku reads each subagent task and picks a tier, with a risk floor that sends harmful actions to Opus or above and a rate-limit downgrade, plus a pane that lets users pin tiers. That is per-turn, per-subagent routing. Auto is once per chat.

**Cost control with teeth.** Hard caps, budgets, per-team tiers, "never Opus for X" rules. Auto overrides entitlements rather than enforcing them, and has no reported budget or threshold control. If your routing exists to enforce a spending policy, Auto is the wrong tool. It removes the choice; it does not enforce a policy about the choice.

**Evals and auditability.** A router you own can log every decision with its reason, replay it against your own traffic, and measure quality per route. Auto's published surface is an aggregate Analytics page. No per-decision reason, confidence, or accuracy figure is reported. Whether a member can tell why they got Haiku instead of Opus is unconfirmed. The Jev posts made the same point about decision layers generally: the decision log is what lets you ask, when a result is wrong, whether the facts were missing, the question was poorly decomposed, the options were incomplete, or the threshold was bad. Auto gives you no log to ask those questions of.

**Cases where the router guesses wrong.** First-message-only routing is brittle when the opener is vague, the task escalates mid-chat, or the real difficulty only appears after tool results. Hand-rolled per-turn re-routing, cascades that verify then escalate, and explicit user overrides survive precisely there. The pattern literature's warning applies: under-routing buys a cheap, confident, wrong answer, a silent failure, worse than a catchable error.

**Risk floors.** Always Opus for production deploys, finance, security review. That rule cannot be expressed in Auto as reported.

For scale, the comparators vendors do publish, none of which are Auto results. Cursor's router, trained on over 600,000 live requests, claims frontier-quality results at 60% lower cost. TrueFoundry's auto-routing with Jev, on a 1,300-prompt vendor test, matched Opus 5.5 accuracy at 97.3% while cutting cost 57%, median latency falling from 3.0s to 2.3s, Jev itself at about 140ms. AWS Bedrock Intelligent Prompt Routing reports a 43.9% cost reduction at quality parity, with routing overhead around 85ms at P90. These are the numbers Auto does not publish. Do not import them as Auto results. They show only what a router with an eval behind it can claim.

Bedrock's router is the closest analogue, and the comparison is instructive. It is a single endpoint that predicts each model's response quality per request and routes on cost plus quality, with a configurable quality-difference threshold. Auto is the chat-product analogue: per-chat instead of per-request, three models instead of any two in a family, no configurable threshold reported.

## The open questions

Everything in this section is unanswered in the sources found. Treat each as an open question, not a confirmed failure.

**Misclassification rate.** No figure published. No eval, no A/B, no quality-retention claim. A router that picks the wrong model silently is worse than a router that fails loudly, and there is no public measurement of how often Auto picks wrong.

**Prompt injection via the opening message.** No source addresses whether a crafted first message can steer routing up, toward Opus and higher cost, or down, toward Haiku and lower quality. Content pasted from a document is the same surface. This is plausible because routing reads the user-controlled first message, and Anthropic has published no statement on it for Auto. The contrast is Claude Code's auto-mode classifier, which deliberately excludes tool results to limit exactly this class of influence. No equivalent design statement exists for Auto.

**Latency.** No figure for the routing step. Bedrock's router runs about 85ms at P90 and Jev about 140ms, as comparators, but Auto's overhead is unstated. TestingCatalog infers a cheap classification step, which is a reasonable guess and still a guess.

**Transparency.** No statement that users see the routing reason, a confidence, or a per-decision log. Only an aggregate Analytics page is reported.

**First-message-only brittleness.** This one is inherent to the design as reported, not a missing detail. A vague opener, a task that escalates, or difficulty revealed only after tool use or file reads cannot trigger re-routing except by manual switch, cache expiry, or compaction.

![Three ways first-message-only routing goes wrong: a vague opener, a task that escalates, and difficulty that only appears after tool use](/assets/images/auto-router-brittleness.svg)

**Pricing basis.** Auto chats are billed at the normal price of the picked model, but Claude Enterprise is seat and usage based. How Auto interacts with seat allowances versus API per-token pricing is not stated in the sources found.

**Rollout.** "May not roll out more widely" is the only statement. No dates, no eligibility criteria for the private beta.

## What to do if you get the beta

If your org is in the private beta, Auto is worth trying, with your eyes open:

- **Measure your own mix before and after.** Auto's cost-neutral claim is an average across Anthropic's test orgs. Your mix decides your direction. Track spend per team for two weeks with Auto off, then two weeks with it on, and compare. Do not take the average as your answer.
- **Check who just got Opus.** The entitlement override means roles you restricted to Haiku or Sonnet now have all three models through Auto. Audit which roles have it enabled, and decide deliberately whether that access is acceptable.
- **Watch for the quiet downgrade.** The failure mode to look for is not an error. It is a chat that got Haiku on a vague opener, produced a confident but shallow answer, and nobody noticed the model was the problem. Sample chats, look at which model Auto picked, and ask whether the answer matched the task's real difficulty.
- **Keep your router where Auto does not reach.** API workloads, Claude Code sessions, anything with a cost cap or a risk floor still needs your own routing. Auto does not cover them, and it does not replace the evals that tell you whether your routing is working.
- **Do not build policy on a beta list.** The routing list is dated 17 November and may change during the beta. Anything you assume about which tasks go to which model is an assumption about a moving target.

Auto is a useful product decision: remove a choice most users make badly, most of the time, in one place. It is not a routing strategy. The routing strategy is still yours, in the places Auto does not reach, in the policies it cannot express, and in the evals it does not publish. The decision layer survives because the decision still needs owning.

## References

- [TestingCatalog, "Anthropic tests Auto router for Claude Enterprise in private beta", 7 Dec 2026](https://www.testingcatalog.com/anthropic-tests-auto-router-for-claude-enterprise-in-private-beta/)
- [CryptoBriefing, "Anthropic tests Auto model router for Claude Enterprise"](https://cryptobriefing.com/anthropic-auto-model-router-claude-enterprise/)
- [TokenPost, "Anthropic tests Auto model router for Claude Enterprise", 7 Dec 2026](https://www.tokenpost.com/news/technology/70453)
- [Daily AI Brief, "Anthropic tests Auto model router for Claude Enterprise", 7 Dec 2026](https://dailyaibrief.com/news/anthropic-tests-auto-model-router-claude-enterprise-G2uACz4W)
- [Claude Help Center, "Manage model access for your organization"](https://support.claude.com/en/articles/15694740-manage-model-access-for-your-organization)
- [Claude Help Center, "Set up and manage the new unified Claude experience for your Enterprise organization"](https://support.claude.com/en/articles/17444462-set-up-and-manage-the-new-unified-claude-experience-for-your-enterprise-organization)
- [Claude changelog, "Unified Claude generally available for Enterprise"](https://claude.com/changelog/unified-claude-enterprise-generally-available)
- [Anthropic Platform docs, "Prompt caching"](https://platform.claude.com/docs/en/build-with-claude/prompt-caching)
- [Anthropic Platform docs, "Steering thinking and cost"](https://platform.claude.com/docs/en/build-with-claude/thinking-steering-and-cost)
- [Anthropic Platform docs, "Pricing"](https://platform.claude.com/docs/en/about-claude/pricing)
- [AWS, "Use Amazon Bedrock Intelligent Prompt Routing"](https://aws.amazon.com/blogs/machine-learning/use-amazon-bedrock-intelligent-prompt-routing-for-cost-and-latency-benefits/)
- [TrueFoundry, "Auto routing with Jev: Opus-level accuracy at 57% lower cost"](https://www.truefoundry.com/blog/engineering/auto-routing-with-jev-opus-level-accuracy-at-57-lower-cost/)
- [Cursor Router](https://www.eigent.ai/blog/cursor-router-model-routing)
- [Jev is not an LLM replacement. It is a decision layer for agents.](/notes/2026-09-20-jev-decision-layer-not-llm-replacement)
- [Jev in real agent workflows: decision layers, context compaction, and token savings](/notes/2026-09-24-jev-real-world-agent-workflows-token-savings)
- [30 days of Claude Code, counted](/notes/2026-11-28-claude-code-30-days-of-tool-usage)
- [How Claude Code remembers](/notes/2026-12-03-how-claude-code-remembers)
