---
title: "Umber Finch: the anti-abuse check Claude Desktop didn't tell you about"
date: 2026-12-29
tags: [anthropic, claude, privacy, trust, device-fingerprinting, fraud-detection, disclosure, ai-governance]
series: building-ai-systems
summary: "From 15 to 27 December, Claude Desktop ran a hidden check on some people's computers to catch fake and resold accounts. Developers found it before Anthropic mentioned it. Anthropic has since explained what it collected, admitted the code was broader than the test needed, and says it's deleting the data. I compared that explanation with what users could have known beforehand, looked at how Stripe discloses the same kind of check, and wrote down the rule I think would have made this one fine."
---

From 15 to 27 December, Claude Desktop ran a check on some people's computers, and I can't find any notice that told them. Developers took the app apart, found an encrypted module called `umber-finch`, and published what it could do. Anthropic then confirmed it, turned it off, removed it and explained it.

I covered the discovery briefly in [yesterday's post on trust](/notes/2026-12-28-who-pays-when-the-ai-gets-it-wrong). At that point I hadn't seen Anthropic say what it had collected. Now there's [an official answer](https://support.claude.com/en/articles/19289096-removing-a-fraud-prevention-test-from-claude), so I can ask a better question: what would Anthropic have had to say, and when, for this to be fine?

Short version:

1. **The purpose was fair.** Fake and resold accounts are a real problem, and checking devices is a normal way to catch them.
2. **The scary number is a ceiling.** The module could report 136 fields. In the one real sign-in made public, the server asked for 26 checks.
3. **The code went further than its purpose.** Anthropic says so itself.
4. **I can't find any notice.** The privacy policy covers it only in general terms, and the desktop release notes never mention the check or its removal.
5. **Anthropic's own page shows it could have been disclosed.** It lists what was collected without explaining how to beat the check.

I use Claude every day, and it helped me write this. Its maker is the subject, so I've linked the sources.

## What it could do, and what it did

![Three bars. 136 fields the module could report, from an offline test with some placeholder inputs. 26 checks the server asked for in one real sign-in captured on 25 December. 20 readable fields the app sent back in that sign-in, along with an encrypted block.](/assets/images/umf-numbers.svg)

Many headlines used "153 queries" and "136 fields". Both come from [LiteLoaderCC's report](https://github.com/LiteLoaderCC/LiteloaderCC/blob/main/docs/device-check-umber-finch-conclusions.md), which is in Chinese and which I read through a translation. The developers ran the module offline in a test program, with some made-up inputs. They say plainly that this isn't what a real copy of Claude sent.

They also captured one real sign-in. The server asked for 26 checks, and the app sent back 20 readable fields plus an encrypted block they couldn't read.

[Anthropic's page](https://support.claude.com/en/articles/19289096-removing-a-fraud-prevention-test-from-claude) now gives its side:

- **Who:** fewer than 10% of the Free, Pro, Max and Ultra accounts using the app. Team, Enterprise and API accounts were never included.
- **What:** machine IDs, serial numbers and security chip keys; processor, memory, graphics card and disk model; system version, disk encryption and antivirus status; connection type and VPN or proxy use; time zone, language and country; whether the computer was managed or used remotely; and whether certain tools were present.
- **How:** the identifiers were hashed on the computer before being sent, with one exception that was hashed before storage.
- **Now:** the test is off, the data is being deleted except where the law requires keeping it, and the code is coming out of the app. The iOS and Android apps had code for a similar test, which is also off.

Hashing helps less than it sounds. An ordinary hash gives the same result each time for the same machine, so it can still link one computer to many accounts. For this purpose, it has to.

## Was it spyware?

Some people say so. I wouldn't, but I understand why they do.

Nobody has shown that it read chats, files or keystrokes. The module could count key presses and mouse events in Claude's own window for five seconds, but [an independent audit](https://github.com/B1anYu/claude-telemetry-audit/blob/c0e422cc45d986b1993545eab197e2fb09176716/telemetry/desktop.md) found it didn't record which keys. LiteLoaderCC also saw no call that reads chats, though they hadn't decoded every command. Anthropic's page doesn't mention the counter at all, so we don't know if it was ever used.

What makes people reach for the word is how it was built. The module shipped encrypted. The key came from Anthropic's server, along with a list of what to check. The report went back encrypted too. If you'd been watching your own network traffic, you still couldn't have read all of it.

Then there's this line from Anthropic:

> While our intention was only to gather limited data that would help us prevent abuse, this code was broader than the test required, and could have allowed for access to data that we did not collect.

That's the sentence I'd want every team building one of these to read. The only thing keeping the check inside its purpose was a list on Anthropic's server, and users couldn't see that list.

## What you could have known

I went through the places a careful user might look: the [privacy policy](https://www.anthropic.com/legal/privacy) in force since 10 December and the [Claude Desktop release notes](https://claude.com/docs/cowork/changelog).

![A table of what users could learn from Anthropic before 25 December and after its help page. That the check exists: before, no; after, yes. Why it runs: before, fraud and abuse in general; after, fake and resold accounts. What it collects: before, device type, system, time zone and IDs; after, seven categories, listed. Who is in the test: before, no; after, under 10% of personal accounts. What happens to the data: before, general policy only; after, being deleted, legal limits aside. Whether it led to bans: before, no; after, not said. How to say no: before, no switch found; after, the test has ended.](/assets/images/umf-before-after.svg)

The policy isn't silent. It says Anthropic collects device type, operating system, time zone and identifiers, and uses data to investigate fraud and abuse. A lawyer could argue that covers a lot of this. But the words "hardware", "serial", "antivirus" and "fingerprint" don't appear in it.

The release notes say nothing. I searched them for "fraud", "device check" and "umber" and found no match. The entry for 20.3155.2, the version that removed the module, lists the bundled Claude Code version and some details for administrators, then says it's an update to 20.3155.1.

The audit also found that opting out of analytics didn't stop the check.

My own copy had already updated to 20.3155.2, and the module isn't in it. That doesn't tell me whether the check ever ran here. Anthropic's page doesn't offer a way to find out.

## Disclosing it doesn't have to ruin it

The best argument for keeping quiet is that explaining a fraud check helps the people it's meant to catch. According to [Sulat](https://news.sulat.com/2026/12/28/claude-desktop-device-check/), the app's own code carried a note saying a write-up of the checks "works as a fraud evasion guide".

There's something to that, but other companies manage it. [Stripe](https://docs.stripe.com/disputes/prevention/advanced-fraud-detection) has a public page saying its checkout code looks at device characteristics, mouse activity and how long shoppers spend on each page. It says what the data is used for, promises not to sell it, and shows how to turn the feature off. It doesn't publish how the signals are scored.

The comparison isn't perfect. Stripe's page is written for the shops that install it, and the switch belongs to the shop, not the shopper. Still, anyone can read it, and it was there before a stranger had to decrypt anything.

Anthropic's own help page makes the case better than Stripe does. It names seven categories of data and who was in the test, and it isn't an evasion guide. Most of that page could have been published on 14 December.

## Where I'd draw the line

Anti-abuse checks become surveillance, for me, when two things are true: the check can look at more than its purpose needs, and the people being checked have no way of knowing. Umber Finch met both. Its purpose was still legitimate, which is why I think disclosure could have fixed it.

![Two lists. Tell people before it runs: it exists, and which version it arrives in; what it is for, in one sentence; what it collects, by category, IDs included; who is in it, plans and roughly how many; what it can cost you, a flag, a review or a ban; how long it is kept, and how to say no. Fine to keep private: which signals matter most; the scores and cut-offs; how the signals are combined; how to spoof any of them.](/assets/images/umf-rule.svg)

So this is the rule I'd use: **before a check runs on someone's computer, say what it is. You can keep how it decides to yourself.**

In practice that's one line in the release notes and a page behind it. Two items on the list matter more than the rest.

**What it can cost you.** Anthropic's page doesn't say whether the test led to any bans. If a hidden check can lock someone out of a tool they work in, they need to know so they can appeal.

**How to say no.** It doesn't have to be free. "Use the website instead" would be a fair answer. At the moment the choice is made for you.

I'd add one rule for the builders: ship only the code the test needs. A server-side list is a setting, and settings change. If the module can't read something, nobody has to trust you not to ask for it.

## It had happened before

![Timeline for 2026. March: hidden marker added to Claude Code to spot resellers and copying. 1 July: marker due out, after a developer exposed it. 15 December: device check starts in Claude Desktop. 25 December: developers write up what the module can do. 27 December: findings spread on X, and Anthropic says the test is off. 28 December: the file is removed from the app, and the release notes don't say so. 29 December: Anthropic's help page, listing what it collected, is shared on X.](/assets/images/umf-timeline.svg)

In March, Anthropic added a hidden marker to Claude Code. If you'd pointed the tool at a proxy, it checked your time zone and the address against a list of AI labs and resellers, then hid the result in the text sent to Claude. A developer exposed it, and Anthropic said it would come out on 1 July. An Anthropic engineer called it "an experiment" to prevent account abuse and said the team had been meaning to remove it. [The Register asked](https://www.theregister.com/ai-and-ml/2026/07/01/anthropic-is-removing-its-covert-code-for-catching-chinese-competitors/5265366) whether it had been disclosed anywhere, and didn't get an answer to that question.

The developer's comment then fits now: "This is not a malicious feature, but it is a weird choice for a developer tool that asks for trust."

## How people reacted

- **Gergely Orosz**, who writes The Pragmatic Engineer, called it spyware, said "This crosses a line" and uninstalled the app, [as quoted by Sulat](https://news.sulat.com/2026/12/28/claude-desktop-device-check/).
- **George Kurtz**, who runs CrowdStrike, an Anthropic partner, wrote: "Trust. Earned in drips. Lost in buckets. That's one big bucket." That's also through Sulat, which cites Stocktwits.
- **[BleepingComputer](https://www.bleepingcomputer.com/news/security/anthropic-removes-claude-app-system-scanner-after-backlash/)** said the collection "extended well beyond conventional application telemetry".
- **[Tom's Hardware](https://www.tomshardware.com/tech-industry/artificial-intelligence/anthropic-disables-hidden-claude-desktop-device-inspection-test-following-spyware-accusations-umber-finch-component-could-tally-keypresses-check-open-ports-and-scan-hardware-to-detect-misuse)** linked it to the Claude Code marker and noted that the parts were still installed on many machines.
- **[CyberInsider](https://cyberinsider.com/anthropic-claude-desktop-device-fingerprinting/)** pointed out that the 136 fields came from a test setup, and asked whether users would be told next time.
- **[Hacker News](https://news.ycombinator.com/item?id=51080837)** had more than 2,900 points and 760 comments on it when I looked. Opinion wasn't all one way. In [a second thread](https://news.ycombinator.com/item?id=51093851), one commenter called it "standard anti-fraud stuff", and another asked how it differs from any other telemetry.

Those last two have a point. Plenty of apps do some of this. I'd answer that this one was encrypted as well as undisclosed, and that "everyone does it" is a reason to ask for the same rule everywhere.

Inside Anthropic, Addy Osmani, who works on Claude Code, first explained the test in a reply on X. Sulat reports a second reply saying they weren't involved, had pushed for it to be turned off, and had "asked that we hold a higher bar in the future".

## What's still open

- Whether anyone was banned because of the test.
- Whether the key press and mouse counter was ever used.
- What the phone apps collected, from whom, and when.
- What Anthropic will do next time. Its page says it "will find ways to be more transparent with users when conducting similar tests in the future". That's a promise to do better, without saying how.

I'm still using Claude. I'll know they meant it if the next check turns up in the release notes first.

## References

- [Removing a fraud prevention test from Claude](https://support.claude.com/en/articles/19289096-removing-a-fraud-prevention-test-from-claude), Anthropic
- [Privacy Policy](https://www.anthropic.com/legal/privacy), Anthropic, effective 10 December 2026
- [Claude Desktop release notes](https://claude.com/docs/cowork/changelog), Anthropic
- [LiteLoaderCC's umber-finch report](https://github.com/LiteLoaderCC/LiteloaderCC/blob/main/docs/device-check-umber-finch-conclusions.md) (Chinese), 25 December 2026
- [Claude Desktop telemetry audit](https://github.com/B1anYu/claude-telemetry-audit/blob/c0e422cc45d986b1993545eab197e2fb09176716/telemetry/desktop.md) (Chinese), B1anYu, December 2026
- [Anthropic turns off a hidden device check in Claude Desktop](https://news.sulat.com/2026/12/28/claude-desktop-device-check/) and [Anthropic explains Claude Desktop's hidden device check](https://news.sulat.com/2026/12/29/anthropic-device-check-explained/), Sulat. My source for the posts on X, which I didn't read directly
- [Anthropic removes Claude app system scanner after privacy backlash](https://www.bleepingcomputer.com/news/security/anthropic-removes-claude-app-system-scanner-after-backlash/), BleepingComputer
- [Anthropic disables hidden Claude Desktop device-inspection test](https://www.tomshardware.com/tech-industry/artificial-intelligence/anthropic-disables-hidden-claude-desktop-device-inspection-test-following-spyware-accusations-umber-finch-component-could-tally-keypresses-check-open-ports-and-scan-hardware-to-detect-misuse), Tom's Hardware
- [Anthropic caught fingerprinting Claude Desktop users' computers](https://cyberinsider.com/anthropic-claude-desktop-device-fingerprinting/), CyberInsider
- [Anthropic is removing its covert code for catching Chinese competitors](https://www.theregister.com/ai-and-ml/2026/07/01/anthropic-is-removing-its-covert-code-for-catching-chinese-competitors/5265366), The Register, 1 July 2026
- [Advanced fraud detection](https://docs.stripe.com/disputes/prevention/advanced-fraud-detection), Stripe
- Hacker News: [the main thread](https://news.ycombinator.com/item?id=51080837) and [a later one](https://news.ycombinator.com/item?id=51093851)
- [When the AI gets it wrong, it's my day that breaks](/notes/2026-12-28-who-pays-when-the-ai-gets-it-wrong)
