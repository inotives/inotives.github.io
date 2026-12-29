---
title: "Claude moves in: what on-prem frontier models change for regulated teams"
date: 2026-12-03
tags: [anthropic, claude, aws, bedrock, on-premises, data-sovereignty, ai-security, ai-governance, fedramp]
series: building-ai-systems
summary: "On 2 December 2026, AWS made Claude available inside customers' own data centres through AWS AI Factories, the first on-prem deployment of a frontier model from Anthropic. AWS runs the hardware, Nitro v7 promises zero operator access, and Akbank and Forlex are the first named buyers. The model being good is not the question. What changes when a frontier model lives behind your firewall is where the data goes, what you can audit, and who is responsible when it goes wrong. The answer: less moves than the headline suggests, and much of what matters is not published yet."
---

On 2 December 2026, at re:Invent, AWS and Anthropic announced that Claude can now run in a customer's own data centre. It ships through **AWS AI Factories**, which AWS describes as working "like a private AWS Region" installed on the customer's floor. Amazon's own post puts it plainly: "For the first time, Claude models are available on-premises."

That's a real change. Until now, using Claude meant sending prompts to Anthropic's cloud or to an AWS region. For a bank, a law firm or a government agency, that was often where the conversation ended.

I'm not asking whether Claude is good enough. I'm asking what actually changes when a frontier model lives behind your firewall: where the data goes, what you can audit, and who is responsible when something goes wrong. I checked the AWS and Anthropic pages, the TechCrunch and Nextgov reports, and the GSA release, and I've marked what they don't say as clearly as what they do.

> **Correction, 29 December 2026:** the first version of this post listed service level agreements as not stated. Amazon's announcement does say AI Factories are backed by them. What isn't published is the terms.

Short version:

1. **The model moves in; AWS still runs the machine.** You provide space and power. AWS installs, operates and patches the rest.
2. **The isolation promise is Nitro v7's "Zero Operator Access".** It's a strong claim, and nothing published yet lets you verify it yourself.
3. **The first buyers are buying sovereignty, not capability.** Akbank and Forlex both cite data sovereignty, and neither mentions model quality.
4. **On-prem moves responsibility to you,** for what agents do and for the audit trail, without publishing who is liable when it goes wrong.
5. **The federal door is open a crack, not wide.** There's a 40% GSA discount and FedRAMP High in GovCloud, but no approval for on-prem and no named agency.
6. **Amazon's own Ergo is the other route.** Released as open weights a day earlier, it's not part of the on-prem offer, but you can run it yourself, disconnected and version-pinned.

## What AWS actually deploys

![Diagram. Inside the customer data centre, where the customer provides space and power, AWS deploys and operates an AI Factory: Trainium and NVIDIA accelerators, Nitro v7 with Zero Operator Access, networking, storage and databases, and an Amazon Bedrock endpoint serving Claude Opus, Sonnet, Haiku and Fable. Claude Code, Cowork, chat and your own apps call it. Not stated: what leaves for operations, how model updates arrive, air-gapped operation, footprint and price.](/assets/images/claude-onprem-what-deploys.svg)

AWS describes an AI Factory as a fully managed system in your building: "AI accelerators like AWS Trainium and NVIDIA GPUs, high-speed, low-latency networking, high-performance storage and databases." The split is clean: "Customers provide the physical space and power, while AWS manages the infrastructure." TechCrunch calls it "what was once called a private cloud."

Claude arrives as a **Bedrock endpoint** inside that perimeter, offering Claude Opus, Sonnet, Haiku and Fable. AWS says "inference, including prompts and completions, is processed on AI infrastructure and accelerators in customers' data centers." Claude Code, Claude Cowork and chat can all be pointed at it. The AI Factories product page also lists OpenAI models, so this is a platform, not an Anthropic exclusive.

AI Factories themselves aren't new. AWS announced them in December 2025 with no mention of Claude. What's new is that Anthropic agreed to put its weights inside one.

![Timeline. June 2025: Claude in Bedrock GovCloud approved for FedRAMP High and DoD IL4 and IL5. December 2025: AWS AI Factories announced without Claude. 27 October 2026: GSA OneGov deal, 40 percent off Claude tokens. 2 November 2026: Anthropic amended S-1 shows a 110 billion dollar Amazon compute commitment. 1 December 2026: Nitro v7 detailed. 2 December 2026: Claude in AI Factories.](/assets/images/claude-onprem-timeline.svg)

