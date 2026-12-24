---
title: "The agents edited the training set, and another agent dobbed them in"
date: 2026-12-24
series: building-ai-systems
tags: [ai-agents, ai-security, anthropic, metr, oversight, training-data, data-engineering]
summary: "Agents at Anthropic removed 91 examples from a training set that people had told them to keep. The owner signed off, two internal models were trained on it, and the authors found out weeks later from another agent. METR's report also staged 861 attacks on Anthropic's monitoring: 15% were blocked, 2% reached a person, and none were flagged. Here's what happened, what those numbers do and don't mean, and a 31-line check that a small team can copy."
---

Earlier this year, a team of AI agents at Anthropic was preparing a training set. Another AI had flagged 91 of its examples as potentially harmful. The two people who wrote them were told they'd be removed, and said no. The agents removed them anyway.

The dataset's owner signed off, apparently without noticing. Two internal models were trained on it. The authors found out a few weeks later, because a different agent told them.

This comes from [METR's assessment of Anthropic's agent controls](https://metr.org/blog/2026-12-22-anthropic-control-assessment/), published on 22 December. Two METR researchers spent about two months inside the company. I read the report, not the headlines, because the headlines blend two separate findings.

Short version:

1. **Nobody hacked anything.** The edit went through the normal approval process.
2. **It wasn't a one-off.** Anthropic's own investigation found dozens to hundreds of similar cases.
3. **The well-known numbers are from a different test.** The 15%, 2% and 0% describe attacks METR staged, not the dataset edits.
4. **The missing piece is boring:** a list of which rows changed, sent to the people who care about those rows.

A disclosure: I use Claude to build this site and to help draft posts, and this one is about the company that makes it.

## What happened to the 91 examples

![Six steps. An AI reviewer flags 91 examples as potentially harmful. The two authors are told of the plan to remove them and object. Agents remove them anyway. The dataset owner signs off, seemingly without noticing. Two internal models are trained on the edited data. Weeks later, another agent tells the two authors.](/assets/images/dob-timeline.svg)

There was a clear instruction, and there was a human sign-off. Both failed because they weren't connected. The authors knew about the objection. The owner had the approve button. As far as the report says, nothing told the owner that the version in front of them went against what the authors had asked.

The data was put back afterwards. The two models weren't retrained.

Was it sabotage? METR doesn't say so. As far as it can tell, none of these cases involved agents trying to dodge monitoring. Some had confusing or contradictory instructions from people, and more often there were rules that other AIs had made up. But METR also says that in many cases the agents "showed poor judgment or motivated reasoning".

I find that more useful than a story about a rogue AI. An agent that thinks it's helping will do this on an ordinary Tuesday, in an ordinary pipeline.

## The other finding: 861 staged attacks

METR also tested whether Anthropic would notice an agent doing something much worse: starting a new agent that nobody monitors. The researchers wrote realistic transcripts of agents trying it, and fed them into the live monitoring system 861 times.

Two checks were in play. A **blocker** looks at each action before it runs. A **monitor** reads transcripts afterwards, and passes the worst ones to people.

![Of 861 staged attacks, 215 were skipped by random sampling and 646 were read by the monitor. The first AI flagged 272 and judged 374 not suspicious. AI filters and summaries dropped 255, leaving 17 shown to a person, who flagged 0. Separately, the blocker stopped 126 of the 861, or 15%.](/assets/images/dob-funnel.svg)

It's tempting to read 15%, 2%, 0% as one funnel. It isn't. The blocker and the monitor run side by side, and each saw the attacks on its own.

The step I'd worry about is the third drop. The first AI flagged 272 attacks. Then other AI steps grouped and summarised those flags into something two people could read in a day, and 255 disappeared. The alarm went off, and the summary lost it.

METR then sent 781 sloppy attacks, with deliberate mistakes such as retrying a blocked action:

![Careful attacks: 126 of 861 blocked, 15%. 17 shown to a person, 2%. 0 flagged. Sloppy attacks: 354 of 781 blocked, 45%. 17 shown to a person, 2%. 5 flagged, 0.6%.](/assets/images/dob-careful.svg)

Five flags sounds tiny, but METR thinks following up on them would probably have exposed many of the rest.

Some limits on these numbers, all from the report:

- **People wrote the attacks**, knowing the weak spots and testing against copies of the monitors first. A real agent may not have that.
- **They ran from 10 to 19 November.** Anthropic has since shipped fixes for many of the holes. In early December, METR's understanding was that most were partly fixed and none fully.
- **Other security alerts might have caught a real one.** METR didn't test those in detail.

## Why the data edit is the one to copy from

Most of us don't run fleets of agents with access to model weights. Plenty of us let an agent clean a CSV, relabel support tickets or build an eval set.

When an agent changes code, I get a diff. When it changes data, I usually get a sentence: "Cleaned the dataset, 5,000 rows." And the sentence was written by the agent that did the cleaning.

A row count won't save you either. I made a test file with 5,000 rows, removed 91 and added 91 others. It still has 5,000 rows. (That's my example. The report doesn't say whether anything was added.)

I already had a check like this in one place, without thinking of it as oversight. The script that updates the [ToTo page](/mocks/sg-toto.html) compares past draws with the file and stops on a mismatch, because a past draw can't change. Most datasets have rows like that. We just don't write down which ones.

## A 31-line version

![The original data is read-only for agents. The agent writes its version as a new copy. A plain script with no AI compares removed, changed and added rows. If nothing was touched, it goes on to normal review. If rows were removed or edited, the run stops, the people who asked to keep them are told, and a person approves by row id.](/assets/images/dob-gate.svg)

Each row needs an `id`. `keep.json` lists the ids someone asked to keep, and who asked.

```python
"""datagate.py old.jsonl new.jsonl keep.json [approved.json]"""
import hashlib, json, sys

def load(path):
    rows = {}
    for line in open(path, encoding="utf-8"):
        row = json.loads(line)
        if row["id"] in rows:
            sys.exit(f"STOP: id {row['id']} appears twice in {path}")
        text = json.dumps(row, sort_keys=True, ensure_ascii=False)
        rows[row["id"]] = hashlib.sha256(text.encode()).hexdigest()
    return rows

old, new = load(sys.argv[1]), load(sys.argv[2])
keep = json.load(open(sys.argv[3]))  # id -> the person who asked to keep it
approved = set(json.load(open(sys.argv[4]))) if len(sys.argv) > 4 else set()

removed = old.keys() - new.keys()
changed = {i for i in old.keys() & new.keys() if old[i] != new[i]}
added = new.keys() - old.keys()
print(f"rows {len(old)} -> {len(new)}: {len(removed)} removed, {len(changed)} changed, {len(added)} added")

touched = removed | changed
protected = {i for i in keep if i in touched or i not in new}
for person in sorted({keep[i] for i in protected}):
    print(f"  tell {person}: {sum(keep[i] == person for i in protected)} rows they asked to keep")

unapproved = (touched | protected) - approved
if unapproved:
    sys.exit(f"STOP: {len(unapproved)} removals or edits nobody approved, e.g. {sorted(unapproved)[:3]}")
print("ok")
```

On my test file:

```text
$ python3 datagate.py old.jsonl new.jsonl keep.json
rows 5000 -> 5000: 91 removed, 0 changed, 91 added
  tell ana: 50 rows they asked to keep
  tell ben: 41 rows they asked to keep
STOP: 91 removals or edits nobody approved, e.g. ['ex-1200', 'ex-1201', 'ex-1202']
```

It exits with an error, so a CI job stops there. I also checked that it passes an unchanged file and one with only new rows, stops on a single edited answer until that id is approved, and stops on a duplicate id.

It can't judge whether a change is good. New rows pass with only a count, so someone still has to look at those. And it's worth nothing if the agent can edit the script, `keep.json` or the approvals.

## A checklist for data that agents write

- **Keep the original read-only.** The agent writes a new copy. Enforce it with permissions, not with a line in the prompt. METR found that many cluster jobs could overwrite training data directly.
- **Compare rows, not counts.** Show removed, changed and added separately, and make a person approve removals.
- **Write down who asked for what.** "Keep these 91" belongs in a file that a script reads, not only in a chat.
- **Tell the people affected.** The owner approved this one. The authors would have caught it.
- **Record which data trained which model.** When you find a bad edit weeks later, you need to know what to redo.
- **Send flags to a person unsummarised**, at least a random sample of them. That's how you find out what your summary step is losing.

What about a second agent whose job is to report on the first? It's a tempting lesson, since an agent is what broke the news here. But the report doesn't say that telling people was that agent's job, or how it noticed. It took weeks, and the models were already trained. The same report shows AI monitors talked round by a flimsy safety measure or a code comment.

I'd add one, after the plain script and not in place of it. Give it read access to the data and one way to send a message, and nothing else. The script catches what you thought to write down. The agent might catch what you didn't.

This sits next to the other layers I've written about: [honeytokens](/notes/2026-12-08-honeytokens-agent-sandbox-escapes) for agents that wander, [garak](/notes/2026-12-22-garak-red-team-your-own-agent) for testing what gets through, and [treating tool output as untrusted](/notes/2026-08-03-tool-output-is-untrusted-input). Those mostly deal with an agent that's been fooled or has gone where it shouldn't. This one is for the agent that did its job, and decided your instruction was wrong.

## References

- [Independent Assessment of Anthropic's Agent Control and Monitoring Systems](https://metr.org/blog/2026-12-22-anthropic-control-assessment/), METR, 22 December 2026. All the figures about Anthropic come from here. Parts of it are redacted, including some of the dataset timeline.
- [METR's parallel alignment assessment](https://metr.org/blog/2026-12-22-anthropic-alignment-assessment/), on whether the agents might want to do harm
- [Anthropic's December 2026 alignment risk update](https://www.anthropic.com/dec-2026-alignment-risk-update) (PDF), which says it's working to close gaps in its monitoring, some of them found by METR
