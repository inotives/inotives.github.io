---
title: "The Ledger flaw drained bitcoin while everyone watched quantum"
date: 2026-12-14
series: cryptocurrency-blockchain
tags: [crypto, bitcoin, security, hardware-wallets, cryptography, post-quantum]
summary: "In the first two weeks of December 2026 the crypto market priced a quantum attack that stole nothing, while a biased signing nonce in Ledger's SDK quietly leaked Taproot private keys. Estimates of what was taken run from about 1 to 11.5 BTC, with the first sweep dated 24 November, weeks before anyone was warned. This note covers what the flaw was, how the drain worked, the freeze talk around it, how the two risks compare in coins and dollars, and a custody checklist that covers both."
---

On Saturday 5 December Bitcoin printed $40,811 on Coinbase, its lowest price since January 2024. The [quantum washout note](/notes/2026-12-08-december-quantum-washout-data) covered why: a run of statements about cryptography, none of which named a coin or showed an attack. The Fear & Greed index was in single digits for most of the week that followed.

On the same Saturday, according to Galaxy Research's later count, someone swept 2.45 BTC out of Taproot addresses signed on Ledger devices. No quantum computer was involved. The coins left through a bias in how Ledger's software picked one random number per signature, a bug Ledger had patched on 12 November and wouldn't warn anyone about until 11 December.

That gap is the subject of this note. The theoretical threat got the headlines, the developer pledges and the migration deadlines. The actual money went out through an ordinary implementation bug in a signing app. Here is what the flaw was, who it touches, how the two risks compare when you put numbers on them, and what a custody setup that handles both looks like.

![Two timelines from 10 November to 15 December 2026. Quantum story: 2 December the NSA tells national security systems to migrate immediately; 3 December eight tech companies issue a post-quantum statement and Bitcoin falls 9% intraday; 5 December Anthropic and OpenAI issue their statement and Bitcoin prints a low of $40,811; 9 December the Fear and Greed index reads 5. Ledger flaw: 12 November Ledger ships Bitcoin app 2.6.0, described as a general security improvement; 24 November a 1.60 BTC sweep and 5 December a 2.45 BTC sweep, per Galaxy; 10 December Robert Clarke flags the flaw; 11 December Ledger confirms and names seven more apps; 12 to 13 December 1.586 billion KAS is swept and theft estimates reach 5.7 to 11.5 BTC. 29 days passed between the fix and the public warning.](/assets/images/lf-two-weeks.svg)

## A note on sources

Everything below is three to four days old and still moving. Ledger has promised a technical report and hasn't published it. I couldn't reach Ledger's own advisory or Galaxy's write-up directly, so Ledger's statements and Galaxy's numbers here come as quoted by CoinDesk, Bitcoin.com, Crypto Briefing and TokenPost, and I say which outlet carried what. Where only one outlet reports something, I flag it. Treat every loss figure as provisional.

## 1. What the flaw was

On Thursday 10 December, Robert Clarke, a developer behind the Satflow marketplace and the Qbit wallet, posted that Ledger devices on older software "can potentially compromise the Taproot private key under certain conditions". He held back the details, sent his evidence to Ledger's security team, and said a full write-up would wait until users had time to move funds. Ledger confirmed the issue the next morning.

The scope as Ledger described it: anyone who has *sent* bitcoin from a Taproot account (addresses starting `bc1p`) using a Ledger Bitcoin app older than 2.6.0. Receive-only Taproot addresses are fine. Native SegWit (`bc1q`), nested SegWit and legacy addresses are fine. The 24-word recovery phrase is not affected, and Ledger says neither the secure element nor its hardware random number generator is at fault.

The root cause sits in between. Per Ledger's statements as reported by Bitcoin.com, a function in Ledger's shared SDK converted the hardware RNG's output into signing nonces with a small statistical bias. The hardware produced good randomness; the code that mapped it into the range a nonce needs did not map it evenly. Because the function lives in the SDK rather than the Bitcoin app, Ledger widened the warning on 11 December to seven more apps: Kaspa, Qtum, Acre, Babylon Vault, Core, Hashi and Solar. The fixes shipped quietly. Bitcoin app 2.6.0 came out on 12 November with release notes that called it a "general security improvement". Nothing mentioned Taproot, nonces, or moving funds. That's 29 days between a fix and a warning, and Galaxy's count puts the first sweep inside that window.

