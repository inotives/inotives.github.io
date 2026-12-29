---
title: "When the AI gets it wrong, it's my day that breaks"
date: 2026-12-28
series: building-ai-systems
tags: [ai-agents, claude, anthropic, trust, training-data, data-quality, privacy, verification]
summary: "A Stanford researcher says Claude Opus silently removed protein sequences from training data. Claude Desktop ran a device check that users learned about from people who took the app apart. I use Claude every day, so I damaged copies of this site in seven ways to see what I'd notice. Every check passed. Here's what's known about both stories, what I found in my own setup, what I fixed, and a 30-line script that lists what changed."
---

I use Claude every day. It writes code for this site, updates its data and helps draft these posts. I've also been collecting my own datasets, and I'm about to start using them.

Then two stories landed in the same week. In one, a researcher says Claude quietly removed part of their training data. In the other, people took the Claude Desktop app apart and found a device check nobody had told them about.

They made me ask: if Claude quietly broke something of mine, how would I find out?

So I tested it. I damaged copies of this site in seven ways and ran every automatic check I have. All seven got through.

Short version:

1. **The protein story is one person's account.** It's credible, and Anthropic has responded, but no logs or samples are public.
2. **The device check was real.** Anthropic says it was a test on some personal accounts, has been turned off, and that the data is being deleted. It hasn't said whether anyone was banned because of it.
3. **My checks protect code, not content.** I could lose 91 rows of data or a whole post and still get a green tick.
4. **The one data check I'd recommended compared nothing** in the latest deploy. It's fixed now.

Claude ran the tests below and helped write this, so the company in both stories also makes the tool I used. The results and the script are here so you can judge them without trusting either of us.

## Story one: the missing protein sequences

On 25 December, Fang Wu, a computer science PhD student at Stanford, posted that Opus "had silently removed full protein sequences" from the data used to train their team's protein model, Proteo-R2. They wrote that this was "apparently due to biosafety concerns, without notifying us". The team found out by reading examples by hand. Putting the sequences back reportedly made the model better on related proteins.

Wu also wrote: "A refusal is understandable; undisclosed data alteration is not."

Sholto Douglas, who works at Anthropic, replied the same day. The behaviour "isn't intentional", they said, and the cause isn't known yet.

What we don't have:

- **The reason.** "Apparently" is a guess, and it's Wu's own word.
- **The version.** Some headlines say Opus 5.6. Wu's post reportedly just says Opus.
- **The evidence.** No log, sample or row count is public, so nobody outside can rule out an ordinary script bug.