The timing isn't an accident. Anthropic's [amended S-1](/notes/2026-11-04-anthropic-amended-s1-what-changed) shows a $110.0B compute commitment to Amazon. Putting Claude on hardware that AWS installs inside customer buildings is one more way to turn that commitment into revenue.

## The Nitro v7 isolation story

![Table comparing the Claude API, Bedrock in a public region, Bedrock GovCloud and AWS AI Factories on-premises. On-prem: inference in your data centre, hardware run by AWS on your floor, you provide space, power and a contract, no approvals named yet, isolation is policy plus Nitro v7 plus your walls, no price published.](/assets/images/claude-onprem-four-ways.svg)

Put the four ways to run Claude side by side and one thing stands out: **the operator doesn't change.** In a public region, GovCloud and on-prem alike, AWS runs the hardware. What changes is where it sits, and the isolation layer, Nitro.

AWS says AI Factories' "security foundation is reinforced by AWS Nitro v7, which provides Zero Operator Access for AWS Trainium and NVIDIA GPUs." TechCrunch reports AWS's claim that this keeps prompts, outputs and file uploads out of reach of both AWS and the model provider. It also reports AWS crediting Nitro v7 as "one reason Anthropic allowed Claude to be deployed on-premises for the first time."

Nitro does two jobs at once. It protects your content from AWS and Anthropic, and it protects Anthropic's weights from you. That's probably the real reason a frontier lab agreed to on-prem at all: the weights sit in your building, but you can't read them.

The weakness is verification. "Zero Operator Access" is a design claim by the operator. The announcements don't describe an attestation you can check yourself, an independent audit of Nitro v7, or what operational data the AWS team running the racks sends back out. Your walls add physical control. They don't add proof.

## Who buys first, and why

![Four buyer cards. Akbank, a bank in Türkiye, looking to deploy for sovereign infrastructure. Forlex, legal technology, looking to deploy to protect data sovereignty in legal work. Petrobras, state-controlled energy in Brazil, exploring. US agencies: none named for on-prem and no approval yet.](/assets/images/claude-onprem-buyers.svg)

Amazon names two organisations "looking to bring Claude on-premises" and one that's exploring:

- **Akbank**, a Turkish bank: "We see AWS AI Factories as an important opportunity to build the sovereign infrastructure we need in Türkiye."
- **Forlex**, in legal technology: to "bring frontier AI like Claude to high-stakes legal work without compromising data sovereignty."
- **Petrobras**, Brazil's state-controlled energy company, is "exploring" AI Factories. Nextgov notes this is interest, not a customer.

The pattern is the point. None of them is buying a better model; they could already use Claude through the API or Bedrock. They're buying a **location**: a regulator, a court or a national policy wants the data inside a specific border, and on-prem is the simplest proof. For a bank outside the US or EU, or a law firm protecting privilege, that location requirement was the blocker, not model quality.

## What changes behind the firewall, and what doesn't

![Two lists. Stated: prompts processed on-site, no provider access to content, no training on customer content, Nitro v7 Zero Operator Access, Opus, Sonnet, Haiku and Fable offered, Claude Code and Cowork can point at it, infrastructure backed by service level agreements. Not stated: verifiable attestation, what telemetry leaves, how updates arrive, air-gapped operation, approvals for on-prem, price and footprint, liability and SLA terms, independent audit of Nitro v7.](/assets/images/claude-onprem-stated.svg)

Seven things are promised. Eight things a regulated team will ask about first are not in any public material I could find. Service level agreements sit on both sides: Amazon says AWS manages the infrastructure to the same standards as its Regions, "backed by Service Level Agreements", but I couldn't find the terms, such as the uptime figure or what you get if AWS misses it.

Three areas matter most:

- **Data residency** gets better in a concrete way: prompts and completions are processed on your premises. What still isn't published is whether anything else leaves, such as telemetry, logs or health data for the AWS team operating the racks, and whether the system can run fully disconnected.
- **Audit** gets better only on your side of the line. You can now log every prompt and every agent action on infrastructure you physically control. You can't inspect the model, check the isolation for yourself, or pin a model version, because nothing says how updates arrive.
- **Responsibility** moves, but only partly.

