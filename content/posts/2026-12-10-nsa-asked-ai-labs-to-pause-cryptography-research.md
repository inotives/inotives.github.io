---
title: "The NSA asked the AI labs to stop breaking cryptography. Who decides now?"
date: 2026-12-10
series: cryptocurrency-blockchain
tags: [cryptography, nsa, anthropic, openai, ai-governance, post-quantum, usage-policy, crypto-wars, security-research, fact-check]
summary: "In early December the New York Times and Reuters reported that the NSA had asked OpenAI, Anthropic and Google to pause AI-driven cryptography research, and was weighing security clearances, a 'first look' at findings and limits on what customers can probe. The labs didn't refuse. By the reporting, they had paused since October and November. What they did in public was object: their 5 December joint statement says slowing legitimate research won't stop adversaries. Three days later Anthropic banned using Claude to develop new attacks on widely used cryptography, for every customer. This note lays out what is on the record and what isn't, what a pause means when the finding already exists, how cryptographers, Hacker News and the policy crowd reacted, and what it changes for the 2027 migration dates."
---

I started this note with a tidy hook: the NSA asked the labs to stop, and they said no, in public. It's a better story than the one in the documents. When I went back to the sources, the labs hadn't refused anything. According to Reuters, Anthropic had been "in a holding pattern" on cryptography work since October, and Google stopped in November. What the labs said in public was closer to a complaint, filed while complying.

That makes the governance question harder, not easier. The research was paused because a spy agency asked, without a law, a rule or a named regulator. Then one lab wrote a stricter version of the request into its own terms of service. Nobody has said who is supposed to decide this, and the people who usually check cryptography from the outside are now partly locked out of the tools.

This is the fourth note in a run. [The lattice crack](/notes/2026-12-02-lattice-crack-anthropic-quantum-result) covered the maths, [the repricing](/notes/2026-12-04-lattice-crack-repriced-market-panic) the market panic, and [the migration piece](/notes/2026-12-07-post-quantum-migration-2027-deadline) the engineering. In that last one I marked the pause request as unconfirmed. It now has more sourcing, a partial denial and a policy change attached.

## A note on sources

The New York Times stories (3, 7 and 9 December) are paywalled and I couldn't read them. Where I cite them, I say who relayed them: heise, Reuters, TechCrunch, Paul Grubbs or Christopher Soghoian. The Financial Times report is also second-hand, via heise and Grubbs. Reuters' 6 and 8 December stories I read in syndicated copies on CNBC, Yahoo and KFGO.

I read the primary documents directly. They are the Anthropic and OpenAI joint statement, Anthropic's changelog and usage policy, the Axios piece, Microsoft's post as quoted by Reuters and The Register, and the essays by Grubbs and Soghoian.

For reactions I read the Hacker News threads through the public Algolia API. I couldn't read X or Reddit directly, so posts from there appear only where a news story quoted them.

## 1. The timeline, sorted by who is on the record

