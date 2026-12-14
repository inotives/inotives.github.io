---
title: "The lattice crack: what Anthropic's quantum result does — and doesn't — break"
date: 2026-12-02
series: cryptocurrency-blockchain
tags: [cryptography, post-quantum, quantum-computing, anthropic, bitcoin, ethereum, crypto, security]
summary: "An internal Claude model found a quantum algorithm that attacks the lattice maths behind NIST's ML-KEM and ML-DSA in quasi-polynomial time. Bitcoin and Ethereum don't use lattices, and the attack needs more than 2^1000 quantum operations at real key sizes, yet BTC still dipped below $58,000 before bouncing to about $61,400. This note explains the result in plain words, shows why crypto panicked and why its signatures are out of scope, and argues that the real story is a clock that just started for everything that does use lattices."
---

On 30 November 2026, Anthropic published four papers on lattice cryptography. The headline result came from an internal Claude model. It is a quantum algorithm that attacks the maths under ML-KEM and ML-DSA, two of the three post-quantum standards NIST finalised in 2024. On paper, it is faster than anything known before.

Crypto traders heard "AI breaks encryption" and sold. Bitcoin touched about $57,800 on Monday evening UTC. By the next morning it was near $61,400. In between, cryptographers, an outside review panel and Coinbase all said the same thing: Bitcoin and Ethereum don't use lattices, and nobody has a quantum computer that could run this attack.

Both reactions miss the point. The sell-off priced a risk that isn't there. The relief rally skipped a risk that is. This note goes through the result in plain words, then the panic, then what Bitcoin and Ethereum actually rely on, then the part that matters: the post-quantum migration now has a known weak spot to plan around.

## A note on sources and numbers

