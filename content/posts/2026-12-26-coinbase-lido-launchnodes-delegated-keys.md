---
title: "Two Christmas crypto scares, and the validator you don't run"
date: 2026-12-26
series: cryptocurrency-blockchain
tags: [crypto, ethereum, staking, lido, coinbase, security, custody, revocation]
summary: "On Christmas Day Coinbase said a deposit bug had cost it some of its own cash, and Lido said it was moving stakers' ETH away from an operator whose systems were compromised. Only the second is about keys you handed to someone else, and so far it's a case of revocation working: 1,164 validators went dark in six minutes, on purpose. Getting the stake out will take three to four weeks. What you delegate when you stake, why leaving is slow, and what to ask anyone who holds your keys."
---

Two crypto security stories landed on Christmas Day. Coinbase said someone had used a bug to take company money. A few hours later, Lido said it was pulling stakers' ETH away from Launchnodes, one of the companies that runs its validators, after a break-in there.

I planned to write that these were the same failure: you hand over your keys, and nobody has practised taking them back. Then I read the sources, and most of that fell apart. The Coinbase one has nothing to do with keys. In the Lido one, somebody did take them back, and quickly.

Short version:

1. **Coinbase was a software bug.** It says the money was its own and no customer accounts were touched.
2. **No ETH is reported stolen at Lido.** It says there's no sign the validator keys were accessed.
3. **The validators that "went dark" were switched off on purpose.** Lido confirmed that overnight, after most of the news stories were written.
4. **Stopping took six minutes. Leaving takes three to four weeks.** That gap is the thing to understand about any delegated key.

Both stories are a day old, and neither company has published a full report. This isn't financial advice.

## Two incidents, two shapes