![Timeline of statements from 1 to 10 December 2026, plus earlier reported events. Before December, all from anonymous sources: private government–lab talks since the summer (Axios), Anthropic pausing cryptography work from October and Google from November (Reuters). The state: 2 December NSA advisory to migrate immediately (on the record); 3 December New York Times reports the NSA asked OpenAI and Anthropic to pause (reported); 6 December Reuters reports the NSA is weighing clearances, a first look at findings and customer limits (reported); 8 December NSA says it is not slowing down advances (on the record). The labs: 5 December joint statement says slowing legitimate research won't stop adversaries; 8 December Anthropic bans using Claude to develop new attacks (both on the record). Everyone else: 3 December UK NCSC says the discovery is valid; 8 December Microsoft calls for limits on private parties; 8 December Paul Grubbs essay; 9 December Christopher Soghoian post.](/assets/images/np-three-voices.svg)

The figure sorts the statements by whether anyone put their name to them. Everything the labs did is on the record. Almost everything we know about what the state asked for comes from people who wouldn't be named.

| Date | Who | What | Status |
|---|---|---|---|
| Summer | Government and labs | Private talks about faster-than-expected progress on the maths under encryption (Axios) | Reported |
| Oct / Nov | Anthropic, Google | Cryptography work paused at the NSA's request (Reuters, two sources) | Reported |
| 2 Dec | NSA | Advises "immediate transition" to post-quantum cryptography, citing AI companies' discoveries | On record |
| 3 Dec | NYT, then FT | NSA asked OpenAI and Anthropic to pause, and to keep further work to small teams coordinating with the agency | Reported |
| 3 Dec | UK NCSC | "There has been a discovery, and that discovery is new, and that discovery is valid" (Ollie Whitehouse, to the FT) | On record |
| 5 Dec | Anthropic + OpenAI | Joint statement: weaknesses found, reported to the government, methods withheld, safeguards tightened | On record |
| 6 Dec | Reuters | NSA weighing security clearances, a "first look" at findings, and limits on commercial users | Reported |
| 8 Dec | NSA | "Not slowing down advances in technology"; collaborating with labs against foreign spies | On record |
| 8 Dec | Anthropic | Usage Policy bans using Claude to develop new attacks on widely used cryptography | On record |
| 8 Dec | Microsoft | Brad Smith: "clear limits" on private parties deploying AI built to break encryption | On record |
| 9 Dec | NYT (via Soghoian) | Anthropic researchers estimate the attack would cost hundreds of millions to billions of dollars | Reported |

Two details matter for the rest of this note. First, the original hook dated the NYT story to 7 December. The pause story broke on 3 December. The 7 December NYT story is the one that named elliptic-curve cryptography as the area of concern, according to Grubbs. Second, the NSA's 8 December statement doesn't deny asking for a pause. It denies "slowing down advances in technology". Those can both be true if you count the pause as protecting the work rather than stopping it, and that is the framing the agency chose.

## 2. What a "pause" means when the research is already done

The finding exists. The joint statement says researchers at both labs found the weaknesses "in recent months" and "promptly reported" them to the government. Anthropic's own researchers apparently have a cost estimate for the attack. A pause can't put that back.

So what does it actually stop? Reading the reports together, three things:

**Follow-up work inside the labs.** One of Reuters' sources said the pause had cost Anthropic "nearly two months", at a time when "some estimates put the power and abilities of China's AI models at only 90 days behind". That's a source's estimate, not a measurement, but it's the clearest statement of what's being traded.

**Outside verification.** The labs aren't publishing methods or timelines. No agency has named the broken algorithm, only which ones are still approved. Cryptographers are reading tea leaves. Filippo Valsorda's reading, which most people now repeat, is that because the NSA's list only approves curves of 384 bits and up, "256-bit elliptic curves (P-256 and Curve25519/X25519/Ed25519) are likely broken or significantly weaker than we thought." That's an inference from a list, by one of the best people to make it, but it's still an inference.

**Future research by everyone else.** This is where the reported NSA proposals go, and where Anthropic's policy already went. The proposals as Reuters described them are clearances for sensitive work, an NSA "first look" at significant findings, and limits on what commercial users can probe. Reuters couldn't say whether these were meant as formal rules, or which agency would enforce them. It noted that clearance requirements are "rarely" used to restrict theoretical science.

A pause on finished research mostly controls who gets to know, and who gets to check. Both are reasonable things to want in a real emergency. Both are also exactly what cryptographers have spent fifty years fighting the NSA over.

## 3. Complied in private, objected in public

Here's the paragraph from the 5 December joint statement that carries the weight:

> We test our models' cryptographic capabilities to learn what they can do before we release them, and because finding weaknesses early gives defenders time to act. This is best practice in cryptography: systems earn trust by surviving repeated attempts to break them. As the Turing Award-winning cryptographer Shafi Goldwasser wrote this week, slowing legitimate research will not prevent adversaries from making similar discoveries.

Reuters described the statement as providing "a hint of the tensions playing out behind the scenes". That's fair. The labs put an argument against the pause into a document the White House then amplified on X. They did it while, by Reuters' account, they were pausing. The statement doesn't say "we refused". It says that what they'd been asked to do won't work, and that the answer is to migrate faster.

Three days later Anthropic did for its own customers what the NSA was reported to be considering for everyone. Its Usage Policy now has a section called "Do Not Develop Cryptographic Attacks", which bans using Claude to:

- "Develop novel or improved methods to break widely used cryptography deployed in real-world systems, including legacy or deprecated schemes"
- "Develop novel or improved techniques for solving the mathematical problems that widely deployed cryptography relies on for its security"

The [changelog](https://claude.com/changelog/cyber-safeguards-cryptanalysis) says the safeguards are live on Opus 5.5, Fable 5.2 and Mythos 5.2. They apply to every customer, including the Cyber Verification Program for vetted security people, and should touch "less than 0.006% of sessions on Opus". Anthropic also says plainly that the safeguards "may block some non-violative work, including the design of new cryptography and math research that overlaps with it, like number theory and computational complexity theory." Co-founder Sam McCandlish's one-line version, quoted by Reuters: "AI's capabilities in math and cryptography are improving rapidly, and our safeguards need to keep pace."

So the sequence is: the state asks informally, the labs comply quietly, object publicly, then one of them writes the restriction into its contract with every user. The third of the NSA's reported proposals, limiting what commercial users can probe, is now in force at Anthropic. It didn't need a rule. It needed a terms-of-service update.

### Who actually gets to decide

Right now, nobody with clear legal authority. The candidates:

- **The NSA.** It's the only agency with the skills to judge the work, as Axios points out. It's also an intelligence agency whose job includes breaking other people's encryption. "The problem with the NSA is you never know whether it is the sword or the shield calling the shots," Soghoian told Reuters.
- **The Commerce Department.** Reuters notes it has historically been the arm of government that controlled cryptography exports. It hasn't said anything.
- **Congress.** Microsoft wants bipartisan AI safety legislation in the first half of 2027, and wants "dangerous AI uses" like encryption-breaking put off limits to private parties. That's a proposal, not a bill.
- **The labs.** In practice, they're deciding now, through usage policies and internal access controls. Sam Altman, according to Grubbs, publicly endorsed government authority over sensitive cryptographic research on 6 December. So the labs are deciding, while saying the government should.
- **The courts.** Nobody has sued. The 1990s precedent is [*Bernstein v. United States*](https://en.wikipedia.org/wiki/Bernstein_v._United_States), which treated cryptographic source code as protected speech. Reuters calls the proposals the most stringent restriction on cryptographic technology since the 1990s export controls, which the government "tried and ultimately failed" to impose. A usage policy is a private contract, though. It doesn't raise the same First Amendment question as a federal rule.

The labs didn't set a precedent by refusing. They set one by showing how much can be done without anyone having to decide anything formally. An informal request, a voluntary pause and a policy update together got most of the way to what the reported NSA rules would do, and there was no rulemaking to comment on.

## 4. How the web feels about it

![A scale from 'restrict the research' to 'keep it open', with voices placed by my reading of their statements. Restrict side: Brad Smith of Microsoft ('clear limits on the ability of private parties'), the NSA proposals as reported (clearances, first look, customer limits), and Sam Altman, who endorsed government authority according to Paul Grubbs. Middle: Anthropic's usage policy, Axios ('smart, proactive thinking'), and the Anthropic and OpenAI statement, which complied but said slowing research won't prevent adversaries. Open side: Lukasz Olejnik ('a brief, largely symbolic delay'), Christopher Soghoian ('no way to maintain a monopoly over math'), Paul Grubbs ('win the next Crypto War without firing a shot') and most Hacker News commenters. Hacker News on 10 December: NSA advisory 2,782 points and 1,300 comments; Grubbs essay 496 and 203; Reuters report 480 and 502; Anthropic changelog 227 and 225.](/assets/images/np-reaction-map.svg)

The split is lopsided. People who build or study cryptography are almost all on the right of that line. The people on the left run big companies or agencies.

### Cryptographers

**Paul Grubbs** (University of Michigan) wrote the piece that got passed around most, [*Un cri de cœur chiffré*](https://web.eecs.umich.edu/~paulgrub/essay.html), published the same day as Anthropic's policy. His thesis: "The NSA could win the next Crypto War without firing a shot, all in the name of AI safety." What makes the essay worth reading isn't the anger, though there's plenty. It's the argument about relative productivity. Cryptographers aren't banned from doing cryptography. They're cut off from the tool that every neighbouring field now uses. Over a generation, he argues, departments stop hiring them, students pick other fields, and public cryptographic research in the US shrinks without anyone banning it. He also makes the point every cryptographer makes and few outsiders get: cryptography and cryptanalysis "are, in a very important sense, the same activity". You can't design something that doesn't break without studying how things break.

**Lukasz Olejnik**, speaking to [The Register](https://www.theregister.com/ai-and-ml/2026/12/08/anthropic-forbids-claude-from-being-used-to-conjure-hostile-math/5315434): "At best, this policy buys a brief, largely symbolic delay." And, more sharply: "What is non-cryptography relevant math even? High school homework? Tax filings?" He calls the risk "two-tier science", where frontier tools sit behind corporate filters and possibly clearances.

**Christopher Soghoian** gave Reuters the line most quoted elsewhere: "There is no way to maintain a monopoly over math." His longer [blog post](https://soghoian.net/blog/internet-needs-new-locks/) has a more practical worry. If American labs lock researchers out, those researchers move to open-weight and hosted Chinese models. They'd be feeding cryptographic expertise into the platforms Washington is most worried about.

**Matthew Green** (Johns Hopkins) posted a screenshot, described by The Register, of Claude Fable 5.2 refusing prompts about elliptic-curve discrete logs, decision LWE, AES-128 and semiprime factoring. GPT-6.2 Astra refused fewer, and Gemini 4 Carbon almost none. One HN commenter reported the opposite: number-theory prompts on elliptic-curve ranks, class groups and isogeny graphs went through on Opus 5.5. Both can be true. Anthropic says the classifier will be wrong in both directions while it's tuned.

### Hacker News

The numbers give a sense of scale. The NSA advisory thread on 2 December had 2,782 points and 1,300 comments. The Reuters story about restrictions had 480 points and 502 comments, Grubbs's essay 496 points and 203 comments, and Anthropic's changelog 227 points and 225 comments. I read the first 30 top-level comments on the Reuters thread and the first 28 on the changelog thread.

The dominant reaction, by a wide margin, is the adversary argument: other countries won't pause, so this only hobbles Americans. "Mind-bogglingly stupid and un-American," opens the top comment on the Reuters thread. "Another exciting win for non-US model providers," says the next.

The second theme is suspicion of the NSA's motive. Several commenters read the restrictions as the agency wanting to stay the only party that knows about a weakness. "Sounds like models found weakness NSA knew but didn't disclose," one wrote. Soghoian's post gives that suspicion some history: the NSA quietly dropped its endorsement of 256-bit curves in 2015, and almost nobody acted on the hint.

The third theme, mostly on the changelog thread, is about who gets access. "Nice, so if you're lucky enough to work at Anthropic or OpenAI … you're allowed to do real work." Another commenter worried the classifier will behave like the biology one, which they said blocked their neuroimaging and ECG analysis.

A few people defended the move. One argued that if the undisclosed attack is "remotely practical, it would be a huge disaster if it were rediscovered and publicly disclosed." On the Reuters thread, another wrote that a pause "makes sense, this isn't their business and it's a can of worms." In my sample those were rare, and none had many replies.

A sharper practical point came from a commenter on the Reuters thread. If the models refuse certain mathematical requests, the refusal pattern itself becomes a signal. A sudden block on some obscure matrix computation tells you where to look.

### The policy and security crowd

This group is less unified than the cryptographers. Axios ended its scoop with "this seems like smart, proactive thinking." Rob Joyce, a former NSA cybersecurity director who now advises OpenAI, called the government warning a "strategic call to arms" and "not a tactical emergency", per TechCrunch: "Don't cancel your evening and weekend plans." Ciaran Martin, former head of the UK's NCSC, called some tech leaders' vague posting "grotesquely irresponsible", per the same piece. Brad Smith went furthest. "Why should any society make broadly available to everyone on the planet the ability to put at risk the digital infrastructure that is a fundamental pillar of contemporary civilization?"

That question deserves a straight answer, and the cryptographers' answer is that society already did. It published the maths. What's being restricted now is the fastest tool for doing it, and only at American companies.

## 5. What it changes for the 2027 migration deadlines

The dates themselves didn't move this week:

- **15 March 2027:** Chrome stops trusting certificate authorities with ECDSA P-256 keys.
- **February 2027:** Let's Encrypt plans to offer stronger certificates, per TechCrunch.
- **First half of 2027:** Anthropic and OpenAI finish migrating their own systems, critical systems earlier.
- **2031:** the UK's government migration target, which the NCSC said hasn't changed.

What changed is what you're migrating on. Four practical effects:

**You're migrating on trust, not evidence.** No one outside the labs and the government can say which curves are weak or by how much. The NYT's reported cost estimate, hundreds of millions to billions of dollars, sounds reassuring until you remember who has that budget. With the evidence held back, the sensible move is the one Soghoian argues for: leave a bigger safety margin than the minimum. Use hybrid key exchange now, and prefer larger curves where you still need classical ones. Don't wait for the paper that would tell you how much margin you need. It may not come out.

**Check whether your AI tooling still helps with the migration work.** Anthropic says adding encryption to an app, fixing outdated cipher suites or weak random seeds, and finding bugs in crypto code are all still fine. Grubbs's worry is the work in between: judging how exposed a system is, comparing constructions, reasoning about attack cost. That's where a classifier tuned to "cryptanalysis" can misfire. Try your actual prompts against your model this week. If they get blocked, report it with `/feedback` in Claude Code, and decide now whether an open-weight model is your fallback.

**The next finding may not reach you through public research.** If the reported NSA rules arrive in any form, with clearances and a "first look", AI-assisted cryptanalysis from US labs will reach the public later, filtered through an agency that also has reasons to keep quiet. The [crypto-agility checklist](/notes/2026-12-07-post-quantum-migration-2027-deadline) matters more because of this. Being able to swap an algorithm quickly is the only defence that doesn't depend on being told why.

**Watch three things.** Whether OpenAI and Google match Anthropic's policy. Whether the NSA's proposals become a formal rule, and under which agency. And whether anyone challenges a restriction in court. Until one of those happens, the honest answer to "who decides?" is the lab you happen to be using.

## The short version

- **The labs didn't refuse.** Reuters reports Anthropic paused from October and Google from November, at the NSA's request. The public 5 December statement objected to the idea while complying with it.
- **Most of the state's side is reported, not on the record.** The pause request and the proposed clearances, "first look" and customer limits all come from anonymous sources. The NSA's only on-record answer says it is "not slowing down advances".
- **The customer restriction arrived anyway.** Anthropic's 8 December usage policy bans developing new attacks on widely used cryptography for every customer, and admits it will block some legitimate maths.
- **Nobody with clear authority has decided anything.** The NSA, Commerce, Congress and the courts are all candidates. For now, terms of service are doing the governing.
- **The web is mostly against it.** Cryptographers and Hacker News are close to unanimous that it hobbles defenders and not adversaries. Support comes from Microsoft, Axios, OpenAI's CEO (per Grubbs) and a few HN commenters.
- **The 2027 dates hold, but on less evidence.** Migrate with a bigger margin, test your AI tooling against the new safeguards, and build for agility, because the next warning may come as a hint again.

## References

- Anthropic and OpenAI, [Joint statement on recent advances in cryptography](https://www.anthropic.com/news/joint-statement-cryptography), 5 Dec 2026
- Anthropic, [Updates to our Usage Policy and cyber safeguards for cryptanalysis](https://claude.com/changelog/cyber-safeguards-cryptanalysis), 8 Dec 2026
- Anthropic, [Usage Policy](https://www.anthropic.com/legal/aup), section "Do Not Develop Cryptographic Attacks"
- NSA, [NSA advises immediate transition to post-quantum cryptography](https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662430/nsa-advises-immediate-transition-to-post-quantum-cryptography-to-protect-nation/), 2 Dec 2026
- Reuters via CNBC, [NSA is weighing restrictions on AI-powered cryptography work](https://www.cnbc.com/2026/12/06/nsa-ai-restrictions-cryptography.html), 6 Dec 2026 ([Reuters original](https://www.reuters.com/world/us-nsa-weighing-restrictions-ai-powered-cryptography-work-2026-12-06/))
- Reuters via KFGO, [Anthropic to stop users from developing new or improved code-breaking methods](https://kfgo.com/2026/12/08/us-national-security-agency-says-it-is-collaborating-with-ai-companies-to-defend-against-foreign-spies/), 8 Dec 2026 (includes the NSA's statement)
- Axios, [Exclusive: The NSA's secret scramble to slow down AI](https://www.axios.com/2026/12/06/ai-encryption-nsa-slow-down-models), 6 Dec 2026
- heise, [NSA asked OpenAI and Anthropic to pause AI cryptography research](https://www.heise.de/en/news/NSA-asked-OpenAI-and-Anthropic-to-pause-AI-cryptography-research-11548799.html), 4 Dec 2026 (relays the NYT and FT reports)
- The New York Times, [3 Dec](https://www.nytimes.com/2026/12/03/us/cybersecurity-encryption-ai-nsa.html), [7 Dec](https://www.nytimes.com/2026/12/07/us/politics/nsa-encryption-ai.html) and [9 Dec](https://www.nytimes.com/2026/12/09/us/anthropic-ai-encryption-internet-security.html) 2026 (paywalled; cited second-hand)
- TechCrunch, [Making sense of Silicon Valley's fears of broken web encryption](https://techcrunch.com/2026/12/08/making-sense-of-silicon-valleys-fears-of-broken-web-encryption/), 8 Dec 2026
- The Register, [Anthropic forbids Claude from being used to conjure hostile math](https://www.theregister.com/ai-and-ml/2026/12/08/anthropic-forbids-claude-from-being-used-to-conjure-hostile-math/5315434), 8 Dec 2026
- Paul Grubbs, [Un cri de cœur chiffré: why restricting LLM usage for cryptography research is bad](https://web.eecs.umich.edu/~paulgrub/essay.html), 8 Dec 2026
- Christopher Soghoian, [The Internet Needs New Locks. Don't Let NSA Pick Them.](https://soghoian.net/blog/internet-needs-new-locks/), 9 Dec 2026
- Filippo Valsorda, [notes on the NSA advisory](https://words.filippo.io/nsa-advisory/)
- Microsoft, Brad Smith, [AI safety can't wait](https://blogs.microsoft.com/blog/2026/12/08/ai-safety-cant-wait/), 8 Dec 2026
- Hacker News threads: [NSA advisory](https://news.ycombinator.com/item?id=50730738), [Reuters report](https://news.ycombinator.com/item?id=50787397), [Anthropic changelog](https://news.ycombinator.com/item?id=50811208), [Grubbs essay](https://news.ycombinator.com/item?id=50813672)
- Wikipedia, [Bernstein v. United States](https://en.wikipedia.org/wiki/Bernstein_v._United_States)
- Earlier notes: [The lattice crack](/notes/2026-12-02-lattice-crack-anthropic-quantum-result), [The lattice crack, repriced](/notes/2026-12-04-lattice-crack-repriced-market-panic), [Post-quantum migration, for real](/notes/2026-12-07-post-quantum-migration-2027-deadline), [Neuralese](/notes/2026-12-09-neuralese-are-ai-agents-talking-in-secret)
