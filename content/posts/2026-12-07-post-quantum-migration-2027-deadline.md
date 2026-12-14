---
title: "Post-quantum migration, for real: what Anthropic and OpenAI's 2027 deadline means for your systems"
date: 2026-12-07
series: cryptocurrency-blockchain
tags: [post-quantum, cryptography, ml-kem, ml-dsa, tls, pki, crypto-agility, security-engineering, anthropic, openai, nsa, bitcoin]
summary: "On 5 December Anthropic and OpenAI said they had found weaknesses in some of the cryptography that protects the internet, and pulled their own post-quantum migration into the first half of 2027. Chrome had already set 15 March 2027 to stop trusting ECDSA P-256 certificate authorities, and Mozilla wrote of a 'substantial advance in classical cryptanalysis'. This is the engineering piece the two lattice notes weren't: who set which deadline, what ML-KEM and ML-DSA migration touches in a real stack, hybrid versus cutover, a crypto-agility checklist, what breaks first, and what Bitcoin's weekend says about panic versus preparation."
---

The [first lattice note](/notes/2026-12-02-lattice-crack-anthropic-quantum-result) was about maths: a quantum attack on structured lattices that is real in theory and galactic in practice. The [second](/notes/2026-12-04-lattice-crack-repriced-market-panic) was about markets: a government warning with no details, and a 14% Bitcoin sell-off that mostly came from liquidations. Both ended in roughly the same place. Nothing deployed was broken, and the migration clock had started.

This week the clock got dates. On Thursday 3 December, Google said Chrome will stop trusting certificate authorities with ECDSA P-256 keys from 15 March 2027. The same day, Mozilla wrote that it understood "there has been a substantial advance in classical cryptanalysis of at least one widely deployed public-key cryptosystem." On Saturday 5 December, Anthropic and OpenAI published a joint statement. Researchers at both companies had found weaknesses "in some of the cryptography that protects the internet" while testing unreleased models, and both are moving their own post-quantum migration from "several years out to the first half of 2027."

That's no longer a maths story or a market story. It's a project plan with a deadline. This note is the engineering piece. It covers who set which deadline, what has to change in a real stack, when to use a hybrid and when to cut over, and what breaks first. It ends with what Bitcoin's weekend says about the difference between panic and preparation.

## A note on sources

The Anthropic/OpenAI statement, Google's Chrome post, Mozilla's post, Cloudflare's measurements and OpenSSH's documentation are all primary sources. I read each one directly. The NSA guidance of 2 December is quoted from the [previous note](/notes/2026-12-04-lattice-crack-repriced-market-panic), which relied on The Record, Fortune and The Block.

The report that the NSA asked AI labs to pause cryptography research is **second-hand**. I couldn't reach a primary story. What I could read attributes it to a 3 December report, variously credited to the New York Times or Reuters. No company or agency had commented on the record by the time of writing. I mark it as reported throughout.

I don't know which system the labs' weaknesses affect. Nobody has said. Where I point at P-256 below, it's an inference from public actions, mainly Chrome's and Mozilla's. It isn't a disclosed fact.

Bitcoin prices are Coinbase BTC-USD hourly candles in UTC, the same series as the earlier notes.

## 1. The deadline, and who actually set it

The headline version is "AI labs set a mid-2027 deadline". Read the documents and you find several deadlines from several parties, each covering different systems:

![Two timelines. In the next seven months: on 2 December the NSA told national security systems to migrate "immediately"; on 5 December Anthropic and OpenAI pulled their own migration into the first half of 2027; Bitcoin developers reportedly aim for post-quantum proposals by the end of January; on 15 March 2027 Chrome stops trusting ECDSA P-256 CA keys; by 30 June the labs' own systems are migrated, critical systems earlier. In the long view: HQC's final standard is expected in 2027, Ethereum's post-quantum programme targets mid-2028, Cloudflare targets full post-quantum security in 2029, CNSA 2.0 requires post-quantum-only software and firmware signing by 2030 and web, cloud and OS use by 2033, and the June 2026 executive order sets 2035 for full federal migration.](/assets/images/pq-deadlines-timeline.svg)

| Who | What they said | Covers | Date |
| --- | --- | --- | --- |
| **Anthropic and OpenAI** | Migration of "our own systems" brought forward to H1 2027, "with critical systems finishing migration earlier" | Their own infrastructure only | First half of 2027 |
| **Google Chrome** | Will stop trusting CA keys using ECDSA P-256; "a full-page interstitial" after that | Every site whose certificate chain includes a P-256 CA | 15 March 2027 |
| **Mozilla** | Accelerating its timeline; preferring hybrid ML-KEM, promoting P-384 ahead of X25519 and P-256 where hybrid is unavailable | Firefox, and its plans for the Web PKI | No date given |
| **NSA** | National security systems should "immediately accelerate" their move to post-quantum cryptography | Classified and military systems, and their contractors | No new date; existing 2030–2035 schedule |
| **NSA (reported)** | Asked labs to pause cryptography research and route further work through small groups coordinating with the agency | AI labs | Unconfirmed |

Three things stand out.

**The labs' deadline is about their own house.** The joint statement doesn't tell anyone else to finish by mid-2027. Its advice to everyone else is to take "the steps the NSA has laid out". The statement also explains why the labs are moving fast: "American labs are not the only research labs." If an unreleased model can find a weakness, someone else's model can too. The companies say they have restricted access to the findings and won't publish methods or timelines.

**The hardest external deadline is a browser's, and it's about a classical curve.** Chrome's 15 March date is the only one in this list that will break things for ordinary websites if missed. It doesn't mention quantum computers at all. It targets ECDSA P-256 at the certificate-authority level.

**The weaknesses are probably classical, which is why the dates are months away rather than years.** The labs say the weaknesses are "in the underlying mathematics and have always existed," that they don't affect NIST's post-quantum standards, and that they are unrelated to Anthropic's lattice papers. Mozilla says it understands there has been an advance in *classical* cryptanalysis, which would mean no quantum computer is needed. It describes the result as an "immediate but narrow threat" to high-value targets: within reach of well-resourced state actors, not of everyone. It adds that P-384 and RSA-4096 "are not believed to be at immediate risk from the latest advance." Unnamed sources quoted by GNcrypto said the findings did not compromise RSA-2048. Put those together with Chrome's choice of target and the most likely candidate is P-256. That remains an inference. The former NSA cybersecurity director Rob Joyce summed up the tone: "This is a strategic call to arms. It is not a tactical emergency."

That changes the shape of the job. The migration now has two halves:

1. **Post-quantum migration**, which protects against Shor's algorithm and against recorded traffic being decrypted later. This is the long project, and ML-KEM and ML-DSA are its tools.
2. **Classical hardening**, which moves off whatever is weak right now: P-256 most likely, perhaps RSA-2048. It means going up to P-384 or larger RSA until the post-quantum pieces land. This is the short project, and it has the March deadline.

Hybrids make the overlap manageable, as section 3 shows.

## 2. What ML-KEM and ML-DSA migration touches in a real stack

Cryptography appears in more places than "the TLS certificate". In a typical web company's stack, the work falls into the places below. Each has different urgency, ownership and difficulty:

![Table of nine components. Browser to edge TLS: key exchange, X25519MLKEM768 hybrid, about 70% of browser traffic at Cloudflare, now. Edge to origin and APIs: key exchange, hybrid ML-KEM over TLS 1.3, about 15% of origins Cloudflare reaches, now. Web certificates: signatures, P-256 CAs to P-384 or RSA now and Merkle Tree Certificates later, Chrome deadline 15 March 2027. Service mesh and mTLS: both, hybrid key exchange and a re-keyed internal CA, you own both ends so it's the easiest win, 2027. SSH: key exchange, mlkem768x25519-sha256, default since OpenSSH 10.0, done if both ends run it. VPN and IPsec: ML-KEM via IKEv2 additional key exchanges, vendor firmware dependent, 2027. Code and firmware signing: ML-DSA, or LMS/XMSS for firmware, roots of trust live 10 years or more, start now. Tokens such as JWT and SAML: short-lived, classical acceptable for now, watch the JOSE and COSE specs, later. Data at rest and backups: AES-256 is fine, rewrap keys wrapped with RSA or ECC, 2027.](/assets/images/pq-stack-map.svg)

The useful split is **key exchange** versus **signatures**, because their threats work on different clocks.

**Key exchange is urgent everywhere, because of recorded traffic.** An attacker can record an encrypted session today and decrypt it once they can break the key exchange, whether that takes a quantum computer in the 2030s or a classical advance this year. Traffic you send today under X25519 or P-256 alone is exposed for as long as its contents matter. ML-KEM fixes that, and it's cheap to deploy because both ends negotiate it automatically.

The edge is already in good shape. Cloudflare reported in September that about 70% of browser traffic reaching its network uses hybrid ML-KEM. Mozilla says 52% of Firefox TLS handshakes already do. OpenSSH has used `mlkem768x25519-sha256` by default since version 10.0 in April 2025. From 10.1 it warns: "connection is not using a post-quantum key exchange algorithm."

The gap is behind the edge. Cloudflare's own figure is that "just about 15% of origins that Cloudflare connects to use hybrid ML-KEM." That covers the connections from the CDN to your servers, from your services to each other, from your jobs to third-party APIs, and from your partners to you. Browsers solved their part by shipping updates to everyone at once. Your fleet doesn't update that way.

The libraries mostly already support it. OpenSSL 3.5 (April 2025) supports ML-KEM, ML-DSA and SLH-DSA and offers the hybrid group by default. Go 1.24 enables `X25519MLKEM768` by default in `crypto/tls`. JDK 24 added ML-KEM and ML-DSA APIs; check your Java version's TLS support separately. In most stacks the work is upgrading runtimes and removing hard-coded group lists, not writing cryptography.

**Signatures are urgent where keys live for years.** A forged signature only helps an attacker while the key is still trusted. A five-minute JWT signed with ES256 is a small target. A firmware root of trust burned into a device that ships for ten years is a large one. That's why the NSA's guidance singled out firmware signatures and hardware roots of trust. It's also why NSA's CNSA 2.0 schedule requires post-quantum-only software and firmware signing by 2030, earlier than most other categories. For firmware it specifies the stateful hash-based schemes LMS and XMSS.

**Web certificates are the awkward middle.** They're signatures, so recorded traffic doesn't threaten them. But they're the one signature system with a hard deadline in four months, and post-quantum certificates aren't ready.

## 3. Hybrid versus cutover

### Why key exchange went hybrid first and certificates didn't

The reason is bytes:

![Key exchange sizes, client share and server reply: X25519 32 and 32 bytes; ML-KEM-768 1,184 and 1,088; X25519MLKEM768 1,216 and 1,120. Signature sizes, public key and signature: ECDSA P-256 64 and 64; RSA-2048 256 and 256; Falcon-512 897 and 666; ML-DSA-44 1,312 and 2,420; ML-DSA-65 1,952 and 3,309; ML-DSA-87 2,592 and 4,627; SLH-DSA-128s 32 and 7,856. Authentication bytes per TLS handshake, about two public keys and five signatures: ECDSA P-256 0.4 KB, RSA-2048 1.8 KB, ML-DSA-44 14.7 KB, ML-DSA-65 20.4 KB. One TCP packet carries about 1.4 KB. The fix being built is Merkle Tree Certificates; Chrome expects CA availability early in 2027, and Mozilla says no publicly trusted post-quantum CA exists yet.](/assets/images/pq-wire-sizes.svg)

A hybrid key exchange adds about 2 KB to a handshake. That's enough to push the ClientHello past a single packet, which broke some middleboxes and servers when browsers first turned it on. It's still small enough to ship. A certificate chain signed with ML-DSA adds well over 10 KB to every new connection: two public keys and five signatures (the leaf and intermediate certificates, two certificate-transparency timestamps and the handshake signature itself). On a mobile connection that's measurable latency, on every handshake.

So the web isn't simply swapping ECDSA for ML-DSA inside today's certificates. Chrome and Mozilla are both backing **Merkle Tree Certificates**, which batch many certificates under one signed tree so that each handshake carries a short proof instead of a full chain of large signatures. Chrome says it's working with CAs "to ensure availability very early next year." Mozilla says "there are no publicly trusted post-quantum certificate authorities" yet. Until MTCs ship, the classical side of the web PKI has to be hardened, not replaced.

### The decision, component by component

| Where | Recommendation | Why |
| --- | --- | --- |
| TLS key exchange | **Hybrid now**: `X25519MLKEM768`. Use `SecP384r1MLKEM1024` where you need a higher level | Protects against both a lattice surprise and a classical one. Cloudflare calls X25519MLKEM768 "the only recommended algorithm for post-quantum encryption" in TLS 1.3 |
| TLS fallback (no hybrid) | **Harden**: prefer P-384 over X25519 and P-256 | Mozilla's interim ordering. Avoid the `SecP256r1MLKEM768` hybrid for now, since its classical half is the suspect curve |
| Public web certificates | **Harden by 15 March**: get a chain with no P-256 CA key. Then MTCs | Chrome's deadline. Post-quantum certificates aren't publicly available yet |
| Private PKI / mTLS | **Pilot post-quantum certificates now** | You control both ends. Firefox supports post-quantum authentication for private PKI, and Cloudflare origins can use ML-DSA-44 certificates |
| SSH | **Hybrid, already**: make sure `KexAlgorithms` doesn't remove it | Default since OpenSSH 10.0. Fix the servers that trigger the 10.1 warning |
| Code signing | **Dual-sign** (classical + ML-DSA) during transition | Old verifiers keep working while new ones check the post-quantum signature |
| Firmware roots | **Cut over at the next hardware revision**: LMS/XMSS or ML-DSA-87 | You can't hybrid a mask ROM. CNSA 2.0 wants post-quantum-only by 2030 |
| Long-lived stored data | **Rewrap** data keys that were wrapped with RSA or ECC | AES-256 itself is fine. The wrapped key is the weak point |

The general rule: **use a hybrid when both ends negotiate and the bytes are affordable; cut over when the key lives in hardware or the bytes make hybrid impractical; harden the classical half wherever post-quantum isn't available yet.**

On security levels, CIRG's advice from the first note still holds: "choose the highest security level each application can support." In practice that means ML-KEM-1024 and ML-DSA-87 for anything you control end to end and expect to keep for years. Use ML-KEM-768 where you have to interoperate with the web's default.

### Hybrid is exactly what this week calls for

The [first note](/notes/2026-12-02-lattice-crack-anthropic-quantum-result) showed how a hybrid works: X25519 and ML-KEM secrets combined so that an attacker needs to break both. Last week that was insurance against a lattice surprise. This week it's insurance against a classical one. If one widely used curve has a practical weakness, every connection that negotiated X25519MLKEM768 is still protected by ML-KEM, which the labs say their findings don't affect. Every connection that negotiated plain ECDHE on the weak curve is exposed, including traffic someone recorded months ago. A hybrid deployed for a 2035 problem has turned out to cover a 2026 one, and that is the main argument for deploying them.

## 4. The crypto-agility checklist

"Crypto-agility" sounds like a principle. In practice it means the next algorithm change is a configuration change, not a code change.

![Five steps in a loop. 1 Inventory every place keys are made, stored, negotiated or pinned. 2 Rank by harvest-now exposure, key lifetime and owner. 3 Turn on X25519MLKEM768 and mlkem768x25519 where both ends allow. 4 Harden P-256 CAs to P-384 or RSA-3072 and up, and pick the highest post-quantum level. 5 Prove you can swap an algorithm by config and roll back in one deploy. A dashed arrow loops back: repeat when the next result lands, such as HQC, Merkle Tree Certificates or a better attack. Commands shown: openssl s_client -connect host:443 -groups X25519MLKEM768, and ssh -Q kex piped to grep mlkem.](/assets/images/pq-agility-loop.svg)

**1. Inventory.** Write down every place a key is generated, stored, negotiated or pinned. That includes the obvious ones (TLS endpoints, SSH, VPNs, code signing, KMS and HSM keys) and the ones teams forget: certificate pins in mobile apps, algorithm names hard-coded in config, JWT `alg` allow-lists, vendor appliances, signed webhooks, partner mTLS, backup encryption and database TDE keys. For each, record the algorithm, key size, key lifetime and who can change it.

A few commands to start with:

```bash
# Does a server negotiate hybrid ML-KEM? (OpenSSL 3.5+)
openssl s_client -connect example.com:443 -groups X25519MLKEM768 </dev/null 2>/dev/null | grep -i "group"

# Which key type signs each certificate in the chain? Look for "prime256v1" (= P-256) on CA certs
openssl s_client -connect example.com:443 -showcerts </dev/null 2>/dev/null \
  | openssl crl2pkcs7 -nocrl -certfile /dev/stdin \
  | openssl pkcs7 -print_certs -text -noout | grep -E "Subject:|ASN1 OID|Public-Key"

# Does your SSH client support the post-quantum hybrid, and does the server use it?
ssh -Q kex | grep mlkem
ssh -v user@host exit 2>&1 | grep "kex: algorithm"
```

**2. Rank.** Score each item on three things. How much recorded traffic or stored data does it expose? How long does the key live? Who owns the change: you, a vendor, or a partner? Long-lived keys that a vendor controls go first, because they take longest.

**3. Turn on hybrids** wherever both ends are yours: service mesh, internal APIs, origin servers behind your CDN, SSH. That's mostly runtime upgrades and deleting group lists.

**4. Harden what can't go post-quantum yet.** Move certificate chains off P-256 CAs before 15 March. Re-key internal CAs, which often default to P-256, to P-384. Raise RSA to 3,072 bits or more where it remains. Raise post-quantum levels where you control both ends.

**5. Prove the swap.** Pick one system and change its algorithm through configuration alone, in a normal deploy, then roll it back. If that requires a code change, a schema migration or a vendor ticket, you've found your real agility gap. Fix that before the next result lands. HQC, the code-based backup to ML-KEM, is expected to be finalised in 2027. MTCs arrive in 2027. There will be more cryptanalysis.

Then go back to step 1. The inventory goes stale.

## 5. What breaks first

From the deadlines and the deployment numbers, here's the likely order of failures. The most visible comes first, not the most severe.

1. **Certificate chains with a P-256 CA, on 15 March.** This is the only failure with a date and a user-visible symptom: a full-page warning in Chrome. Mozilla notes that most publicly trusted intermediates and roots already use P-384 or RSA-4096, so the public web should mostly be fine. The risk is the long tail: smaller CAs, private CAs that employees reach in Chrome, and appliances with their own chains. Chrome's post doesn't say how it will treat private roots; test yours rather than assume.
2. **Non-browser clients.** Bots, SDKs, payment terminals, older Java and .NET services, IoT devices, and partners' integration servers. Cloudflare's 15% origin figure is the warning: wherever a browser isn't involved, adoption is far lower. These clients won't break on 15 March. They'll keep negotiating classical key exchange, quietly, and that traffic can be recorded.
3. **Middleboxes and fixed-size assumptions.** Larger handshakes break inspection appliances, load balancers with packet-size limits, and code that assumes a ClientHello fits in one packet. Further in, database columns sized for a 64-byte signature, HSMs whose firmware doesn't support ML-DSA, and token formats with header limits all fail once post-quantum signatures arrive.
4. **Long-lived signing roots.** Firmware and secure-boot keys can't be changed in the field. Any device that ships in 2027 with only a classical root of trust will carry it for its whole life.
5. **Governance.** Anything that needs many independent parties to agree. Public PKI took years for each previous migration, from SHA-1 to SHA-256 and from RSA to ECDSA. Blockchains are harder still, which brings us to the weekend.

## 6. What Bitcoin's weekend says about panic and preparation

The [previous note](/notes/2026-12-04-lattice-crack-repriced-market-panic) ended on Thursday with Bitcoin near $52,000 after a 14% fall. It got worse before it got better:

![Bitcoin hourly price on Coinbase from 2 to 7 December 2026, with a high-low band. Near $59,300 when NSA guidance was reported at 19:55 UTC on 2 December, then a low of $50,730 at 12:00 UTC on 3 December. Around $51,000 on the afternoon of 4 December, then a steep fall as a false rumour that OpenAI had proved P = BQP spread during the US afternoon, to $41,679 in the 23:00 UTC hour. The Anthropic and OpenAI statement came on 5 December, shaded. A low of $40,811 at 13:00 UTC on 5 December, then a recovery to about $48,000 by 06:00 UTC on 7 December.](/assets/images/pq-btc-week.svg)

**Friday 4 December.** Bitcoin spent the day between about $50,000 and $52,500. During the US afternoon, Martin Shkreli posted on X, citing unnamed sources, that OpenAI had told US intelligence it had proof that ordinary computers can efficiently solve anything a quantum computer can (P = BQP). That would be a far larger result than anything in the lattice papers, and it was false. Quantum-computing stocks, which had run up about 40% earlier in the week, fell sharply: IonQ, Rigetti and D-Wave each lost more than 10%, according to Yahoo Finance. On Coinbase, Bitcoin fell from about $51,000 at 16:00 UTC to an intraday low of $41,679 in the 23:00 UTC hour, and closed the UTC day at $45,443, down 13.9%. That evening, OpenAI researchers denied the claim. Dan Roberts: "Can confirm we do not have this result." Chief research officer Mark Chen: "@OpenAI hasn't proved P=BQP," adding that the rumour "shouldn't drown out" the NSA guidance. Shkreli later wrote: "i woke up, got a phone call, and reported what i heard."

**Saturday 5 December.** The low came at 13:00 UTC: $40,811 on Coinbase, the lowest since January 2024, and about 34% below Tuesday's high of $61,435. The Anthropic/OpenAI joint statement was published the same day. The sources I read don't give a time, so I can't say whether the low came before or after it. Standard Chartered cut its 2027 Bitcoin forecast from $200,000 to $100,000. Analyst Geoff Kendrick wrote that Bitcoin's "often-cited advantage of decentralised governance makes coordination more difficult than it is for most other blockchains."

**Sunday 6 December into Monday.** A steady recovery, to about $48,000 by 06:00 UTC on 7 December, up roughly 18% from the low.

### What the weekend shows

**Panic follows the loudest claim, not the most credible one.** The two official documents of the week, the NSA guidance and the labs' statement, are both carefully worded and both say there's no immediate threat to the public. The steepest hours of selling came as a false rumour from someone who wrote that they didn't "even know what these letters or 'complexity classes' mean". Gemini's Tyler Winklevoss pointed out the other confusion on Friday night: "The elliptic curve that everyone is talking about potentially being vulnerable/broken is NOT the elliptic curve used in Bitcoin." Bitcoin uses secp256k1, not P-256. The market sold the wrong curve on the strength of a false claim.

**Prepared systems didn't make the news.** No browser broke this week, and no TLS outage made headlines. Chrome and Firefox users were already mostly on hybrid ML-KEM, which is why a credible report of a classical advance produced blog posts and a March deadline, not an emergency. OpenSSH has defaulted to an ML-KEM hybrid since April 2025, and to an earlier post-quantum hybrid since 2022. Ethereum has a dated programme for mid-2028. Bitcoin has competing proposals: BIP-360, and SHRINCS, which the first note covered. It also has a reported aim among some developers to publish post-quantum proposals by the end of January. It has no adopted plan. That's what the market was pricing on Saturday morning, and Standard Chartered said so.

**The lesson for engineering teams is the same.** If your stack still uses a classical key exchange behind the edge, has a P-256 internal CA, a firmware root you can't rotate, and no inventory, then a vague government statement, a browser deadline and a false rumour all look like the same emergency. With hybrids deployed, chains hardened and the swap tested, they're three entries on a plan you're already working through. Preparation doesn't stop the next scary headline. It means you can act on what the documents say instead of guessing.

## The short version

- **Who set the deadline:** Anthropic and OpenAI moved *their own* migration to the first half of 2027, critical systems earlier. Chrome set the deadline that affects everyone else: 15 March 2027 to get off ECDSA P-256 certificate authorities. The NSA's "immediately" applies to national security systems. A request that labs pause cryptography research is reported but unconfirmed.
- **What changed:** the labs found weaknesses in "some of the cryptography that protects the internet", not in NIST's post-quantum standards. Mozilla says there has been an advance in *classical* cryptanalysis. P-384 and RSA-4096 aren't believed to be at immediate risk. P-256 is the likely target, by inference.
- **What to do:** deploy hybrid key exchange (`X25519MLKEM768`) everywhere you control both ends, starting behind the edge, where only about 15% of origins support it. Move certificate chains off P-256 by March. Dual-sign code. Put LMS/XMSS or ML-DSA-87 in the next hardware revision. Rewrap stored keys.
- **What breaks first:** P-256 certificate chains in Chrome, then non-browser clients that silently stay classical, then middleboxes and fixed-size assumptions, then long-lived firmware roots, then anything that needs a committee.
- **The weekend:** Bitcoin fell to $40,811 on a false P = BQP rumour about the wrong curve, then recovered to about $48,000. Systems with a migration plan barely noticed the week. Systems without one were repriced.

None of this is financial advice.

## Sources

- Anthropic and OpenAI, [Joint statement on recent advances in cryptography](https://www.anthropic.com/news/joint-statement-cryptography) ([OpenAI version](https://openai.com/index/joint-statement-recent-advances-cryptography/)), 5 Dec 2026.
- Google Chrome Security Team, [Keeping HTTPS connections safe in Chrome](https://blog.google/security/keeping-https-connections-safe-in-chrome/), 3 Dec 2026.
- Mozilla (Dennis Jackson and John Schanck), [Accelerating our post-quantum transition](https://blog.mozilla.org/en/mozilla/post-quantum-transition/), 3 Dec 2026.
- Cloudflare, [Post-quantum visibility](https://blog.cloudflare.com/post-quantum-visibility/), 29 Sep 2026, updated 4 Dec 2026.
- OpenSSH, [Post-quantum cryptography](https://www.openssh.org/pq.html).
- NSA, CISA and ONCD joint statement and NSA guidance of 2 Dec 2026, as covered in [The lattice crack, repriced](/notes/2026-12-04-lattice-crack-repriced-market-panic).
- GNcrypto, [NSA asked OpenAI and Anthropic to pause cryptography research](https://www.gncrypto.news/news/nsa-asked-openai-anthropic-pause-cryptography-research/), 4 Dec 2026 (reported; includes the Rob Joyce quotes and the unnamed-source RSA-2048 claim).
- TLT Newsdesk, [NSA weighs limits on AI cryptography research](https://tlt.ng/news/nsa-weighs-limits-on-ai-cryptography-research-apl1rs/), 7 Dec 2026 (a summary of other outlets' reports of the same request).
- Top5Apps, [Did Claude break ML-KEM, ML-DSA and Falcon?](https://top5apps.ai/news/did-claude-break-ml-kem-ml-dsa-falcon-anthropic-cryptanalysis-rumor-cirg-what-happens-next/), updated 6 Dec 2026 (used for pointers to primary sources).
- Yahoo Finance (Jared Blikre), [Bitcoin keeps crashing after OpenAI denies Martin Shkreli's quantum rumor](https://finance.yahoo.com/technology/article/bitcoin-crashes-below-42000-as-quantum-stocks-big-week-runs-into-an-openai-rumor-014623435.html), 5 Dec 2026.
- CryptoProwl via Yahoo Finance, [Bitcoin briefly falls below $41,000](https://finance.yahoo.com/markets/crypto/articles/bitcoin-briefly-falls-below-41-181600450.html), 5 Dec 2026 (Standard Chartered quote).
- NIST [FIPS 203](https://csrc.nist.gov/pubs/fips/203/final) (ML-KEM), [FIPS 204](https://csrc.nist.gov/pubs/fips/204/final) (ML-DSA), [FIPS 205](https://csrc.nist.gov/pubs/fips/205/final) (SLH-DSA); [HQC selection](https://www.nist.gov/news-events/news/2025/03/nist-selects-hqc-fifth-algorithm-post-quantum-encryption) (March 2025).
- NSA, [CNSA 2.0 algorithms and timeline](https://media.defense.gov/2022/Sep/07/2003071834/-1/-1/0/CSA_CNSA_2.0_ALGORITHMS_.PDF) (2022).
- Cryptography Incident Review Group, [Statement 1](https://cirg.org/statements/1/), 30 Nov 2026.
- Price data: Coinbase Exchange BTC-USD hourly candles, 1 to 7 December 2026 (UTC).