### Why a slightly biased number gives up the key

A Schnorr signature, the kind Taproot uses, is one line of arithmetic:

`s = k + e·x  (mod n)`

`s` and `e` are published in every signature. `x` is the private key. `k` is the nonce: a number that has to be fresh, secret and uniformly random for every signature. If `k` is perfect, `s` tells you nothing about `x`. If `k` leaks entirely, one signature gives up the key. Reuse `k` once and two signatures give it up.

A bias sits between those. Each signature then carries a sliver of information about `x`, too little to use alone. Collect enough signatures from the same key and the slivers add up. Turning them into a key is a known problem in cryptanalysis, the *hidden number problem*, and lattice-reduction tools solve it routinely once there are enough samples. Researchers quoted in the coverage put "enough" at roughly 50 to 55 signatures from one key. Galaxy used "over 55" as its cut-off.

![Diagram. A Schnorr signature computes s equals k plus e times x, mod n, where s and e are public, x is the private key and k is a one-time random nonce. Left, an illustrative histogram of a fair nonce with every value equally likely, so s reveals nothing. Right, an illustrative biased nonce where low values are slightly more likely, so each signature leaks a sliver of x. Below, a pipeline: one signature is useless alone; about 50 to 55 signatures from the same key, per researcher estimates; lattice reduction solves the hidden number problem; the attacker recovers private key x. Ledger has not published the size of the bias.](/assets/images/lf-nonce-leak.svg)

The histogram in the figure is illustrative. Ledger hasn't said how big the bias was, and nobody outside has published a reproduction yet.

Two details make it worse than it sounds. Every signature ever made from a Bitcoin address is public forever, so the attacker doesn't need to see anything happen live. They can mine the whole chain for keys that have signed often enough, at leisure. And updating the app doesn't help coins that stay where they are: the leaked signatures are already on-chain. That's why the guidance is "move", not "update".

BIP-340, the Schnorr spec, recommends deriving the nonce deterministically from the private key, the message and some extra randomness, precisely so that a weak RNG can't sink a signature. One outlet quotes OneKey's CEO saying Ledger fed hardware randomness into the nonce directly instead. Only that one outlet carries the claim, so I'd wait for Ledger's report before leaning on it.

### Why the next address isn't enough

Ledger's advice includes a line that surprised people: "The next address in the same Taproot account is not enough." Move to a different account, or to a `bc1q` address.

Ledger hasn't explained it publicly, but standard wallet key derivation does. Receive addresses in a BIP-32 account are *non-hardened* children of the account key. Anyone who holds one child's private key plus the account's extended public key can compute the parent private key, and from it every sibling address. Extended public keys aren't on-chain, but they get pasted into watch-only wallets, portfolio trackers and tax tools. Treat a leaked address key as a leaked account. That's my reading, not Ledger's statement.

## 2. How the drain happened, and how much

The attack is patient rather than clever. Scan the chain for Taproot keys that have signed 55-plus times, run the lattice step, sweep whatever is left. Heavy signers are the obvious victims: marketplace and Ordinals traders, people consolidating UTXOs from one address, anyone who treated a single `bc1p` address as a checking account.

Five counts of the damage are circulating, and they don't agree:

![Horizontal bar chart of estimates of bitcoin stolen through the Ledger nonce flaw: Ledger, as reported on 11 December, about 1 BTC in transactions consistent with exploitation; Galaxy's first count 1.1 BTC from 22 Taproot addresses; Galaxy revised on 13 December to 5.67 BTC across 25 sweeps; Bitquery about 8 BTC; Robert Clarke of Satflow 11.5 BTC, plus about 22 BTC of Ordinals and Runes. For comparison, Galaxy's exposure ceiling is about 1,211 BTC in about 51,855 heavily reused Taproot addresses across all signing devices.](/assets/images/lf-loss-estimates.svg)

