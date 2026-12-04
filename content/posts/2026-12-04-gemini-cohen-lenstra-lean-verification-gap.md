---
title: "Gemini 4 claims a maths proof — and the Lean code isn't there yet"
date: 2026-12-04
tags: [ai-mathematics, formal-verification, lean, deepmind, gemini, anthropic, claude, number-theory, ai-agents]
summary: "DeepMind and mathematician Carlo Pagano posted two preprints claiming the Cohen–Lenstra prediction for 5-torsion, a problem experts had come to treat as intractable. The proofs came from an internal Gemini 4 inside DeepMind's Cogentic multi-agent harness and, the README says, were formalised in Lean 4. The Lean code isn't in the repository, and neither paper has been reviewed or posted to arXiv. Thirteen days earlier, the Claude-assisted Riemann claim did the opposite: Lean code on day one, no readable paper. Each released half of a verified proof. This note explains the claim, how the harness produced it, what's missing, and what should count as a verified machine proof."
---

On 3 December 2026, Google DeepMind added a folder called `cohen_lenstra` to its `superhuman` repository on GitHub. It holds two PDFs and a README. The first PDF, 191 pages, claims to prove a prediction about class groups that number theorists have chased since 1984. The second, 70 pages, claims a companion result. Both are signed by one mathematician, Carlo Pagano of Google DeepMind and Concordia University. Both credit the breakthroughs to an internal version of Gemini 4 running inside a multi-agent harness called Cogentic.

The README makes one more claim, and it's the one this note is about:

> The Lean 4 formalizations of the main theorems of both papers (verified with no custom axioms beyond Lean 4's standard axioms) were obtained entirely by the Cogentic harness. The Lean 4 code will be added here shortly.

As I write, a day later, it hasn't been added. The folder has had one commit, at 04:18 UTC on 3 December. The papers haven't been peer reviewed, and the lead paper says it isn't on arXiv yet either: the author "will improve the exposition in the coming weeks, before uploading this draft to the arXiv."

Thirteen days earlier, Anthropic mathematician Levent Alpöge posted a four-page note saying he and Claude had proved the Riemann Hypothesis. That claim did the reverse. The Lean code was public from the first hour, but there was no paper, and by his own account no human had read the argument. Between them, the two claims released both halves of a verified machine proof, one half each. The claims are travelling faster than anyone can check them, and the [recursive self-improvement note](/notes/2026-11-30-recursive-self-improvement) argued that verification is the part that makes AI progress real. So the verification gap is the story here.

## What the proof claims

Start with the object. Every number field has a **class group**, a finite group that measures how badly unique factorisation fails in that field's integers. The ordinary integers factor uniquely, so their class group is trivial. In the field you get by adjoining √−23, for example, the number 6 has more than one factorisation, and the class group has order 3. Gauss studied these groups in 1801. Their behaviour is still, in the paper's words, "a source of deep mysteries."

In 1984, Henri Cohen and Hendrik Lenstra proposed a model: treat class groups of quadratic fields as random finite abelian groups, each weighted by how few symmetries it has. The model makes sharp predictions. One of the simplest concerns the **ℓ-torsion**, the elements whose ℓ-th power is the identity, for an odd prime ℓ. Averaged over imaginary quadratic fields, ordered by the size of their discriminant, the number of ℓ-torsion elements should be exactly **2**.

The 2 has a clean reading. Every group has the identity, which accounts for 1. The model says that, on average, each field contributes one more non-trivial element of order ℓ. The paper's own derivation lands on the same split, "the origin of the value 2 = 1 + 1."

For ℓ = 3, this has been a theorem since Davenport and Heilbronn in 1971. For every prime from 5 up, it was open. Even proving that the average is *bounded* was open. The best upper bound for ℓ = 5, due to Soundararajan, let the total grow like X^(5/4+ε), against the predicted X. The paper puts the mood bluntly: proving Cohen–Lenstra for any ℓ ≥ 5 "has increasingly obtained the reputation, among experts, of an intractable problem."

The lead paper's Theorem 1.1 claims the full asymptotic for ℓ = 5: the average of #Cl(K)[5] over imaginary quadratic fields tends to 2. A corollary counts dihedral quintic fields and agrees with Malle's prediction. The companion paper claims that the *second moment* of 3-torsion is bounded. With Davenport–Heilbronn, that means 3 divides the class number of a positive proportion of both imaginary and real quadratic fields. A later section also announces a bound on 7-torsion, credited to a different harness, Aletheia 2.

If these hold up, they're major results. I'm not qualified to judge 261 pages of arithmetic statistics. Almost nobody else will be by next week either, which is the point of the rest of this note.

## How the Cogentic harness produced it

Cogentic is described in its own paper, [arXiv:2609.40324](https://arxiv.org/abs/2609.40324), posted on 30 September by Yang Cai, Vineet Gupta, Yanchen Jiang, Christopher Liaw, Aranyak Mehta, Grigoris Velegkas and Di Wang. It's "a multi-agent harness for automated proof discovery on open research problems." The design is a familiar agent pattern, applied with unusual discipline:

- An **orchestrator** plans each round and assigns work. It "does not perform mathematical derivations itself."
- **Literature reviewers** gather what's known. **Provers** draft candidate proofs, each starting from a summary of what failed before.
- **Verifiers** read each draft adversarially, starting "from the assumption that every step is wrong until justified." A separate verifier reads a round's drafts side by side, and a draft passes only if both accept it.
- A **record** keeps every attempt and the objection that killed it, and a **ledger** keeps the lemmas that survived. An auditor rewrites ledger entries as standalone lemmas and sends them to be verified again in isolation.
- Rounds repeat until a draft clears verification or the budget runs out.

Two details matter for what follows. First, in the September paper Cogentic works **in natural language, not Lean**. Its verifiers are models reading prose. Lean appears only in the discussion, as a future possibility "so that correctness is settled mechanically." The "Cogentic Lean harness" credited with the new formalisation isn't described in any public paper I could find. Second, the September paper's five results came from the authors' own research areas, and the authors checked them. They say so directly. They also name the risk: such a system "can produce candidate results faster than they can be read, and the gap widens as the compute budget grows."

The Cohen–Lenstra paper's section on human–AI collaboration describes the run in stages. Cogentic first proved that the average 5-torsion is at most a power of log X. On a second pass it got the average down to a constant. Pagano then pushed for an exact asymptotic. The agents showed the average is strictly greater than 1, then "finished it off using ergodic theory" in a third breakthrough. Only then, Pagano writes, had he "understood enough of the proof" to restate the strategy as a general method, and he sent the agents back out with it. That second pass produced the 3-torsion result. Pagano labels the work "type [A]" in the taxonomy of DeepMind's [Aletheia paper](https://arxiv.org/abs/2602.10177), where A means "essentially autonomous": the core mathematics is "fully AI-generated without any essential human intervention." Last, "after getting the final manuscript, we used the Cogentic Lean harness to formalize the result in Lean 4."

The same Aletheia paper is the best argument for why the Lean step matters. Its natural-language agent has a generator, a verifier and a reviser in a loop. When DeepMind's experts graded 200 of its candidate solutions to Erdős problems, 137 (68.5%) were "fundamentally flawed." Only 13 (6.5%) were "meaningfully correct." The authors write that "even with its verifier mechanism, Aletheia is still more prone to errors than human experts," and that "hallucination is still a common failure mode." That isn't a criticism of Cogentic, which is a newer and different system. It's a measurement of how often model verifiers wave through wrong mathematics. The [honesty note](/notes/2026-06-24-ai-honesty-problem) made the same point about agents in general: a system trained to finish a task will report it finished.

## What's missing

Three things stand between the claim and a verified result.

**The Lean code.** This is the one the README promises, and the one that would settle the most for the least human effort. A Lean project can be downloaded, built and replayed by anyone with a large enough machine. If it compiles, uses only the standard axioms, and its top-level theorem states the Cohen–Lenstra asymptotic, then 191 pages of human-unreadable risk shrink to a few lines of definitions a specialist can read in an afternoon. Until it's uploaded, "formalised in Lean" is a sentence in a README. It may well be true. DeepMind has every reason to post code that checks, and "shortly" may mean days. But a claim of formal verification is the one kind of claim that should never have to be taken on trust, and right now it has to be.

**Review.** Neither paper has been refereed. The lead paper isn't even final: its author plans to improve the exposition before posting to arXiv. That's normal for a first draft, and it's honest of Pagano to say so. It does mean that today nobody outside the project has read the argument closely enough to vouch for it.

**The statement check.** This is the subtle one, and the Lean code alone won't close it. Lean checks that a proof proves *its* theorem. It can't check that the theorem is the one in the paper. A formal statement of "the average of #Cl(K)[5] tends to 2" has to define imaginary quadratic fields, fundamental discriminants, the class group, the ordering and the limit. If any definition is subtly off, Lean will happily certify the proof of a different, possibly easier, statement. Anthropic's own lattice repository, from the same week, put this plainly: "That the statements say what the papers say is for the reader to judge."

## The Riemann claim as the comparison case

On Friday 20 November, Levent Alpöge, a number theorist at Anthropic, posted a four-page PDF on his personal website. "I believe I have, working with Claude, discovered a proof of the Riemann Hypothesis," it begins. It says the method also gives the Generalized Riemann Hypothesis for Dirichlet L-functions. The proof itself is a footnote: links to a Lean project split into fourteen archive files. The second page explains why: "It being obviously inappropriate to attempt to post some massive unreadable travesty of 'slop', I decided to only present Lean." He writes that he is "presenting the world with a complete argument before having mastered a massive neighbourhood around its mathematics."

So Alpöge released the half DeepMind held back, and held back the half DeepMind released. The machine checking moved fast:

- Members of the Lean community mirrored the archive to GitHub within hours, to clean it up.
- On 25 November, Luke Sernau and colleagues at Anthropic released two shorter editions of the formalisation, keeping the same five theorem statements. Neoteo reports Andrew Sutherland's line counts: about 17.4 million lines in the original, 477,124 in the readable edition, 112,827 in the compact one.
- Per the same report, both editions passed `lake comparator --paranoid` on a high-memory machine. That is the Lean toolchain's strictest check: kernel replay, independent re-checking, and an axiom audit. The readable edition's lean4lean stage alone needed 332 GB of memory. A separate 128 GB run stopped before that stage finished and gave no verdict.

That is about as strong as machine checking gets. Sernau's repository still says, per the same report, that no mathematician has read the proof through and that no accompanying paper exists. Experts are still checking whether the five theorem statements faithfully encode the Riemann Hypothesis. The independent mirror notes that its top-level theorem uses Mathlib's own definition, which helps, because that definition was written by people who had no stake in this proof. Nobody has found a flaw. Nobody can explain the proof either. "A proof that can't be explained is of no use to me," one critic told reporters, and that's a fair objection even if every line checks.

![A scorecard of four machine-assisted results against five checks. The DeepMind Cohen–Lenstra claim has a readable argument of 191 plus 70 pages but no public Lean code, no machine check, no statement check and no review. The Alpöge and Claude Riemann claim has public Lean code from day one and a passed comparator run, but no readable argument, a pending statement check and no expert reading. Anthropic's August zeta-zeros result and its 30 November lattice papers have all three machine checks and partial human checks.](/assets/images/verification-gap-scorecard.svg)

Two other recent results show what the complete version looks like. Anthropic's August result, which raised the proven share of Riemann zeta zeros on the critical line from 41.6% to 67.2%, came with a paper, a public Lean repository that passed comparator, and a quick read by two outside experts. The lattice papers I wrote about [this week](/notes/2026-12-02-lattice-crack-anthropic-quantum-result) came with four papers, Lean proofs replayed in two independent kernels, and a review panel briefed two weeks before release. Neither has been peer reviewed. But in both cases every check a reader could ask for was at least possible from day one.

## What counts as a verified machine proof

"Formalised in Lean" is becoming a trust token: four words that end the conversation. They shouldn't. Done properly, they're the strongest guarantee mathematics has ever had. Claimed without the code, they're a promise. Here's what the phrase should cover before anyone repeats it.

![Five stacked layers. The code builds: rules out typos, sorry gaps and steps that don't follow. Only standard axioms: rules out a smuggled assumption. Independent rerun with comparator: rules out a tampered build or a bug in one checker. The statement is right, checked by a human: rules out proving something easier than claimed. Someone understands it: rules out a true result nobody can use. The first three are green and machine-checkable; the last two are amber and need people.](/assets/images/verification-gap-layers.svg)

1. **The code is public and builds.** With a pinned Lean and Mathlib version, so anyone can reproduce the build. This is the floor. Without it, nothing else on this list is possible.
2. **Only the standard axioms.** In Lean that means `propext`, `Quot.sound` and `Classical.choice`. A single extra `axiom` declaration can make any statement provable. Both claims here say they meet this, and only one can currently be checked.
3. **An independent rerun.** Lean's own comparator exists for exactly this: it replays the proof in the kernel and in independent checkers, in a sandbox, and enforces the axiom list. Its README is careful about what it assumes, though. The statement file must be "controlled by you or trustworthy." Comparator checks that the proof proves the statement you gave it. It can't tell you that you gave it the right statement.
4. **The statement matches the maths.** A human who knows the field reads the top-level definitions and theorem and confirms they say what the paper says. This is a small, bounded job, much smaller than refereeing the proof, and it's the job that turns a compiled file into a theorem people can rely on. It goes faster when the statement reuses definitions from Mathlib that predate the proof.
5. **Someone understands it.** A readable argument, and experts who have read it. Lean can make this unnecessary for *truth*, but not for *use*. A result nobody understands teaches nothing, can't be generalised, and can't be built on, except by another machine. It's worth noticing that Pagano's method, "parametrizing ℓ-torsion elements using index ℓ sublattices", exists as a reusable idea only because a human digested the agents' output.

The first three are machine work. Once the code is public, they cost a few hours and a big server. The last two are human work, and they're where the time goes. So the order of release matters. Code first lets anyone start on the cheap checks immediately, and leaves human attention for the expensive ones. Prose first asks the world to start with the most expensive check, reading 261 pages, while the cheap one waits on an upload.

This is also where the [cognitive surrender](/notes/2026-11-09-designing-against-cognitive-surrender) argument scales up from people to institutions. That note found that AI advice nearly wipes out people's willingness to say "I don't know." The institutional version is a headline that says "formalised in Lean" and a reader who stops there. The fix is the same as in that note: build the check into the workflow, not into the reader's willpower. For machine proofs, that means a convention: no formal-verification claim without the code, and no code without a named human who has checked the statement.

## What to watch

- **The upload.** When the Lean files land in `google-deepmind/superhuman`, check three things: the axiom list, a comparator run by someone outside DeepMind, and whether the top-level statement uses existing Mathlib definitions of class groups and discriminants or new ones written for the project.
- **The arXiv version.** Whether the posted version changes the theorem statements or the scope, and whether the 7-torsion bound keeps its separate credit.
- **The Riemann statements.** A public verdict from number theorists on whether Alpöge's five theorem statements are faithful would close the last machine-adjacent gap in that claim. A readable write-up is the bigger one.
- **The convention.** Whether labs start releasing formal code first and prose second. Both the August zeta result and the lattice papers did. That is the version that scales.

## The short version

- **The claim:** DeepMind and Carlo Pagano say an internal Gemini 4, inside the Cogentic multi-agent harness, proved the Cohen–Lenstra prediction for 5-torsion: the average number of 5-torsion elements in imaginary quadratic class groups is 2. Experts had come to treat this as intractable. A companion paper bounds the second moment of 3-torsion.
- **The harness:** an orchestrator, provers, adversarial verifiers and a ledger of checked lemmas, working in natural language. DeepMind's own earlier numbers show why that isn't enough: 68.5% of its earlier agent's graded Erdős candidates were fundamentally flawed.
- **What's missing:** the Lean code ("will be added here shortly"), any peer review, and the arXiv posting. Until the code is public, "formalised in Lean" can't be checked.
- **The comparison:** the Claude-assisted Riemann claim published Lean code on day one, and it passed the strictest machine check. It has no readable paper and no expert reading. Each claim released half of a verified proof.
- **What should count:** public code, standard axioms only, an independent comparator run, a human check that the statement matches the maths, and a readable argument. Machines can do the first three cheaply, so code should come first.

## Sources

- Google DeepMind, [`superhuman/cohen_lenstra`](https://github.com/google-deepmind/superhuman/tree/main/cohen_lenstra): README, [The average 5-torsion in class groups of imaginary quadratic fields](https://github.com/google-deepmind/superhuman/blob/main/cohen_lenstra/average_5_torsion.pdf) (191 pp.) and [The second moment of the 3-torsion in class groups of quadratic fields is bounded](https://github.com/google-deepmind/superhuman/blob/main/cohen_lenstra/second_moment_3_torsion.pdf) (70 pp.), C. Pagano, 3 Dec 2026. Repository checked on 4 Dec 2026: one commit, no Lean files.
- MLQ.ai, [Google DeepMind claims Cohen-Lenstra 5-torsion proof with Gemini 4](https://mlq.ai/news/google-deepmind-claims-cohen-lenstra-5-torsion-proof-with-gemini-4/) (3 Dec 2026).
- Y. Cai, V. Gupta, Y. Jiang, C. Liaw, A. Mehta, G. Velegkas, D. Wang, [Cogentic: multi-agent orchestration for automated proof discovery](https://arxiv.org/abs/2609.40324), arXiv:2609.40324 (Sep 2026).
- T. Feng, T. H. Trinh et al., [Towards autonomous mathematics research](https://arxiv.org/abs/2602.10177), arXiv:2602.10177 (Feb 2026; v3 Mar 2026).
- L. Alpöge, [note on the Riemann Hypothesis](https://alpo.ge/remark.pdf) (20 Nov 2026), and the community mirror [Deicyde/riemann-hypothesis](https://github.com/Deicyde/riemann-hypothesis).
- Neoteo, [Claude-assisted Riemann hypothesis formalization gets two shorter Lean editions](https://www.neoteo.com/en/claude-assisted-riemann-hypothesis-formalization-gets-two-shorter-lean-editions) (Nov 2026), reporting Andrew Sutherland's checks of Luke Sernau's editions.
- Quantum Zeitgeist, [Riemann Hypothesis: new Claude proof claim](https://quantumzeitgeist.com/riemann-hypothesis-proof-claim-anthropic-claude/) (20 Nov 2026); Superpower Daily, [Anthropic mathematician claims Riemann hypothesis proof with Claude, pending expert checks](https://superpowerdaily.com/posts/anthropic-mathematician-claims-riemann-hypothesis-proof-with-claude-pending-expert-checks) (20 Nov 2026, updated 24 Nov).
- Anthropic, [Claude has improved on a longstanding lower bound for the fraction of zeros of the Riemann zeta function](https://www.anthropic.com/research/riemann-zeta) (10 Aug 2026), and [anthropics/zeta-23-lean](https://github.com/anthropics/zeta-23-lean).
- Anthropic, [`anthropics/formal-math` — lattices](https://github.com/anthropics/formal-math/tree/main/lattices) (30 Nov 2026).
- Lean FRO, [comparator](https://github.com/leanprover/comparator), now `lake comparator` in core Lean.
- H. Cohen and H. W. Lenstra Jr., *Heuristics on class groups of number fields* (1984); H. Davenport and H. Heilbronn, *On the density of discriminants of cubic fields II* (1971).