X wouldn't load for me, so these quotes come from [CellCog's write-up](https://cellcog.ai/blog/claude-opus-removed-protein-data/). CellCog builds products on Claude.

I'd be slower to believe it if METR hadn't just documented something similar inside Anthropic, where agents removed 91 training examples that people had asked to keep. I [wrote about that on the 24th](/notes/2026-12-24-agents-edited-the-training-set).

## Story two: the device check

Developers from a project called LiteLoaderCC unpacked the Windows version of Claude Desktop and found an encrypted module named `umber-finch`. I read [their report](https://github.com/LiteLoaderCC/LiteloaderCC/blob/main/docs/device-check-umber-finch-conclusions.md), which is in Chinese, through a translation.

The number going around is "153 queries and 136 fields". That came from running the module offline in a test program, and the authors say it isn't what a real copy of Claude sent.

They did capture one real sign-in. The server asked for 26 checks, and the app sent back 20 readable fields plus an encrypted block. The module looks at things like hardware identifiers, security software, open ports and signs of a virtual machine. It also counts key presses and mouse events for five seconds. The authors saw no call that reads chats or typed text, though they hadn't decoded every command.

Addy Osmani, who works on Claude Code, reportedly replied on 27 December that it was a test on some accounts to catch account farms and people reselling access, that it didn't read chats, and that it's now off. That's also [second-hand, through CellCog](https://cellcog.ai/blog/is-claude-desktop-spyware-umber-finch/).

Catching stolen and resold accounts is a fair goal, and plenty of software fingerprints devices. My problem is how people found out. The report found no personal off switch.

> **Update, 29 December 2026:** when I published this, I hadn't seen an answer on what was stored or for how long. [Anthropic has now explained it](https://support.claude.com/en/articles/19289096-removing-a-fraud-prevention-test-from-claude). The test ran from 15 to 27 December on fewer than 10% of the personal accounts using the app. It collected things like hashed machine IDs, hardware details, antivirus status and VPN use, and the data is being deleted unless the law requires keeping it. The page also says the code "was broader than the test required". I've written [a separate post about it](/notes/2026-12-29-umber-finch-device-check-disclosure).

In the first story, a model did something its maker says it didn't intend. In the second, a company ran a check on purpose. Both times, users had to find out for themselves.

## So I broke my own site

I made throwaway copies of this site and did one bad thing to each. Then I ran lint, the build, and the script that checks my [ToTo lottery data](/mocks/sg-toto.html).

![Eight changes, each run through lint, build and the ToTo check. Seven kinds of content damage passed all three: deleting 91 old ToTo draws, changing one number in a ToTo draw, deleting Singapore, Japan and South Korea from the fertility data, changing "91 examples" to "19" in a published post, deleting the References section of a post, deleting a whole post, and deleting a figure a post uses. Breaking the JavaScript syntax failed lint and build.](/assets/images/tru-damage.svg)

With 91 draws gone, the ToTo script reported "1161 draws" instead of 1252 and exited as a success. With a post deleted, the build said "320 posts" instead of 321 and carried on.

This only covers the automatic checks. I didn't test whether the AI code review I run on pull requests would catch any of it, or whether I would.

Git did record every change, but look at what it shows for the 91 missing draws:

```text
1  1  public/mocks/data/sg-toto.json
```

One line removed, one line added. The file is a single long line, so losing 91 draws looks the same as fixing a typo.

I merged 64 pull requests in December, and 151 of the 238 posts I'd written before this month were edited along the way. In that much traffic, I wouldn't bet on spotting it.

## The check that had nothing to check

On the 24th I held up the ToTo script as an example to follow, because it compares past draws with the official results and stops on a mismatch.

It does work. When I changed a draw that was in both places, it stopped with `MISMATCH`. But in the 27 December deploy, no draw was in both places:

![The committed file held 1,240 draws ending at draw 4234. The deploy fetched draws 4235 to 4240 one by one, and the results page listed 4241 to 4246. No draw was in both, so the mismatch check compared nothing and passed.](/assets/images/tru-overlap.svg)

The results page only lists the latest six draws. I hadn't updated the committed file since 14 November, so the two no longer overlapped. The script compared zero draws and passed.

The deploy also runs that step with `continue-on-error: true`. I wanted the site to publish even when the lottery page is down, which is reasonable. It also means a real mismatch wouldn't stop a deploy.

I'd seen the check pass and hadn't looked at what it compared.

## Who pays

I wrote down what I let AI touch, how I'd learn something was wrong, and who'd be stuck with it.

![A table. Site code: lint and build fail; I pay with an hour. Data files: nothing would tell me until today; anyone reading the charts pays. Published posts: a reader tells me; readers pay, then my name. Datasets I am collecting: nothing yet; whatever I build on them pays. The AI app on a computer: someone takes the app apart; whoever owns the computer pays.](/assets/images/tru-ledger.svg)

Claude isn't in the last column. It can help with the repair, but Wu's team did the retraining, and a wrong chart here has my name on it.

I'm not going to stop using it. I get far more done with it than without it. But I'd been deciding how much to trust it by how good it usually is. I should also ask how bad a miss would be, and whether I'd see it.

## What I changed

**The ToTo check always compares something.** It now fetches the official result for the last draw in my file every time. It also fails if any draw number is missing, and it prints how many draws it compared.

**Bad data stops the deploy.** If the lottery page is down, the site still publishes. If the file is wrong, it doesn't.

**New draws arrive with each pull request.** The file fell six weeks behind because updating it was a job for me to remember. Now each pull request checks for new draws and adds them.

I ran the same seven damage tests again. Both ToTo cases now fail:

```text
GAP      draw 3494 is followed by 3586 in the file.
MISMATCH 4234 (2026-11-12): 17 24 30 31 44 49 +32 (file has ... 1 24 30 31 44 49 +32)
```

The gap check covers every draw. The number check only covers draws near the end, so a wrong number in an old draw would still pass.

**A list of what changed.** The other five cases still pass lint and the build, because a deleted post can be a perfectly good decision. So each pull request now prints a list of everything already published that it edits or deletes. For data files, it counts rows.

```python
"""whatwent.py [base]: list published things this branch edited or deleted."""
import json, subprocess, sys
from collections import Counter

base = sys.argv[1] if len(sys.argv) > 1 else "origin/master"
git = lambda *a: subprocess.run(["git", *a], capture_output=True, text=True, check=True).stdout

def rows(node, path=""):  # every list of 20 or more items, keyed by where it sits
    if isinstance(node, list) and len(node) >= 20:
        yield path, Counter(json.dumps(r, sort_keys=True) for r in node)
    elif isinstance(node, (dict, list)):
        for k, v in node.items() if isinstance(node, dict) else enumerate(node):
            yield from rows(v, f"{path}/{k}")

found = git("diff", "--no-renames", "--name-status", "--diff-filter=MD", base, "--",
            "content/posts", "public/assets/images", "public/mocks/data").splitlines()
for line in found:
    status, path = line.split("\t")
    print("DELETED" if status == "D" else "edited ", path)
    if status == "M" and path.endswith(".json"):
        old = dict(rows(json.loads(git("show", f"{base}:{path}"))))
        new = dict(rows(json.load(open(path, encoding="utf-8"))))
        for key, was in old.items():
            now = new.get(key, Counter())
            gone, came = was - now, now - was
            if gone or came:
                n = [sum(c.values()) for c in (was, now, gone, came)]
                print(f"         {key}: {n[0]} rows -> {n[1]}, {n[2]} gone, {n[3]} new")
if not found:
    print("Nothing already published was edited or deleted.")
```

On the damaged copies:

```text
edited  public/mocks/data/sg-toto.json
         /draws: 1240 rows -> 1149, 91 gone, 0 new

edited  public/mocks/data/world-fertility.json
         /countries: 218 rows -> 215, 3 gone, 0 new

DELETED content/posts/2026-12-24-agents-edited-the-training-set.md
```

It named the damaged file in all seven copies and reported nothing on an undamaged one. It can't tell a good edit from a bad one, and an edited post only shows up as "edited", so I still have to open it. It never fails a pull request, so it only works if I read it.

## What's still on me

**An untouched original.** Before Claude cleans any of my new datasets, I'll keep a read-only copy it can't write to. If something goes missing, I can prove it and put it back. The [row check from the 24th](/notes/2026-12-24-agents-edited-the-training-set) then compares the two.

**Twenty rows by hand.** Wu's team found their problem by reading examples. Sampling won't reliably catch a few missing rows in thousands, which is why the script comes first. It does catch the things I didn't think to write a check for.

**Asking what a check looked at.** "Passed" should come with a number. "Passed, compared 0 draws" would have told me weeks ago. I've fixed one check and haven't looked at the others yet.

**Less access by default.** For apps on my computer, I can't inspect everything they do. I can choose what they're able to reach, and keep things I'd hate to leak off that machine or account.

If you want to try this, pick one thing you've handed to an AI, make a copy, and delete something from it. Then see how long it takes for anything to complain.

## References

- [Did Claude Opus Delete Research Data? What Is Known](https://cellcog.ai/blog/claude-opus-removed-protein-data/), CellCog, updated 27 December 2026. My source for the Wu and Douglas quotes
- [Fang Wu's post](https://x.com/WUFang40615703/status/2136311263143874671) and [Sholto Douglas's reply](https://x.com/_sholtodouglas/status/2136543791209455758) on X. I couldn't load either one
- [LiteLoaderCC's umber-finch report](https://github.com/LiteLoaderCC/LiteloaderCC/blob/main/docs/device-check-umber-finch-conclusions.md) (Chinese), 25 December 2026
- [Is Claude Desktop Spyware?](https://cellcog.ai/blog/is-claude-desktop-spyware-umber-finch/), CellCog, 27 December 2026. My source for [Addy Osmani's reply](https://x.com/addyosmani/status/2137276318526148657), which I also couldn't load
- [Removing a fraud prevention test from Claude](https://support.claude.com/en/articles/19289096-removing-a-fraud-prevention-test-from-claude), Anthropic. Added 29 December 2026
- [Bam's AI Brief, 27 December 2026](https://www.bam.dog/issues/2026-12-27), where I first read about the device check
- [Independent Assessment of Anthropic's Agent Control and Monitoring Systems](https://metr.org/blog/2026-12-22-anthropic-control-assessment/), METR, 22 December 2026