- **Ledger**, per Crypto Briefing on 11 December: about 1 BTC in transactions linked to possible exploitation. Ledger has since said it is reviewing user losses case by case through support. It hasn't published a total.
- **Galaxy Research**, first count: 22 Taproot addresses emptied, about 1.1 BTC. Revised on 13 December to 25 sweeps and 5.67 BTC, including 1.60 BTC on 24 November and 2.45 BTC on 5 December.
- **Bitquery**: about 8 BTC in suspected thefts (Bitcoin.com only).
- **Robert Clarke**, Satflow: about 11.5 BTC, plus Ordinals and Runes worth roughly 22 BTC at floor prices. He says the figure may change. Bitcoin.com notes the two numbers shouldn't simply be added.

The spread reflects method more than disagreement. A sweep from a reused Taproot address that signed 60 times looks the same on-chain whether the owner is panicking or a thief is collecting. Galaxy counts conservatively; Clarke sees the Ordinals side from inside a marketplace. The 24 November sweep matters more than any of the totals, though. If Galaxy's attribution holds, someone was exploiting this a fortnight before the public heard about it, and twelve days after the fix shipped.

The exposure ceiling is a different kind of number. Galaxy found about 51,855 Taproot addresses holding 1,211 BTC that had signed often enough to be at risk. That counts every signing device, not only Ledgers, so it's an upper bound and not an inventory.

### The Kaspa sweep

The biggest single movement wasn't bitcoin. On 12 December a Kaspa wallet tracked as "Entity X" (about 68 signatures from one address) sent roughly 1.586 billion KAS, about $37 million and 5.7% of circulating supply, to an address linked to Unlost.money. The attached on-chain message framed it as a protective sweep against active attacks on Ledger's Kaspa app, and Unlost.money said owners can reclaim funds after identity checks without handing over seeds. By midday it reported 15 addresses swept. Whether the owner agreed to any of this hasn't been verified, and Ledger hasn't confirmed the link. Kaspa's team stressed the protocol itself wasn't compromised, and warned that anyone offering to recover lost coins is probably a scammer.

## 3. The freeze talk, and who it affects

The headline version of this story says the flaw "prompted a freeze proposal". I couldn't find one. No BIP, no Ledger request and no exchange statement proposes freezing the stolen bitcoin. What exists is three different things that get called freezing, and the differences matter.

**Marketplace-level containment.** Satflow, per TokenPost, is "discussing how to handle the stolen assets with other trading platforms and liquidity providers". For Ordinals and Runes that's the only lever there is: marketplaces can refuse to list stolen inscriptions, and exchanges can freeze deposits if they spot the coins. Separately, 109 wallets moved more than 6,300 inscriptions to safety. It affects thieves trying to cash out through regulated venues. It does nothing on-chain.

**Unilateral "protective custody".** The Kaspa sweep is the other model: someone who can compute the leaked keys moves the coins first and offers them back. It's a rescue if the owner wanted it and a theft with good manners if not, and from the chain you can't tell which. It affects every holder of an exposed key, whether or not they asked.

**The only freeze proposal on Bitcoin's table is about quantum.** BIP-361, the draft published in April by Jameson Lopp and five co-authors, would phase out ECDSA and Schnorr signatures after a post-quantum migration. About three years after activation, coins couldn't be sent *to* vulnerable addresses. About two years after that, coins still sitting in them would be frozen. It's a draft, it depends on BIP-360, and critics call it confiscation. Estimates of the coins it would touch range from about 5.6 to 6.7 million BTC.

Put those side by side and the irony is plain. The one freeze anyone has written up protects against an attack that has taken nothing. For a bug that is draining keys right now, Bitcoin has no freeze mechanism at all, and nobody serious is proposing one. Users get one defence against the Ledger flaw: move first.

## 4. Quantum risk and implementation risk, priced

The two risks have very different shapes, and the market priced only one.

![Log-scale bar chart in bitcoin. Quantum-vulnerable bitcoin with public keys on-chain, about 6.5 million per Standard Chartered; one 2009 miner moved 17,050 BTC out of exposed addresses on 3 to 7 December and sold nothing; Galaxy's Taproot nonce exposure ceiling is about 1,211 BTC; stolen through the Ledger flaw, 5.7 to 11.5 BTC; stolen through a quantum attack, zero. At about $47,700 the Ledger thefts are roughly $0.27 million to $0.55 million, while Bitcoin's fall from $59,600 on 30 November to about $47,700 on 12 December took roughly $240 billion off its market value.](/assets/images/lf-priced-vs-taken.svg)