![Two panels. Coinbase: a bug in processing deposits broke; the money was Coinbase's own cash; customer accounts were not accessed, says Coinbase; the loss is described as a small amount, while trackers say 80 to 86 million dollars; the fix is to patch the bug. Launchnodes, for Lido: the operator's infrastructure broke; the money was stakers' ETH, about 289 million dollars; no sign of validator key access, says Lido; no theft reported, about 57 ETH lost to downtime; the fix is to move the stake off that operator.](/assets/images/dtr-two.svg)

**Coinbase** [says](https://forethreat.com/news/coinbase-deposit-bug-theft-dec-2026/) a "deposit processing bug" let someone take "a small amount" of its corporate cash, and that the bug is patched. It hasn't said how much, or how the bug worked. People watching the blockchain [counted about $80 million](https://cointelegraph.com/news/coinbase-christmas-day-exploit-user-funds-safe) leaving over several hours, and other counts go up to $86 million. Coinbase hasn't confirmed that those withdrawals were the theft.

If those counts are right, "small" is doing a lot of work. But this is the kind of loss you'd want a custodian to have: its own money, and its own problem.

**Launchnodes** is the one about delegation, so the rest of this is about that.

## What you hand over when you stake

If you stake ETH through Lido, you get a token called stETH. Lido passes the ETH to professional operators, who run the validators. You never pick the operator, and you may never have heard of them.

Every validator has two separate controls:

![Two panels. The signing key is held by the operator and online all day. It can sign blocks and votes, get the stake penalised and start an exit. It can't send the ETH anywhere. The withdrawal address is held by Lido's contract. It can receive the ETH when it leaves, force an exit since 2025, and move stake to another operator. It can't do the daily signing. A stolen signing key can damage the stake but can't carry it away.](/assets/images/dtr-keys.svg)

This is a good design. The operator gets the key that does the daily work, and that key can't move the money. When validators leave, the ETH goes to Lido's contract, whoever pressed the button.

A stolen signing key can still hurt. A thief could sign contradictory messages, which Ethereum punishes by destroying some of the stake and ejecting the validator. This is called slashing, and [it gets worse](https://ethereum.org/en/developers/docs/consensus-mechanisms/pos/rewards-and-penalties/) when many validators are slashed around the same time. That makes a large operator's keys useful for blackmail, even though they're no good for theft.

The right to force an exit is fairly new. Until Ethereum's Pectra upgrade in 2025, only the signing key could start one. The [proposal that changed it](https://eips.ethereum.org/EIPS/eip-7002) warned that an operator could hold someone's ETH "hostage". Before then, you could own the money and still be unable to fire the person looking after it.

## What happened at Launchnodes

The best source is [Lido's own forum thread](https://research.lido.fi/t/security-disclosure-launchnodes-precautionary-exits/12340). An analytics group called BlockPinned checked the blockchain and asked good questions, and a Lido contributor answered them.

- **23 December, 01:14 UTC.** 1,164 Launchnodes validators, holding 185,305 ETH, stop working within six minutes.
- **25 December, 14:47 UTC.** Lido announces a compromise of Launchnodes' infrastructure and says its validators are being moved out.
- **26 December, 02:10 UTC.** Lido confirms the validators are offline "as part of Launchnodes' containment efforts", and that the downtime was coordinated with Lido.

[The early coverage](https://cointelegraph.com/news/lido-operator-launchnodes-exit-ethereum-validators-security-breach) could only report that $289 million of validators had stopped two days before anyone was told, which sounds like a failure nobody noticed. It was the emergency stop.

I think it was the right call. An offline validator loses a little money each day, and the operator will be asked to pay that back. BlockPinned's estimate was 57 ETH by Saturday morning, about $90,000, and 320 to 340 ETH if nothing restarts before the exits finish. The top figure is 0.18% of the stake. Lido puts the effect on stakers at a yield of about 2.26% instead of 2.30%.

Launchnodes has paid before. In 2023, 20 of its validators were slashed, and it [covered the losses](https://research.lido.fi/t/slashing-incident-involving-launchnodes-validators-oct-11-2023/5631), about 28 ETH. It also [promised to cover](https://research.lido.fi/t/post-mortem-launchnodes-dc-outage-14-february-2026/11303) a data centre outage this February.

## Why leaving takes weeks

![Timeline. 23 December 01:14 UTC: 1,164 validators switched off, over six minutes. 25 December 14:47 UTC: Lido tells the public, two and a half days later. The validators stay offline while waiting to leave. 11 January: the consolidation queue ends, as it stands now. The last 704 validators are assumed to leave between then and 20 January, the late estimate. That makes three to four weeks until the last stake has moved.](/assets/images/dtr-exit.svg)

With a leaked password, you change it. A validator's signing key can't be changed, because the key *is* the validator's identity. The only way to retire the key is to retire the validator.

Ethereum limits how fast that can happen. If a huge share of validators could leave at once, the network's security could drop suddenly, so exits and transfers go through a queue. Lido is moving most of this stake straight to other operators, and it estimates about 20 days because that queue is long.

Turning the machines off doesn't cancel the keys. If someone did copy them, the copies would work until each validator has fully left. Lido says there's no sign of that. But "no indication" on day three of an investigation isn't the same as "no", and I'd guess that's why everything is being moved, not just restarted.

The queue was also set by everyone else who happened to be waiting. Nobody at Lido chose 20 days.

## Two clocks

Yesterday I wrote about [Claude's saved logins](/notes/2026-12-25-claude-saved-logins-who-revokes-them), where removing a login doesn't end a session that's already open. This is the same gap in a different system. There are two clocks: how long to stop the activity, and how long until the access is really gone.

![Table. Lido operator: stop using it in minutes; take back access in 3 to 4 weeks; the operator and Lido can do it. Claude's saved login: removing it blocks the next sign-in; an open session can last up to 7 days after last use; you can do it, and sooner on the site itself. A company's API key, a typical case: you stop using it when you notice; access ends as soon as you delete it; whoever has the admin login can do it.](/assets/images/dtr-clocks.svg)

In June I asked [who revokes a rogue agent](/notes/2026-06-17-agent-identity-revocation-problem) and didn't find a good answer. Staking has a better one than most agent systems do. The worker's key can't take the money. The owner can remove the worker without asking. The bill for downtime has someone's name on it. If I were giving an agent a budget, I'd copy those three things.

What staking doesn't give you is speed, or much of a say. As a stETH holder, you found out two and a half days later, and the advice was that no action was required.

I can see why Lido waited, since announcing a break-in while you're still containing it helps the attacker. I'd still like the post-mortem to say when the compromise was first spotted. BlockPinned has asked twice, and Lido says the details will come once the move is finished.

## What to ask anyone who holds your keys

This works for an exchange, a staking service or an AI agent:

1. **What's the worst this key can do?** Spend, damage, or only look? Prefer a setup where the key that works every day can't move the money.
2. **Can I remove them without their help?** If the answer needs their cooperation, assume you won't have it on the bad day.
3. **How long until it stops, and how long until it's really over?** Get both numbers. Ask what the second one looks like when there's a queue.
4. **What still works after I press the button?** Open sessions, copied keys, approvals you gave last year.
5. **Who pays, and is that written down?** Lido says Launchnodes "will be asked to reimburse stakers, following past precedents". A precedent is weaker than a contract.
6. **How will I find out?** And how long after they do?
7. **When did anyone last practise this?** For your own agents and API keys, try it once. Revoke one on a quiet afternoon, time it, and see what breaks.

For your own coins, the choice is still a trade. Holding them yourself removes the custodian and makes every mistake yours, as [the Ledger flaw](/notes/2026-12-14-ledger-nonce-flaw-vs-quantum) showed two weeks ago. If you do delegate, spreading it across providers means one bad Christmas doesn't reach all of it.

## About that $9 billion

Both stories were reported next to a scary total. [TRM Labs](https://www.trmlabs.com/resources/blog/a-record-year-for-crypto-hacks-with-nearly-usd-9-billion-stolen) counts nearly $9 billion stolen in 2026, up to 7 December. About 70% of that is one theft, the $6.36 billion taken from Binance in October, and TRM says nearly $3 billion of that had been recovered by November.

The number I'd watch is further down. TRM counted 180% more incidents than in 2025, while the median loss fell from $640,000 to $125,000. It thinks AI tools are making smaller targets worth the effort, though it can't measure how much. Launchnodes adds nothing to that total so far. Coinbase will, once it says how much.

## What I don't know

- **What was compromised at Launchnodes, how, or when it was noticed.** I didn't find a public statement from the company itself.
- **Whether any keys were copied.** Lido's wording is "no indication" so far.
- **What the Coinbase bug was,** or whether the $80 to $86 million is the real loss.
- **When the last validator leaves.** The January dates are BlockPinned's estimates and depend on the queue.

I read the Lido thread directly. Coinbase's statements were posted on X, and I've taken them from news reports.

## References

- Lido forum, [Security disclosure: Launchnodes precautionary exits](https://research.lido.fi/t/security-disclosure-launchnodes-precautionary-exits/12340), 25–26 December 2026
- Cointelegraph, [Lido operator Launchnodes to exit Ethereum validators](https://cointelegraph.com/news/lido-operator-launchnodes-exit-ethereum-validators-security-breach) and [Coinbase confirms exploit on Christmas](https://cointelegraph.com/news/coinbase-christmas-day-exploit-user-funds-safe), 25 December 2026
- ForeThreat, [Coinbase deposit processing bug](https://forethreat.com/news/coinbase-deposit-bug-theft-dec-2026/), 25 December 2026
- Ethereum, [EIP-7002: execution layer triggerable withdrawals](https://eips.ethereum.org/EIPS/eip-7002), [EIP-7251: consolidation](https://eips.ethereum.org/EIPS/eip-7251) and [rewards and penalties](https://ethereum.org/en/developers/docs/consensus-mechanisms/pos/rewards-and-penalties/)
- Lido docs, [WithdrawalVault](https://docs.lido.fi/contracts/withdrawal-vault)
- Lido forum, [Launchnodes slashing, October 2023](https://research.lido.fi/t/slashing-incident-involving-launchnodes-validators-oct-11-2023/5631) and [outage post-mortem, February 2026](https://research.lido.fi/t/post-mortem-launchnodes-dc-outage-14-february-2026/11303)
- TRM Labs, [A record year for crypto hacks](https://www.trmlabs.com/resources/blog/a-record-year-for-crypto-hacks-with-nearly-usd-9-billion-stolen), 14 December 2026
- Crypto Daily Brief, [26 December 2026](https://cryptodaybrief.com/en/daily/2026-12-26), where I first saw both stories
- Earlier notes: [Who revokes the rogue agent?](/notes/2026-06-17-agent-identity-revocation-problem), [Claude can hold your logins now](/notes/2026-12-25-claude-saved-logins-who-revokes-them), [The Ledger flaw](/notes/2026-12-14-ledger-nonce-flaw-vs-quantum)