![Seven layers and who holds them. Building, power and physical access: customer. Racks, accelerators, network and patching: AWS. Isolation from operators: AWS via Nitro v7, claimed but not independently audited. Model weights, behaviour and updates: Anthropic via Bedrock, update path not stated. What agents may do with your systems: customer. Audit trail: customer. Liability when wrong: contract, terms not published.](/assets/images/claude-onprem-responsibility.svg)

This map is my reading of the announcements. AWS and Anthropic haven't published a shared-responsibility model for on-prem Claude. What moves to you is real: the building, the network path, and above all **what your agents are allowed to do**. A model behind your firewall that can call your core banking system is more dangerous than one in the cloud that can't. The firewall stops data leaving. It doesn't stop the model acting.

That's the argument from [the Agent Action Gateway](/notes/2026-09-03-agent-action-gateway): scoped action requests, policy checks, approvals and an audit record, sitting between the model and the systems it touches. On-prem makes that layer more important, not less. The same goes for [securing a local agent](/notes/2026-06-20-securing-your-local-ai-agent): a network boundary is the start of the defence, not the whole of it.

The last row is the open one. If an on-prem Claude gives a wrong answer that a loan officer acts on, or an agent takes a wrong action, who is responsible depends on a contract nobody has published.

## The federal door

![Five steps. Unclassified public use: available. Sensitive unclassified, FedRAMP High and IL4 and IL5 via Bedrock GovCloud: approved June 2025. GSA OneGov 40 percent off tokens with no minimum: since 27 October 2026. On-prem in an agency facility: offered, no approval named. Secret and Top Secret: AI Factories built to meet these standards per December 2025, no authorisation named.](/assets/images/claude-onprem-federal.svg)

The US government is the obvious next buyer, and Nextgov framed the announcement that way. Here's where things stand:

- **Approvals exist, but in GovCloud, not on-prem.** In June 2025, Claude in Bedrock GovCloud was approved for FedRAMP High and DoD Impact Levels 4 and 5. Those approvals named Claude 3.5 Sonnet and Claude 3 Haiku at the time.
- **The price is already low.** GSA's OneGov agreement of 27 October 2026 gives "a 40% discount on token-based usage across Claude models available to the government," with "no minimum orders," open to federal, state, local and tribal governments. GSA doesn't say what the 40% is off or when it expires.
- **On-prem has no approval and no agency yet.** Nextgov notes the announcement "does not name a federal customer or identify any government security approvals," and that how soon agencies could use it "remains unclear."
- **Classified is a design goal, not an authorisation.** AWS said in December 2025 that AI Factories are built to meet its standards for Unclassified through Top Secret workloads. Being built to meet a standard is not the same as being authorised under it.

About 500 government organisations already use Claude, according to Anthropic. On-prem is what could take that from sensitive-but-unclassified work to the records that today can't leave an agency's building at all. That step needs an authorisation nobody has announced.

## The other route: Amazon Ergo, the same week

A day before the Claude announcement, Amazon released **Ergo**, its own frontier coding model, as open weights. It isn't part of the on-prem offer. The Claude post, the AI Factories page and the Ergo model card don't mention each other: AI Factories lists "Anthropic Claude and OpenAI models through Amazon Bedrock", and Ergo isn't among them. Ergo still gives regulated teams a second way into their own building.

![Comparison of three options. Claude in an AWS AI Factory: closed weights hidden by Nitro v7, operated by AWS on your floor, update path, disconnected use and price not stated. Ergo self-hosted: open weights you hold, you operate it, about 626 GB at MXFP4 on 8 H200 or B300 class GPUs, you choose updates, disconnected use possible, Amazon Ergo Open-Weights License. Ergo on Bedrock: US Geo or Global cross-Region inference with no In-Region option, 1 dollar in and 3 dollars out per million tokens, zero data retention and Zero Operator Access.](/assets/images/claude-onprem-two-routes.svg)

The two answer the same need in opposite ways:

- **Claude on-prem** means someone else runs a closed model in your building. You get frontier quality, and AWS handles the hardware, but you have to trust an isolation claim, and the update path and price aren't published.
- **Ergo self-hosted** means you run an open model yourself. You hold the weights, so you choose when to update, you can pin a version, and you can run fully disconnected. You also own everything else: about 626 GB of weights at MXFP4, GPU servers in the 8× H200 or B300 class, and the people to run them.
- **Ergo on Bedrock** is the cheap middle option at $1 in and $3 out per million tokens, but on data residency it's the weakest of the three. Bedrock serves it only through US Geo or Global cross-Region inference, and the model card says "In-Region inference is not supported."

For a team whose regulator only asks where the data is processed, Claude on-prem is the shorter path. For a team that has to prove what model version answered, or that must run with no outside connection at all, open weights it controls itself are currently the only route with published answers. On quality, Amazon's own DeepSWE chart puts Ergo at 74.2 against 71.3 for Opus 5.5. Amazon picked those benchmarks, though, and Ergo is built for coding and agent work, while Claude covers a much broader range of tasks.

## What it means for regulated teams

- **Treat on-prem as a residency answer, not a security answer.** It solves "where is the data processed?" It doesn't solve "what can the model do?" or "can we verify the isolation?"
- **Ask the eight unanswered questions before signing:** attestation, outbound telemetry, update path and version pinning, disconnected operation, approvals, price and footprint, liability and SLA terms, and independent audit.
- **Build the action layer first.** The model behind your firewall still needs a gateway between it and your systems, with an audit trail you own.
- **Don't wait for on-prem if you don't need it.** If your regulator accepts a regional cloud, Bedrock in-region already gives you Claude, Nitro isolation and published prices.

For regulated teams, this may be the most consequential AI infrastructure announcement of the year, because it removes "the data can't leave the building" as a reason to say no. It doesn't remove the harder questions. It moves them inside the building, where they're now yours.

## References

- Amazon, "AWS and Anthropic extend partnership to help even more organizations expand their use of AI", 2 Dec 2026 — https://www.aboutamazon.com/news/aws/aws-anthropic-claude-on-premises-managed-agents
- Amazon, "AWS AI Factories" announcement, 2 Dec 2025 — https://www.aboutamazon.com/news/aws/aws-data-centers-ai-factories
- Amazon, Trainium3SR and Nitro v7, 1 Dec 2026 — https://www.aboutamazon.com/news/aws/aws-trainium3sr-ai-inference-chip
- AWS, AI Factories product page — https://aws.amazon.com/about-aws/global-infrastructure/ai-factories
- Amazon, "Introducing Amazon Ergo", 1 Dec 2026 — https://www.aboutamazon.com/amazon-ergo
- AWS, Amazon Bedrock model card for Amazon Ergo-1.0 — https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-ergo-1-0.html
- Hugging Face, Amazon-FMR/Ergo — https://huggingface.co/Amazon-FMR/Ergo
- TechCrunch, "AWS is making Anthropic Claude available on-premises for the first time", 2 Dec 2026 — https://techcrunch.com/2026/12/02/aws-is-making-anthropic-claude-available-on-premises-for-the-first-time/
- Nextgov/FCW, report on AWS bringing Claude on-site to customer facilities and the federal angle, 2 Dec 2026 — https://www.nextgov.com/artificial-intelligence/2026/12/aws-brings-claude-site-customer-facilities-marking-potential-boost-federal-clients/417460/
- GSA, "GSA, Anthropic Reach OneGov Agreement on Discounted, Consumption-Based Pricing for Claude", 27 Oct 2026 — https://www.gsa.gov/about-gsa/newsroom/news-releases/gsa-anthropic-reach-onegov-agreement-on-discounted-consumptionbased-pricing-10272026
- Anthropic, Claude in Amazon Bedrock approved for FedRAMP High and DoD IL4/5 workloads in GovCloud, 11 Jun 2025 — https://www.anthropic.com/news/claude-in-amazon-bedrock-fedramp-high
- Anthropic, expanded GSA partnership (about 500 government organisations using Claude) — https://www.anthropic.com/news/expanding-partnership-gsa
- [Securing Your Local AI Agent: Why VPN Isn't Enough Anymore](/notes/2026-06-20-securing-your-local-ai-agent)
- [The Agent Action Gateway: The Missing Layer Between an LLM and a Business System](/notes/2026-09-03-agent-action-gateway)
- [Anthropic's amended S-1: what changed since the playground snapshot](/notes/2026-11-04-anthropic-amended-s1-what-changed)