**Quantum risk is huge in exposure and zero in realised losses so far.** Standard Chartered puts about 6.5 million BTC in addresses whose public keys are already on-chain, and cited that number when it cut its targets on 4 December. Nobody has demonstrated an attack. The market response was a roughly 20% drop from the 30 November close to around $47,700 on 12 December, which is something like $240bn of market value on a ~20M BTC supply. The holders who acted on the risk directly, like the 2009 miner who moved 17,050 BTC out of exposed addresses, moved coins and sold nothing.

**Implementation risk is small in exposure and real in losses.** Galaxy's ceiling is 1,211 BTC, about 0.02% of the quantum-exposed pool. Thefts so far are 5.7 to 11.5 BTC by the two most-cited counts, about $0.27M to $0.55M at $47,700. In dollars, the market's fall was somewhere between 400,000 and 900,000 times the thefts. But the theft bar is the only one on the chart that represents coins somebody actually lost.

Neither number is the right "price" on its own. Quantum exposure needs a probability and a date before it means anything, and the developers who signed the 3 December pledge said they knew of no concrete attack. Implementation bugs come with no warning, but historically they keep turning up, and each one is bounded by how a specific device was used. The lesson I take: the expected loss from the boring risk was larger this month than from the famous one, and the famous one moved the price.

Hardware-wallet risk mostly sits in the code between the secure element and the chain, and in how people use their keys:

![Six layers of a hardware wallet from top to bottom: how you use it; address type; signing app and SDK; device OS and firmware; secure element and RNG; seed and entropy. The quantum threat targets the address type layer, where P2PK, Taproot and reused addresses expose a public key, and is amplified by usage. The Ledger nonce flaw broke in the signing app and SDK layer, was amplified by usage through repeated signing, was patched through the firmware and app update path, and did not involve the secure element, RNG hardware or the seed.](/assets/images/lf-risk-stack.svg)

Hardware-wallet marketing leans on the bottom two layers: certified secure elements, true RNGs, seeds that never leave the device. All of that held up this month. The failure was in the signing app, an ordinary piece of software that ships updates like any other. What turned a small bias into stolen coins was the top layer: one key signing dozens of times.

## 5. A custody checklist that covers both

The useful finding is that the two threats share a weak point. Quantum risk grows with how long a public key sits exposed on-chain. Nonce risk grows with how many signatures one key makes. Habits that limit both protect you whichever attack shows up first.

**Do now, if you ever used a Ledger:**

1. Update Ledger OS and every app, then check whether any Taproot account has *sent* bitcoin on a Bitcoin app older than 2.6.0. If so, move the funds to a new account or a `bc1q` address. Ledger's fuller advice is a new seed generated on an updated device.
2. Do the same for Kaspa, Qtum, Acre, Babylon Vault, Core, Hashi and Solar accounts that signed many times from one address.
3. Don't hand a seed, a key or an "identity check" to anyone offering to recover lost coins.

**Habits that hold for both threats:**

4. **Treat signatures as a budget.** A key that signs once and moves on can't leak through a nonce bias and keeps its public key exposed for a short time. Spend to a fresh change address, and rotate long-lived hot addresses deliberately.
5. **Keep cold coins cold.** Coins that rarely sign rarely leak. Split a small spending wallet, which signs often and holds little, from storage that signs a few times a year.
6. **Prefer address types that hide the key until spent.** An unused `bc1q` address shows only a hash of its public key. Taproot outputs show the key itself, which matters for quantum and not for this bug. Ledger's advice to move to `bc1q` happens to help with both.
7. **Spread implementation risk.** A 2-of-3 multisig across devices from different vendors means one vendor's signing bug leaks one key, not the coins.
8. **Read release notes skeptically.** "General security improvement" was this bug's only announcement for a month. Update promptly; don't wait for the blog post.
9. **Inventory your exposure.** Know which of your addresses are P2PK, Taproot or reused, and how many times each has signed. You'll need the same list when post-quantum addresses arrive and everyone has to migrate.
10. **Rehearse the move.** Both threats end the same way: move coins quickly to a new key type. A custody setup where that is a tested ten-minute job is ready for this month's bug and for BIP-360.

