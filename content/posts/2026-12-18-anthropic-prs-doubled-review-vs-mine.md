---
title: "Anthropic's PRs doubled every 45 days. I measured my own 541 against their review flow"
date: 2026-12-18
tags: [claude-code, code-review, pull-requests, claude-approvals, ai-agents, ai-engineering, developer-workflow, metrics]
series: ai-engineer-with-claude
summary: "Anthropic says pull requests for Claude Code and the Claude apps doubled roughly every 45 days from June to November, while reverts fell from 4.9 to 1.6 per 1,000 merged changes and 96% of changes went in with one human or fewer. I read how their flow works, then pulled every PR and MR I've opened since 1 October (541 across personal GitHub and work GitLab) and the Claude Code transcripts behind them. I'm already at 'one human or fewer', but by default rather than by policy: median 4.7 minutes from open to merge, no second approval on any change, PRs with a median of 669 lines, and no outcome signal that would tell me if it's working. What I'm taking from their workflow, and what doesn't transfer to a team of one."
---

On 8 December Mohamed Hegazy published [Our PRs doubled every 45 days. Here's how code review kept up](https://claude.dev/blog/our-prs-doubled-every-45-days/) on the Claude blog. It's the sequel to the October post on [how the Claude Code team does code review](https://claude.dev/blog/solving-code-review-at-anthropic/), which I wrote about in [I read the summary, then I run it](/notes/2026-12-08-reading-summaries-not-code). The October post described the rules. This one has five months of numbers: merged changes per week up more than 12 times in 23 weeks, and reverts per 1,000 merged changes down by about two thirds.

Last time I compared their rules with my habits. This time I wanted to compare numbers, so I pulled every pull request and merge request I've opened since 1 October: 432 on my personal GitHub repos and 109 on six work projects on a self-hosted GitLab, 541 in all. I also scanned my Claude Code transcripts for every `gh pr`, `glab mr` and review command behind them.

Short version:

1. **Anthropic's flow is a policy plus a feedback loop.** AI review, a security scan and risk classifiers run on every PR, a policy file decides whether a change needs zero, one or two people, and a daily review of incidents and reverts retunes the classifiers.
2. **I'm already at "one human or fewer", by default.** 100% of my changes had exactly one human, me. The median time from opening a PR to merging it is 4.7 minutes. That isn't a fast review. It's a stamp.
3. **My review moved into the session and out of the PR.** In November I ran `/code-review` 33 times. In December I ran it zero times, because trinary sessions do their review before the PR exists.
4. **I have no outcome signal.** One revert in 671 PRs since March looks like Anthropic's 1.6 per 1,000, and it means nothing: I fix forward, in big bundled PRs, and nothing links a fix to the change that caused it.
5. **What transfers:** the commit as the unit of change, a "Testing, Risk, How to revert" template, risk tiers set by paths, and an outcome dataset built from my own fix PRs. What doesn't: a second human, and 12 months of incident history.

## What Anthropic measured

![Anthropic, Claude Code CLI and Claude apps, merged changes per month and reverts per 1,000 merged changes: June 13,362 merged, 4.9 reverts per 1,000; July 13,098, 3.6; August 30,527, 2.5; September 58,235, 1.6; October 100,788, 1.6. Fix-forwards are not counted as reverts.](/assets/images/prd-anthropic-scale.svg)

The numbers cover the Claude Code CLI and the Claude web, desktop and mobile apps, June to November 2026:

- **Volume.** PRs "doubling roughly every 45 days". Merged changes went from 13,362 in June to 100,788 in October. A chart of merged changes per week runs from about 3,099 to 38,876.
- **Reverts.** 4.9 per 1,000 merged changes in June, 3.6 in July, 2.5 in August, 1.6 in September and October. Fix-forwards aren't counted as reverts, which matters later.
- **Humans per change.** "By early November, 96% of our changes ... went in with one human or fewer, and about a third went in with no human review at all, where policy allows." One human counts the author plus anyone who approved the final commit.
- **Waiting.** On claude.ai web, the median wait for approval went from 5 hours to 2, landing to production from 11 hours to 4, and first push to production from 21 hours to 8.
- **Reliability.** Over the last three months, availability of the chat API rose from 99.76% to 99.988%, and of the Claude Code API from 99.82% to 99.985%.
- **Review quality.** Code Review was tuned on an eval built from about 12 months of incidents, reverts, fix-forwards, public issues and canary failures. By the end of September it "was catching close to 80% of the real incidents in our eval."

The October post adds how review converged. The share of PRs that passed after one review-and-fix round went from 65% to 78%. The share needing five or more rounds fell from 8.9% to 1.5%.

These are self-reported numbers from the company that sells the tools, about its own product teams. The post is also open about the parts that went wrong, which I'll come to.

## How their flow works

![Two review flows side by side. Anthropic: Claude writes the change; tests, build, lint and a fresh-context subagent review run before the PR; at the PR, required CI, Code Review, a security scan and risk classifiers run, and Claude Approvals sets the humans needed: none for low risk where policy allows, one for medium, two for high; a merge queue, feature flags and staged release follow; a daily outer loop feeds incidents, reverts and canary failures back into the classifiers and the review eval. Mine: Claude writes the change inside a trinary session with a plan I approve; an independent review agent and my human check run in the session; at the PR, CI runs on some repos and I merge, median 4.7 minutes after opening; no policy file, no risk classifier, and no outcome loop: bugs come back later as fix PRs and audit batches.](/assets/images/prd-two-flows.svg)

Put together from the two posts, a change goes through five stages:

1. **Claude writes it.** Claude writes about 90% of Claude Code's own code, directed by a person from a laptop or from Slack.
2. **Before the PR.** Claude runs the tests, build and linter, and a subagent reviews the diff in a fresh context.
3. **At the PR.** Required CI ("Red blocks the merge"), Code Review, a separate security scan, and classifiers that judge "the risk and the scope of impact of any change". A PR can't merge while any finding from the bug review or the security review is still open. The PR template asks for three things: Testing, Risk and How to revert.
4. **The approval policy.** [Claude Approvals](https://claude.com/product/claude-ship) is "a deterministic system that runs a certain set of checks on every change and defines who should approve it", written as a policy file in the repo. Low-risk changes (docs, copy, internal-only, additive behind a flag) need nobody once checks are green. Ordinary product changes need one person, usually whoever directed Claude. The riskiest paths need two. The change sets the tier, not the author, an agent's approval never counts as a person's, and an approval covers one specific commit.
5. **After merge.** A merge queue reruns checks on the latest main. New behaviour ships behind a flag, internally first, then to a `latest` channel before `stable`. Broken builds get reverted.

Around all of it runs an outer loop. Every day the team looks at incidents, bugs, reverts, reliability and blocked canaries, checks the eval baselines, and updates the classifiers. A monitor "goes off whenever our target metrics go off the rails." [PR Steward](https://code.claude.com/docs/en/pr-steward) handles the tail work of fixing conflicts and failing checks, and is "designed not to approve or merge pull requests".

The part I'd underline is that the zero-human tier came last. The classifiers were tested on held-out historical changes first, and Approvals has an observe mode that "posts its decision but approves nothing" before it's allowed to enforce.

### What broke

The post doesn't pretend the rollout was smooth:

- **The first classifier was "too complicated".** A multi-factor decision tree, too strict, with poor precision. A simpler one that asks the model whether a change needs human input worked better.
- **People stamped.** "Some teams started stamping changes for each other", with Slack channels for trading approvals. Others held the line and built backlogs.
- **Trust lagged the tooling.** Even after zero-human approval was switched on, "we still saw people requesting code reviews, and blocking their own changes."
- **No circuit breakers yet.** The October post says nothing tightens approvals automatically when reverts or incidents rise.

The post also cites a Harvard study of 655 firms in which coding agents raised PR counts while time to approval went up, and 79% of those firms had already adopted AI code review. More PRs plus AI review doesn't shorten the queue on its own. Anthropic's argument is that the policy and the outcome loop are what made the difference.

## What my own PRs show

Method: the GitHub GraphQL API for every PR on my personal account, the GitLab API for every MR I created at work, with approvals for each merged one, and a scan of 152 project folders of Claude Code transcripts for `gh pr`, `glab mr`, `/code-review`, `/steward` and the trinary skills. Two GitHub accounts that appear as reviewers are test accounts from my knowledge-share test bed, so I've counted them as me. Work projects stay unnamed here.

![My pull requests and merge requests per week, 1 June to 18 December 2026, personal GitHub plus work GitLab. Under 15 a week from June to September, then 56 and 60 in the first two weeks of October, and between 34 and 67 a week since, with the work GitLab share growing in November. A dashed reference line shows what doubling every 45 days from 9 a week in early June would look like: about 180 a week by mid-December. The last week is partial, to 18 December.](/assets/images/prd-my-weekly.svg)

My volume didn't double every 45 days. It jumped once, in the first week of October, from under 15 a week to 56, and has run between 34 and 67 a week since. Work MRs started in late October and took up the slack when personal PRs dipped in November. If I'd kept Anthropic's doubling rate from June, I'd be at about 180 a week by now.

The plateau is the first pattern. My bottleneck isn't how fast Claude writes. It's how many changes a week I can direct and check, and that has sat at roughly 50 for ten weeks.

![Scorecard comparing Anthropic's Claude Code and apps teams with my own repos. Volume: Anthropic, PRs doubling every 45 days and 12 times a week in 23 weeks; me, jumped about 5 times in October, then flat at 34 to 67 a week. Humans per change: Anthropic, 96% one human or fewer and about a third none where policy allows; me, 100% one human, no second approval on any. Wait to merge: Anthropic, median wait for approval 5 hours to 2 hours; me, median 4.7 minutes from open to merge and 91% inside an hour. Who decides the tier: Anthropic, an Approvals policy file plus risk classifiers; me, nobody, every change gets the same treatment. AI review: Anthropic, Code Review on every PR tuned on 12 months of incidents; me, /code-review in session, 37 runs, 33 in November. PR template: Anthropic, Testing, Risk, How to revert; me, Testing in 30%, Risk in 4%, a revert plan in 1%. Outcome signal: Anthropic, reverts 4.9 to 1.6 per 1,000 and a daily outcome review; me, 1 revert in 671 and 49 fix PRs (9%) not linked to causes.](/assets/images/prd-scorecard.svg)

### Pattern 1: one human, by default

Every one of my 541 changes had exactly one human. On GitHub I merged all of my own. On GitLab, 104 of the 106 merged MRs were merged by me, and none has a recorded approval from anyone else.

The time from opening to merging:

| Measure | Since 1 October |
|---|---|
| Median | 4.7 minutes |
| 75th percentile | 15.8 minutes |
| 90th percentile | 48.5 minutes |
| Merged inside 5 minutes | 51% |
| Merged inside an hour | 91.5% |
| Took more than a day | 0.6% |

Anthropic worked for months to get here: an eval, classifiers tested on held-out history, observe mode, then enforcement. I got here by being a team of one. On Anthropic's numbers this looks like success. Half of them merged within five minutes of opening. The 4.7 minutes is the "stamp" from their list of things that broke, with one person in the stamp channel.

### Pattern 2: review moved into the session

I do review, just not at the PR. The transcripts show where it went:

| Month | `/code-review` | `/steward` | `/ship-pr` | trinary-agents | trinary-rapid | trinary-tweak |
|---|---|---|---|---|---|---|
| November | 33 | 18 | 16 | 17 | 1 | 1 |
| December (to 18th) | 0 | 0 | 2 | 25 | 15 | 9 |

November was my experiment with PR-time tooling. I measured [`/ship`](/notes/2026-11-26-claude-code-ship-measured) then, and it caught every planted bug but cost three to six times as much as pushing by hand. In December the review moved into trinary sessions: a plan I approve, an independent review agent, and [my human check](/notes/2026-12-08-reading-summaries-not-code) before the PR is opened. By the time the PR exists, the reviewing is done and the PR is a formality.

That's the same shape as Anthropic's step 2, "verified before anyone else looks". What I don't have is step 3. Nothing at the PR itself decides whether this change deserved more than my in-session look.

### Pattern 3: big, bundled PRs

![Lines changed (additions plus deletions) in my 432 personal GitHub PRs opened since 1 October 2026: under 50 lines, 77; 50 to 199, 62; 200 to 499, 59; 500 to 999, 46; 1,000 to 2,999, 86; 3,000 or more, 102. Median 669 lines, 75th percentile 2,838. 55% of PR and MR titles bundle several changes.](/assets/images/prd-my-size.svg)

My median personal PR changes 669 lines across about 10 files. A quarter change more than 2,838 lines, and 102 of 432 change over 3,000. More than half of all titles (296 of 541) name several changes at once, things like "Note TOC fixes, pixel logo, mobile menu and a Playground of UI mocks".

Some of that is my own rule. This repo's AGENTS.md says to keep one working branch until it's merged, because parallel branches kept colliding on the same files. It works for conflicts, and it keeps my own review load down: I read one PR per branch, not one per task. It also means one PR carries a post, two figure fixes and a mock.

Bundles strain the machinery Anthropic depends on. A tier is set by the riskiest file in the change, so a docs edit bundled with a CI change becomes a high-risk PR. Reverting a whole PR takes out everything in the bundle, so you fix forward instead. And an outcome rate per PR says little when each PR holds several changes.

The PR isn't the only unit I have, though. The same AGENTS.md says one task, one commit, and my PRs merge with merge commits rather than squashing, so each task's commit lands on `master` intact. `git revert <sha>` can undo one task and leave the rest of its PR alone.

### Pattern 4: no outcome signal

Since March I've had exactly one PR whose title starts with "revert", and it removed a temporary code-owner rule rather than undoing a bug. That's 1 in 671, about 1.5 per 1,000, almost exactly Anthropic's October rate. It tells me nothing, because Anthropic's rate excludes fix-forwards and fix-forward is how I handle everything.

Since October, 49 of 541 PRs and MRs (9%) have a title or branch starting with fix, hotfix or revert. That's an upper bound, because many bundle features too. The ones that worry me are the batches: two dashboard security-fix PRs on 18 and 20 October, after a security audit, and five fix batches in one repo on 4 and 5 December (API and worker correctness, schema and event fixes, workflow engine edge cases, sandbox fixes, test reliability). Those are bugs that merged, survived, and were found later in bulk. That's review done after merge.

None of those fix PRs links to the PR that caused the bug. So I can't say what share of my changes needed fixing, which kinds of change break, or whether December's trinary flow is better than November's. Anthropic's whole outer loop starts from exactly that link.

## What I'm taking from their workflow

Five changes, in the order I'm making them.

**1. The commit is the unit, the PR stays the review.** At Anthropic the PR is both the unit of change and the unit of review, because each PR gets its own reviewer and policy. Mine are reviewed by a human, me, and a PR per task would multiply that review without making any of it better. So I'm keeping one PR per branch and making the commit carry what Anthropic puts on the PR: one task per commit (already the rule), merge commits rather than squash so each commit survives on `master`, and reverts done per commit. Outcomes get counted per commit too. The catch is that I don't always follow the rule: 96 of the 226 bundled GitHub PRs since October are a single commit, so several tasks went in together. Splitting those is the habit to fix, and it costs no extra review.

**2. A "Testing, Risk, How to revert" PR template.** Thirty percent of my PR bodies already have a testing section, 4% mention risk, and 1% have a revert plan. The template costs nothing and gives each PR the three fields a reviewer, human or classifier, needs.

**3. Tiers set by paths, not by mood.** I already have one path-based rule without calling it that: in auto mode, Terraform apply under `infra/terraform/` is blocked unless I ask for it by name. A first-pass policy for my repos, written as a sketch rather than in Approvals' actual syntax:

```yaml
# Sketch of a risk policy for my repos, not real Claude Approvals syntax
tiers:
  low:      # CI green is enough, merge without waiting for me
    paths: [content/posts/**, public/assets/images/**, notes/**, "**/*.md"]
  medium:   # I run it and look before merging
    paths: [src/**, public/mocks/**, scripts/**]
  high:     # I read the diff, and the PR states how to revert
    paths: [.github/workflows/**, infra/**, "**/migrations/**", "**/auth/**", package.json]
default: medium
```

On GitHub I can try this on Claude Approvals in observe mode and see how often it agrees with what I'd have done. At work it's harder: Code Review and Claude Ship are [GitHub-only](https://claude.com/product/code-review) and don't support GitLab, so the work version will be a GitLab CI job that classifies by path and runs `claude -p` review on medium and high changes.

**4. Build the outcome dataset.** Every fix commit gets a `Fixes:` trailer naming the commit that caused it, and its PR says which earlier PR that commit came from. The 49 fix PRs since October and the December batches are my first incident set. The test I want to run next is Anthropic's method at small scale: replay `/code-review` on the commits that caused those fixes and count how many of the bugs it would have caught at the PR. That's an experiment for a future note, not a result.

**5. A circuit breaker.** This is the gap the October post admits to. With a fix-forward rate per tier, I can set a rule: if a tier's monthly fix rate goes above, say, 10%, that tier moves up one step until it comes back down. With 50 PRs a week, that's a number I can compute every Monday.

### What doesn't transfer

- **A second human.** Anthropic's high tier means two people. Mine can only mean me reading more carefully, which is a weaker guarantee. For the work repos that's worth raising with the team.
- **Twelve months of incidents.** Anthropic tuned Code Review on a year of reverts, incidents and canary failures. I have ten weeks of unlinked fix PRs. The classifier comes after the dataset, not before.
- **Scale as a forcing function.** At 100,788 merges a month, Anthropic had to build this or drown. At 50 a week, I can get away without it, which is exactly why I haven't built it.

## The short version

- **Anthropic:** merged changes for Claude Code and the Claude apps up from 13,362 in June to 100,788 in October, reverts down from 4.9 to 1.6 per 1,000, 96% of changes with one human or fewer and about a third with none. It runs on AI review and a security scan on every PR, risk classifiers, an Approvals policy file that sets 0, 1 or 2 humans, and a daily outcome loop that retunes it all.
- **Me:** 541 PRs and MRs since 1 October, a step up in October and a plateau at about 50 a week since. 100% with one human, a median of 4.7 minutes from open to merge, a median PR of 669 lines, and more than half bundling several changes.
- **The difference:** we both reached "one human or fewer". Anthropic earned it with outcome data, while I reached it by default and can't tell whether it's working.
- **What I'm changing:** one task per commit with merge commits kept, a Testing/Risk/How to revert template, path-based risk tiers in observe mode, `Fixes:` trailers on every fix commit, and a fix-rate circuit breaker per tier.

## References

- [Our PRs doubled every 45 days. Here's how code review kept up](https://claude.dev/blog/our-prs-doubled-every-45-days/), Mohamed Hegazy, Claude blog, 8 December 2026
- [How the Claude Code team does code review](https://claude.dev/blog/solving-code-review-at-anthropic/), Addy Osmani, Morgan Westlee Lunt and Qing Wang, Claude blog, 15 October 2026
- [Claude Ship](https://claude.com/product/claude-ship) (Code Review, PR Steward and Approvals) and [Code Review](https://claude.com/product/code-review) product pages
- [PR Steward documentation](https://code.claude.com/docs/en/pr-steward) and [Claude Security plugin documentation](https://code.claude.com/docs/en/claude-security)
- Earlier notes in this series: [I read the summary, then I run it](/notes/2026-12-08-reading-summaries-not-code), [Claude Code's /ship, measured](/notes/2026-11-26-claude-code-ship-measured), [43,000 agents, 5,300 humans](/notes/2026-12-16-what-agent-team-size-buys), [Unhobbling trinary-agents](/notes/2026-12-14-unhobbling-trinary-agents)
- [trinary-agents](https://github.com/inotives/trinary-agents), the workflow behind my in-session review