The primary sources are Anthropic's [`formal-math` repository](https://github.com/anthropics/formal-math/tree/main/lattices) (papers, Lean proofs and README) and the [statement](https://cirg.org/statements/1/) from the Cryptography Incident Review Group (CIRG), the outside panel Anthropic briefed before publishing. Independent readings come from [PQShield](https://pqshield.com/publications/did-anthropic-break-pqc-no-far-from-it-and-here-is-why/), the [Cloud Security Alliance](https://labs.cloudsecurityalliance.org/research/csa-research-note-structured-lattice-monoculture-pqc-2026120/) and [Scott Aaronson](https://scottaaronson.blog/?p=10405). Market coverage is from CoinDesk and Bitcoin.com. Coinbase's own blog post was not reachable, so its statement is quoted through [Yahoo Finance's syndication](https://finance.yahoo.com/markets/crypto/articles/coinbase-says-anthropics-quantum-research-232400292.html).

Prices are Coinbase BTC-USD hourly candles in UTC, the same series as the [November washout note](/notes/2026-11-30-november-crypto-washout-data). The low depends on the venue: $57,777 on Coinbase, $57,794 in Bitcoin.com's follow-up, $57,873 on Binance BTC/USDT, and "near $57,800" in CoinDesk. That is one move measured four ways.

## 1. What Anthropic actually published

Four papers, released together, with machine-checked proofs:

| # | Paper | In plain words |
| --- | --- | --- |
| 1 | *Galactic quasi-polynomial quantum algorithms for integral and module lattices* | The headline result: a quantum attack on the structured lattices used by ML-KEM and ML-DSA. Faster in theory, impractical in practice. |
| 2 | *Approximate search SVP reduces to SIS and SIVP and, quantumly, to LWE and GapSVP* | New links between lattice problems: if you can solve one, you can solve another. |
| 3 | *A converse of the dual attack, and a quantum equivalence of SIVP and LWE at small noise rates* | More links, this time showing that some problems are exactly as hard as each other. |
| 4 | *Public-key encryption from GapSVP within Õ(n), classically* | Encryption built on a weaker assumption than before. Good news for unstructured lattices. |

Three details matter more than the titles.

**The proofs are machine-checked.** Every result is formalised in Lean 4: 132 main statements and 190 intermediate ones, checked against Lean's three standard axioms and replayed in two independent proof kernels. The README says the proofs "assume no conjecture and no published theorem": anything they cite is formalised too. There are caveats. Two remarks are not formalised. Running times are stated on a "quantum word RAM" model, so they "differ from the printed ones by logarithmic factors". And the README adds: "That the statements say what the papers say is for the reader to judge." Still, this is not a press release with a PDF attached. A computer has checked the maths.

**Claude found the results; AI wrote the proofs.** In the README's words: "The results were discovered by an internal research Claude model. The formalization was written by AI models." The model isn't named. (The CSA names "Claude Mythos Preview" only for an earlier result, below.)

**It was disclosed in the usual way.** Anthropic shared the results privately with CIRG members on 16 November, two weeks before publishing. CIRG's statement names no members. The CSA describes the group as 21 academic and industry cryptographers acting in a personal capacity.

This is also the second time, not the first. In July 2026, a Claude model produced a key-recovery attack on HAWK, a lattice signature scheme in NIST's additional-signatures round. The CSA reports it lowered the HAWK-256 challenge's work factor from 2^64 to 2^38. The HAWK team withdrew the scheme the next day. HAWK was a candidate, not a standard. ML-KEM and ML-DSA are the standards.

## 2. Lattices in plain words

A lattice is a grid of points. Pick a few base arrows. Every whole-number combination of those arrows lands on a point, and together the points make a regular pattern. The key fact is that very different sets of arrows can draw exactly the same grid.

![A two-dimensional lattice of blue dots. Two short cyan arrows from the origin and two long, nearly parallel red arrows both generate the same dots. A yellow target point sits off the grid, and its nearest dot is circled as 'the secret'. Side cards explain that finding the closest dot is easy with the short arrows, hard with the long ones, and that real lattices have hundreds of dimensions.](/assets/images/lattice-crack-basics.svg)

Now ask: given a point that isn't on the grid, which grid point is closest? With short, nearly square arrows (the private key), you can round your way there. With long, skewed arrows (the public key), rounding sends you somewhere wrong. In two dimensions you can just look. In 768 dimensions you can't, and nobody has found an efficient way to search, on a classical computer or a quantum one. That is the bet behind lattice cryptography.

The version used in practice is called **Learning With Errors (LWE)**. Take a set of linear equations and add a small, secret error to each answer. Without the errors, it's school algebra. With them, the equations no longer agree with each other, and solving them turns out to be the closest-point problem in disguise.

![Two panels of four equations modulo 17. Left, without noise, the equations solve instantly by elimination to s1 = 4, s2 = 9. Right, each answer is shifted by an error of +1, -1, 0 or +1, the equations disagree, and recovering the secret becomes a lattice search. A strip explains that in ML-KEM the secret is the private key and the matrix plus noisy answers are the public key.](/assets/images/lattice-crack-lwe.svg)

## 3. The catch: structure

Plain LWE has a cost. The public matrix is huge, because every entry is an independent random number. FrodoKEM, which uses plain LWE, has a public key of 9,616 bytes at its smallest setting. To shrink that, designers add structure. Instead of a random matrix, they use a ring structure, where one row of n numbers, rotated round, describes a whole n × n block. ML-KEM and ML-DSA go one step further and use a small grid of such blocks. That grid is a **module lattice**.

Two numbers describe a module lattice:

- **n, the ring degree**: how big each block is. ML-KEM and ML-DSA fix n = 256.
- **k, the rank**: how many blocks per side. ML-KEM-512, -768 and -1024 use k = 2, 3 and 4. ML-DSA-44, -65 and -87 use 4, 6 and 8 rows.

![Three panels. Left: an 8 by 8 grid of independent random colours labelled unstructured LWE, FrodoKEM-640 public key 9,616 bytes, not touched by the attack. Middle: a ring matrix where each row is the one above rotated, so 8 numbers describe 64 entries. Right: a 2 by 2 grid of ring blocks labelled rank k = 2 and ring degree n = 256, the structure ML-KEM and ML-DSA use, with an 800-byte ML-KEM-512 public key.](/assets/images/lattice-crack-structure.svg)

Structure is why ML-KEM-512's public key is 800 bytes, not ten thousand, and why it's fast. It is also, as cryptographers have said for years, a handle an attacker might grab. Anthropic's result is the first time a model has grabbed it and shown the handle exists, at least in theory.

## 4. What the new algorithm does

In the README's Lean statement, paper 1 proves this: there is a quantum program that solves search Module-LWE, for almost every public matrix, within

**time = 2^(c · k⁸ · (log₂ n)²)**

for some constant c. The CIRG statement puts it the same way: n^(poly(k)·log n), which is n^O(log n) for a fixed rank k. That class is called **quasi-polynomial**.

The class matters more than the formula. Security people care about how the attacker's work grows as keys get bigger.

![Three curves on a log scale against problem size n. A flat green polynomial curve, a yellow quasi-polynomial curve that rises slowly, and a red exponential line that climbs steeply. Cards explain that Shor's algorithm against elliptic curves is polynomial, the new attack is quasi-polynomial for fixed rank, and the best known lattice attacks were exponential.](/assets/images/lattice-crack-growth.svg)

- **Polynomial** means bigger keys barely help the defender. This is Shor's algorithm against elliptic curves and RSA.
- **Exponential** means each extra bit of key doubles the attacker's work. This is where the best lattice attacks were.
- **Quasi-polynomial** sits in between. It is much closer to polynomial than to exponential in spirit.

So, asymptotically, this is a big deal. Aaronson called it "a major development in cryptanalysis, but not an imminent danger to current encryption". CIRG says the same thing more carefully: if the standards were scaled up in a certain way, "their quantum security would increase much more slowly than previously believed."

### Why it doesn't break anything today

Three things keep this result on paper.

**First, it scales in the wrong direction.** The speedup arrives as the block size n grows. The standards keep n at 256 and get stronger by adding blocks: raising k. In the formula, k is raised to the eighth power. CIRG's footnote: "ML-KEM and ML-DSA reach higher security levels by increasing the number of components (the rank k) while keeping n=256 fixed."

**Second, the constants are, in the papers' own word, galactic.** A galactic algorithm beats the old ones only on inputs too large to exist. At real parameters, the new attack is *slower* than the attacks we already had, and those were already out of reach.

![Schematic chart of attack cost against ring degree n. A red curve for previous best attacks starts low and rises steeply. A yellow line for Anthropic's algorithm starts much higher and rises slowly. They cross far to the right. A dashed line at n = 256 marks ML-KEM and ML-DSA, where the yellow line is far above the red one.](/assets/images/lattice-crack-galactic.svg)

**Third, the numbers.** CIRG used AI models to optimise the attack and estimate its cost. Their footnote: "even (say) 2^1000 quantum operations would be far below its cost for the smallest parameter sets (ML-KEM-512 and ML-DSA-44), even under assumptions favorable to the attacker." PQShield gives the same estimate.

![Horizontal bars on an exponent scale. All Bitcoin mining in a year is about 2^95 hashes. Brute-forcing AES-128 is 2^128. ML-KEM-512's NIST category 1 target is about 2^143 gates. Atoms in the observable universe are about 2^266. The new attack against ML-KEM-512 runs off the end of the chart, beyond 2^1000.](/assets/images/lattice-crack-scale.svg)

And all of it needs a large quantum computer, which CIRG notes is "far more costly to carry out than classical computation of comparable scale."

### What the papers explicitly don't claim

This list matters as much as the result:

- **No classical improvement.** CIRG: Anthropic "found no improvement in classical (non-quantum) attacks on any mainstream lattice cryptosystems of either flavor." Someone with ordinary computers gains nothing.
- **No quantum improvement on unstructured lattices.** FrodoKEM-style plain LWE is untouched, and papers 2 to 4 *strengthen* its foundations.
- **Nothing about RSA or elliptic curves.** Those were already broken by Shor's algorithm in theory, and still are.
- **NTRU is unsettled.** PQShield and Quantum Computing Report say paper 1 also recovers NTRU keys, which would bear on Falcon (FN-DSA). The CSA says neither the papers nor CIRG state that. I couldn't settle it from the primary sources, so treat it as open.

The honest discomfort comes from Aaronson, relaying a point about ML-KEM-512: at rank 2, the attack is impractical "merely" because the constants are galactic. His view: "Personally, I'm deeply uncomfortable with any cryptosystem whose security rests only on constant factors." And: "constants can be and very often are improved!" CIRG agrees: "It is reasonable to expect that the attack will be improved in the near future."

## 5. Why crypto panicked anyway

Look at the order of events. Bitcoin's low came *before* the papers were public.

![Hourly Bitcoin price from 29 November to 2 December 2026, with a high-low band. Price drifts from about $60,500 down to a low of $57,777 at 20:00 UTC on 30 November. A dashed line at 20:38 marks CoinDesk reporting the papers were not yet public, and another at 23:01 marks Anthropic's announcement post. Price then climbs to a high of $61,435 at 11:00 UTC on 1 December before easing back below $60,000.](/assets/images/lattice-crack-btc-timeline.svg)

The sequence, as best the sources allow:

1. **The rumour came first.** Bitcoin.com reports a weekend of speculation after Elon Musk repeated a rumour that a frontier lab had cracked RSA-2048, and Chamath Palihapitiya warned a day earlier that AI could crack Bitcoin. An analyst it quotes traces the "AI broke ECDSA" chatter to 15 November, the day before Anthropic briefed CIRG. Aaronson's blog shows the paper's title circulating as a hash before release.
2. **The low printed at 20:00 UTC on 30 November**, at $57,777 on Coinbase. CoinDesk's first story landed at 20:38 UTC under a headline saying researchers called Bitcoin and Ethereum safe. It noted the research "has not yet been publicly released."
3. **The bounce started within the hour.** The next candle closed near $58,900.
4. **Anthropic's announcement post** went out at 23:01 UTC. I read that time off the post's status ID; X encodes it there. Anthropic's words: "The results do not have practical, real-world consequences for today's security systems."
5. **The high was $61,435 at 11:00 UTC on 1 December**, up about 6% from the low.
6. **Coinbase's assessment came on 1 December**, during or after the rally, not before it.

So the story "the market sold the paper, then bought the clarification" doesn't quite fit the data. It sold a rumour about broken encryption into an already broken market. Then it bought back as soon as people could read what the result actually said. Coinbase's statement confirmed a rally that had already happened.

The context explains the overreaction. November was Bitcoin's worst month since June 2022. Fear & Greed sat at 10, and spot ETFs had a record outflow month (that note has the detail). A market at extreme fear doesn't need a real threat, just a headline that pairs "AI" with "broken encryption". Liquidations then made it worse in both directions. Bitcoin.com counts about $386 million liquidated across crypto in the following 24 hours, $269 million of it shorts: the bounce squeezed people who sold the rumour.

One oddity: Zcash. CoinDesk reports ZEC up about 10% to around $840. On Coinbase it went from about $778 at 20:00 UTC to $843 by 23:00. No outlet gave a reason, and I won't invent one.

## 6. What Bitcoin and Ethereum actually use

Here is the core of why the result is out of scope for the two largest chains. They use different maths.

![Table of systems, what they rely on, their maths family and whether this paper applies. Bitcoin spending (ECDSA and Schnorr on secp256k1), Bitcoin addresses and mining (SHA-256, RIPEMD-160), Ethereum accounts (ECDSA), Ethereum validators (BLS12-381) and the hash-based post-quantum proposals are all out of scope. Chrome and Cloudflare TLS and Signal or iMessage use ML-KEM and are in scope but galactic. Algorand's Falcon state proofs are not established. Ring-LWE FHE and lattice ZK should be watched.](/assets/images/lattice-crack-who-uses-what.svg)

- **Bitcoin signs transactions** with ECDSA and, since Taproot, Schnorr signatures (BIP340), both on the secp256k1 elliptic curve. Their security rests on the elliptic-curve discrete-log problem: given a public point, find the private number that made it.
- **Bitcoin hashes everything else.** Mining is SHA-256; classic addresses are a hash of the public key.
- **Ethereum accounts** use ECDSA on the same curve. **Ethereum validators** sign with BLS signatures on the BLS12-381 pairing curve. More elliptic curves.
- **Neither chain's post-quantum plan is built on lattices.** Coinbase: "Ethereum's post-quantum roadmap relies on hash-based signatures, while SHRINCS, a leading proposal for Bitcoin, uses the same approach. Bitcoin has not yet adopted the proposal."

Coinbase's summary: Anthropic's research "does not show a practical way to break those algorithms as they are used today, and it does not break Bitcoin or Ethereum." Bitcoin Core contributor Rob Hamilton told CoinDesk the paper has "zero impact to Bitcoin," because Bitcoin's post-quantum work has focused on "the better understood hash-based signatures." Cloudflare's Nick Sullivan listed it plainly: "No RSA break, no ECC break, no classical improvements to lattice-based crypto, no new attacks on ML-KEM/ML-DSA at claimed security levels."

### The irony: elliptic curves are the weaker lock

None of this means Bitcoin and Ethereum are quantum-safe. It means the opposite: the quantum threat to them is older, simpler and cheaper than this one. Zcash cryptographer Dev Ojha put it in five words: "The elliptic curves will break first."

![Three cards. Shor's algorithm from 1994 breaks ECDSA, Schnorr, BLS, RSA and X25519 in polynomial time and needs about 2,330 logical qubits for a 256-bit curve: the real risk for BTC and ETH. Grover's algorithm from 1996 only square-roots brute-force search, so SHA-256 keeps about 128-bit security: a nuisance. Anthropic's 2026 algorithm targets Module-LWE in quasi-polynomial time but needs over 2^1000 operations at real sizes, and Bitcoin and Ethereum don't use it: a theory result for the new locks.](/assets/images/lattice-crack-threats.svg)

Shor's algorithm breaks every elliptic curve both chains use, in polynomial time. A 2017 estimate by Roetteler and colleagues puts a 256-bit curve at about 2,330 *logical* qubits: error-corrected ones, each built from many physical qubits. No machine can do that today. But the target is real, it has been known since 1994, and the estimates have kept falling. Ethereum Foundation researcher Justin Drake told CoinDesk the curves "could plausibly stumble before qday, potentially as early as 2027 or 2028". That is his estimate, not a consensus one.

On Bitcoin, Shor's exposure is about public keys. A classic address only reveals a hash until its coins are spent, but the earliest pay-to-public-key outputs, any reused address, and Taproot outputs put the public key on-chain where a future quantum attacker could read it. On Ethereum, an account's public key can be recovered from any signature it has sent. That is the migration problem the chains are working on, with hash-based signatures. Anthropic's result doesn't change it.

Drake read the week as a vindication: "To the blockchain industry, this moment vindicates Bitcoin's and Ethereum's cautious hash-only roadmaps." He invited other chains to "leapfrog lattice-based signatures." CoinDesk also reports that the Ethereum Foundation brought its post-quantum programme forward to mid-2028 the week before. Vitalik Buterin was more measured. He noted that "Ring LWE, and its generalization module LWE, get hit, but regular LWE remained untouched," and that Ethereum needs "alternative programmable-cryptography-friendly primitives to build on, at least as a backup."

### Where crypto does touch lattices

The blast radius inside crypto is small but not zero:

- **Lattice-based signatures on-chain.** Algorand's state proofs use Falcon, which is built on NTRU lattices. Given the NTRU disagreement above, nobody can yet say whether this result applies.
- **FHE and lattice zero-knowledge proofs.** Many fully homomorphic encryption schemes, and some newer proof systems, use Ring-LWE for efficiency. Drake: "FHE, a heavy consumer of lattice assumptions, may suffer a significant setback." That is a long-run design question, not an emergency: the attack is still quantum and still galactic.
- **Every exchange, wallet and custodian connection.** TLS from your browser to an exchange probably already runs X25519 plus ML-KEM-768. That is the real overlap between crypto and this paper, and it leads to the next section.

## 7. The real story: a clock just started

The panic and the relief both looked at the wrong system. The paper doesn't threaten Bitcoin's signatures. It does put the first visible crack in the maths the rest of the internet is moving to. Chrome and Cloudflare ship ML-KEM hybrids by default. Signal and iMessage use Kyber, the scheme that became ML-KEM. Government migration plans are built on ML-KEM and ML-DSA. Before 30 November, the main argument for structured lattices was that nobody had found a way in. Now there is one, galactic for the moment.

CIRG's advice is direct. Don't stop migrating: "delaying the transition would prolong reliance on existing systems that can be broken with far fewer quantum resources than this new attack requires." Encrypted traffic recorded today can be decrypted once a Shor machine exists, so waiting has a cost. But migrate defensively:

- "choose the highest security level each application can support". Higher k pushes the attack's k⁸ cost up fastest.
- "encourage hybrids that combine schemes based on different mathematical foundations"
- "designing agile systems so that individual schemes can be replaced quickly"
- and, to NIST and other bodies: "prioritize standardizing additional public-key cryptosystems based on diverse designs, even at some cost in efficiency."

Hybrids are why today's deployed systems are fine even in a bad scenario:

![Diagram of an X25519 secret and an ML-KEM-768 secret combined by key derivation into one session key. A table shows classical attackers break neither; a Shor machine breaks X25519 but not ML-KEM; a practical lattice attack breaks ML-KEM but not X25519; only an attacker with both gets the key. A footnote says a quantum lattice attacker also has a quantum computer that runs Shor, so CIRG wants hybrids across different post-quantum families.](/assets/images/lattice-crack-hybrid.svg)

There is a subtlety in that table. Anyone who can run a quantum lattice attack also owns a quantum computer, and that computer runs Shor too. So against a quantum attacker, X25519 plus ML-KEM is only as strong as ML-KEM. That is why CIRG says *different post-quantum foundations*, not just "a hybrid". The candidates are known. HQC, a code-based scheme, was picked by NIST as a backup KEM in March 2025, and its final standard is still to come. SLH-DSA (FIPS 205) is a hash-based signature that has nothing to do with lattices, which is exactly what Bitcoin and Ethereum are betting on.

![Four cards. Bitcoin and Ethereum holders: nothing changes today; the Shor risk to elliptic curves did not move; avoid address reuse. Teams shipping ML-KEM or ML-DSA: keep migrating, choose ML-KEM-1024 and ML-DSA-87, keep hybrids, build crypto-agility. Standards bodies: standardise more diverse schemes such as HQC and SLH-DSA. Lattice-heavy crypto projects: watch whether the rank cost or constants come down.](/assets/images/lattice-crack-actions.svg)

## What to watch next

The useful question now isn't "is ML-KEM broken?". It's "which way is the gap closing?". Four signals would move this from theory towards engineering:

1. **The rank dependence.** The k⁸ term is what keeps ML-KEM-512, at k = 2, out of reach. Aaronson notes the impact on real schemes "might strongly depend on whether or not the rank dependence can be improved." If someone gets it to k² or removes it, the picture changes fast.
2. **The constants.** CIRG expects improvements. The test is whether they reach n = 256 or stay galactic.
3. **Any classical result.** So far the gain is quantum-only. A classical speedup would matter far more, because classical computers exist. CIRG's footnote mentions separate, slightly subexponential classical attacks on structured lattices from other work. That line is worth following too.
4. **NIST's response.** Watch for faster HQC finalisation, more diverse signatures in the additional-signatures round, or guidance favouring higher ML-KEM levels.

For Bitcoin and Ethereum, the thing to watch hasn't changed: logical-qubit counts on real hardware and Shor resource estimates, against the progress of hash-based migration proposals like SHRINCS. The Shor clock didn't move this week. The lattice clock started.

## The short version

- **What happened:** an internal Claude model found a quantum algorithm for search Module-LWE that runs in quasi-polynomial time for fixed rank. The proofs are machine-checked in Lean 4.
- **What it breaks today:** nothing. At ML-KEM and ML-DSA sizes it costs more than 2^1000 quantum operations, slower than older attacks. There is no classical improvement and no effect on unstructured lattices.
- **Why crypto sold:** an "AI cracked encryption" rumour landed in a market already at extreme fear. The low came before the papers were public, and the bounce began as soon as people read them.
- **Why BTC and ETH are out of scope:** they sign with elliptic curves (ECDSA, Schnorr, BLS) and hash with SHA-256 and Keccak, and their post-quantum plans are hash-based. Their real quantum risk is still Shor, and it is unchanged.
- **What actually changed:** structured lattices, the base of the internet's post-quantum migration, now have a known theoretical weak spot. Keep migrating, choose higher security levels, use hybrids across different maths, and build for swapping schemes out.

None of this is financial advice.

## Sources

- Anthropic, [`anthropics/formal-math` — lattices](https://github.com/anthropics/formal-math/tree/main/lattices): papers, Lean 4 formalisation and README (30 Nov 2026).
- Cryptography Incident Review Group, [Statement 1](https://cirg.org/statements/1/) (30 Nov 2026).
- PQShield, [Did Anthropic break PQC? No, far from it, and here is why](https://pqshield.com/publications/did-anthropic-break-pqc-no-far-from-it-and-here-is-why/) (1 Dec 2026).
- Cloud Security Alliance, [Structured-lattice monoculture: AI-found quantum attacks and PQC migration](https://labs.cloudsecurityalliance.org/research/csa-research-note-structured-lattice-monoculture-pqc-2026120/) (1 Dec 2026).
- Quantum Computing Report, [Anthropic publishes AI-discovered quasi-polynomial quantum algorithm for structured lattices](https://quantumcomputingreport.com/anthropic-publishes-ai-discovered-quasi-polynomial-quantum-algorithm-for-structured-lattices/) (30 Nov 2026).
- Hive Security, [Anthropic's lattice papers: a smaller margin under ML-KEM and ML-DSA](https://hivesecurity.gitlab.io/blog/anthropic-lattice-papers-ml-kem-margin-2026/) (1 Dec 2026).
- Scott Aaronson, [Shtetl-Optimized post](https://scottaaronson.blog/?p=10405) (30 Nov 2026).
- CoinDesk, [Anthropic's Claude discovers major cryptography breakthrough, but researchers say Bitcoin and Ethereum are safe](https://www.coindesk.com/tech/2026/11/30/anthropic-s-claude-discovers-major-cryptography-breakthrough-but-researchers-say-bitcoin-and-ethereum-are-safe) (30 Nov 2026); [Bitcoin reclaims $61,000, Zcash jumps 10%](https://www.coindesk.com/tech/2026/12/01/bitcoin-reclaims-usd60-000-zcash-jumps-10-as-anthropic-s-encryption-scare-proves-theoretical) (1 Dec 2026); [Ethereum researcher says Anthropic's AI finding vindicates Bitcoin's bet on hashes](https://www.coindesk.com/tech/2026/12/01/ethereum-researcher-says-anthropic-s-ai-finding-vindicates-bitcoin-s-bet-on-hashes) (1 Dec 2026).
- Bitcoin.com News, [Bitcoin fell below $58K over an AI encryption paper that broke 'nothing'](https://news.bitcoin.com/market-updates/anthropic-claude-lattice-papers-bitcoin-58k/) and [Bitcoin reclaims $61,000](https://news.bitcoin.com/market-updates/bitcoin-reclaims-61000-ai-encryption-scare-november-plunge/) (1 Dec 2026).
- Coinbase assessment via [Yahoo Finance](https://finance.yahoo.com/markets/crypto/articles/coinbase-says-anthropics-quantum-research-232400292.html) and [Bitcoin Sistemi](https://en.bitcoinsistemi.com/coinbase-says-anthropic-s-quantum-research-does-not-affect-bitcoin-and-ethereum/) (1 Dec 2026).
- NIST [FIPS 203](https://csrc.nist.gov/pubs/fips/203/final) (ML-KEM), [FIPS 204](https://csrc.nist.gov/pubs/fips/204/final) (ML-DSA), [FIPS 205](https://csrc.nist.gov/pubs/fips/205/final) (SLH-DSA); [NIST IR 8545](https://csrc.nist.gov/pubs/ir/8545/final) (HQC selection, March 2025).
- Roetteler, Naehrig, Svore, Lauter, [Quantum resource estimates for computing elliptic curve discrete logarithms](https://arxiv.org/abs/1706.06752) (2017).
- Price data: Coinbase Exchange BTC-USD, ETH-USD and ZEC-USD hourly candles, 29 Nov to 2 Dec 2026 (UTC).