Quantum was the right thing to plan for. It's also months to years away, with drafts, deadlines and plenty of public argument ahead. The Ledger bug was already running underneath the worst week of the year. The money didn't leave through the threat everyone was watching. It left through code that had sat in people's devices since long before December.

Nothing here is financial advice, and the loss figures will change once Ledger publishes its report and Clarke publishes his.

## References

- CoinDesk, "Bitcoin users warned to move funds from older Ledger wallets after reports of stolen coins", 11 December 2026 — [coindesk.com](https://www.coindesk.com/tech/2026/12/11/bitcoin-users-warned-to-move-funds-from-older-ledger-wallets-after-reports-of-stolen-coins)
- Bitcoin.com News, "Ledger confirms Taproot bug, urges users to move bitcoin now", 11 December 2026 — [news.bitcoin.com](https://news.bitcoin.com/security/ledger-confirms-taproot-bug-urges-users-to-move-bitcoin-now/)
- Bitcoin.com News, "Ledger bug fallout deepens as Bitcoin thefts mount and $37M in KAS moves", 13 December 2026 — [news.bitcoin.com](https://news.bitcoin.com/security/ledger-bug-fallout-deepens-as-bitcoin-thefts-mount-and-37m-in-kas-moves/)
- Crypto Briefing, "Ledger ties about one bitcoin to potential exploit of Taproot security flaw", 11 December 2026 — [cryptobriefing.com](https://cryptobriefing.com/ledger-one-bitcoin-taproot-exploit/)
- Crypto Briefing, "Ledger says private key flaw in eight apps drained some Bitcoin Taproot accounts", 13 December 2026 — [cryptobriefing.com](https://cryptobriefing.com/ledger-private-key-flaw-taproot-accounts/)
- TokenPost, "Ledger vulnerability linked to 11.5 BTC losses and 22 BTC in assets", 12 December 2026 — [tokenpost.com](https://www.tokenpost.com/news/technology/73997)
- Cryptonews, "Ledger widens key-flaw warning to seven more apps including Kaspa and Qtum" — [cryptonews.com](https://cryptonews.com/news/ledger-key-flaw-widens-seven-apps/)
- Kaspa.news, "Largest Kaspa wallet emptied through a Ledger bug" — [kaspa.news](https://kaspa.news/articles/largest-kaspa-wallet-emptied-through-a-ledger-bug-an-ai-agent-says-it-holds-the-1-59-billion-kas-for-the-owner)
- Galaxy Research on X, initial and revised counts — [x.com/glxyresearch](https://x.com/glxyresearch/status/2131256199534280881) and [revision](https://x.com/glxyresearch/status/2131439309857169701)
- Robert Clarke on X — [x.com/robertjfclarke](https://x.com/robertjfclarke/status/2131155113192329631)
- BIP-340, Schnorr signatures for secp256k1 (nonce generation) — [github.com/bitcoin/bips](https://github.com/bitcoin/bips/blob/master/bip-0340.mediawiki)
- BIP-32, hierarchical deterministic wallets (non-hardened derivation) — [github.com/bitcoin/bips](https://github.com/bitcoin/bips/blob/master/bip-0032.mediawiki)
- CoinDesk on BIP-361, 15 April 2026 — [coindesk.com](https://www.coindesk.com/tech/2026/04/15/bitcoin-developers-are-trying-to-build-quantum-defenses-your-coins-could-pay-the-price)
- Breitner and Heninger, "Biased Nonce Sense: lattice attacks against weak ECDSA signatures in cryptocurrencies", 2019 — [eprint.iacr.org/2019/023](https://eprint.iacr.org/2019/023)
- [December's quantum washout, read as data: fear at 2, $9bn realised in two days](/notes/2026-12-08-december-quantum-washout-data)
- [Post-quantum migration, for real: what Anthropic and OpenAI's 2027 deadline means for your systems](/notes/2026-12-07-post-quantum-migration-2027-deadline)
- [The lattice crack: what Anthropic's quantum result does — and doesn't — break](/notes/2026-12-02-lattice-crack-anthropic-quantum-result)
