---
title: "85,077 bug reports, 25% patched: finding bugs is no longer the bottleneck"
date: 2026-12-24
series: building-ai-systems
tags: [ai-security, open-source, anthropic, vulnerability-management, supply-chain-security, triage, maintainers]
summary: "In two months, Anthropic's free OSS Scanner sent 85,077 reports to open-source projects, and maintainers have patched a quarter of them, or 36% of the serious ones. The reports are mostly right. The hard part is now the person who has to read them. I went through Anthropic's numbers, curl's own verdict on 45 reports, and the public settings of all 608 enrolled projects, where only 15 have set a severity cut-off. It ends with a triage policy a small team can copy."
---

On 5 November, curl's maintainers woke up to an email titled "Disclosing 45 security vulnerabilities in curl". They'd asked for it. They had signed up for [OSS Scanner](https://red.anthropic.com/oss-scanner/), Anthropic's free service that points its strongest models at open-source code and mails you what they find.

On 22 December, [Anthropic published the first results](https://www.anthropic.com/research/oss-scanner-dec-2026). By 15 December the scanner had sent **85,077 reports**. Maintainers had patched **21,337**, or 25%.

Short version:

1. **The reports are mostly good.** Outside experts accepted 99 of 100 high and critical ones.
2. **The queue moved.** People used to check findings before sending them. Now the maintainer does it.
3. **"85,077 vulnerabilities" is wrong.** About a fifth are ordinary bugs or hardening ideas, and most of the rest are medium or low.
4. **Almost nobody has turned the volume down.** I checked the settings of all 608 enrolled projects. 15 have a severity cut-off.

I use Claude to build this site and help draft posts, so keep in mind that this one is about its maker's product.

## Where the work went

Anthropic's earlier programme paid security firms to check each finding by hand. That was the slow step. By early December, Claude had found 60,727 candidates and the firms had reviewed 6,265.

OSS Scanner drops that step for projects that opt in. Other Claude agents check each report, and then it goes straight to the maintainer.

![In the manual programme, Claude found 60,727 candidates, security firms reviewed 6,265 by hand, and 1,424 were patched; the work piled up at the firms' check. With OSS Scanner, 85,077 reports were sent with no human check before the maintainer's, and 21,337 were patched; the work piles up at the maintainer's check and fix.](/assets/images/osq-shift.svg)

It works, in the sense that far more gets fixed. Within two weeks of the first reports, maintainers had patched as many serious vulnerabilities as in the six months before.

What surprised me is the rate. Of the findings that people had checked by hand first, about 37% were patched. Of the scanner's serious findings, which no person had checked, 36% were. The two groups aren't the same, since scanner projects volunteered. Still, checking harder before sending doesn't seem to be what gets a bug fixed.

## The pile, by severity

![OSS Scanner reports by severity. High and critical: 4,378 of 12,253 patched, 36%. Medium: about 9,200 of 34,000, 27%. Low: about 4,500 of 21,300, 21%. Other bugs: about 3,400 of 17,900, 19%.](/assets/images/osq-severity.svg)

Only 14% of the reports are high or critical. That's still about 7,900 serious ones with no patch.

Be careful with the 25%, though. It counts everything sent up to 15 December, including reports that had just arrived. The median fix took 6.6 days, but that only counts the ones that got fixed. So 25% is where the queue stood on one day. It isn't a final score.

## What a patched bug costs

Anthropic puts the total at about $8.7 million in API usage. It also says $79 per report, and those two don't quite fit: $8.7 million over 85,077 reports is $102. The total includes scans still in progress and some dependency alerts, which the $79 seems to leave out. So I worked it out both ways:

| Cost per | Reports sent only | Whole $8.7 million |
| --- | --- | --- |
| Report sent | $79 | $102 |
| Bug patched | about $320 | about $410 |
| High or critical bug patched | about $1,540 | about $1,990 |

The last row charges the whole bill to the serious bugs, as if the other patches were free extras. It's an upper limit, and it will fall as more get patched.

Even $2,000 for a serious bug, found and with a suggested fix, seems cheap to me. But the table leaves out the maintainer. An average packet holds 103 reports. At 15 minutes each, which is my guess, that's 26 hours of reading before anyone fixes anything. No one is paying for those hours.

## Why good reports still sit there

curl is the best example, because [Daniel Stenberg published the whole verdict](https://daniel.haxx.se/blog/2026/11/18/curl-on-oss-scanner/). Many articles quote an early count, from when 34 of the 45 were public. This is the full one:

![curl's verdict on 45 reported vulnerabilities: 5 real vulnerabilities, all low severity; 36 ordinary bugs; 3 not bugs; and 1 wrong, whose suggested fix would have added the flaw it warned about.](/assets/images/osq-curl.svg)

You can read that as 89% wrong, or as 91% useful. Both are true. 41 of the 45 pointed at a real problem. Only 5 were security problems by curl's standard, which it has been raising. Stenberg's own summary is that the reports have "high quality, but are way too eager to call them vulnerabilities".

That's how a good report ends up stuck:

- **The label is too strong.** An ordinary bug filed as a vulnerability has to go through the slow, careful process. In Anthropic's own feedback, inflated severity was the most common complaint.
- **They come all at once.** Stenberg spread curl's 45 over several days to protect his team.
- **They're too long.** He says human reports are still easier to read.
- **The fix isn't free.** 84% of reports come with a checked patch, but only 17% of merged fixes used it unchanged. Maintainers edited it lightly in 49%, and reworked it or wrote their own in 34%.
- **Nobody has hit the bug.** That makes it easy to leave for later, and often that's the right call.

Other projects are happier. An Express maintainer said that about 120 reports contained no made-up vulnerabilities, and that around 10% deserved a CVE. That's close to curl's 11%. The mood is different, but the ratio is the same.

## 608 projects, 15 cut-offs

On 22 December, Anthropic added settings for this: a minimum severity, private GitHub advisories, and guidelines for how reports should look. Each project's settings are in [a public repo](https://github.com/anthropics/oss-scanner), so I counted them.

![Of 608 enrolled projects, 592 have a threat model, 97%. 167 get private GitHub advisories, 27%. 44 have report guidelines, 7%. 15 have a severity cut-off, 2%.](/assets/images/osq-settings.svg)

The options were two days old when I looked, so low numbers are no surprise. But the default sends you everything, and 593 of 608 projects are still getting everything.

## A triage policy for a small team

![A triage flow. A report arrives: is it above your cut-off, and is there room in the queue? Does it reproduce? If not, close it. Can an attacker reach it, by your threat model? High and critical go to a private advisory and get fixed now. Medium and low wait for the next release. Just a bug becomes a public issue with no deadline. If the queue is full, raise the cut-off or pause the scans.](/assets/images/osq-policy.svg)

**1. Start from your hours.** If you have four hours a week and a report takes 15 minutes to judge, you can sort 16 a week, and that leaves no time for fixing. Pick a number you can keep up with.

**2. Start high, then open up.** Take only high and critical at first. When that queue is empty, let in medium. In Anthropic's expert check, 99% of high and critical reports met the bar for a real, new vulnerability. For medium it was 94%, and for low 76%.

```yaml
# project.yaml
repo: https://github.com/example/project
primary_contact: security@example.org
dockerfile: .oss-scanner/Dockerfile
threat_model: .oss-scanner/threat_model.md
report_guidelines: .oss-scanner/report_guidelines.md
output_format:
  email:
    min_severity: none
  github_security_advisory:
    min_severity: high
```

I ran a file with these settings through the scanner's own `validate.py`, and it passed. For the advisories, you also have to turn on private vulnerability reporting and add `oss-scanner` as a trusted reporter. A cut-off does mean you won't hear about the lower ones, including any the scanner has underrated. In the expert check, that was 11% of ratings.

**3. Write down what severity means for you.** Put it in the threat model, with examples: "A crash from a malformed file is medium. Anything that needs local admin is not a vulnerability." It's shorter to write once than to argue 45 times.

**4. Ask for short reports.** One page: what's affected, how an attacker reaches it, a script that shows it, one root cause. If the script doesn't reproduce the problem, close the report.

**5. Make "just a bug" a normal ending.** Move it to the public tracker with no deadline. curl goes further, and [handles low and medium vulnerabilities in public](https://daniel.haxx.se/blog/2026/11/03/scrutinize-our-assessments/) so that others can help. High and critical stay private until there's a fix.

**6. Pause without guilt.** `disabled: true` stops the reports. These come with no disclosure deadline, and Anthropic says it may pause a project's scans itself until most issues are dealt with. curl took all of July off from the flood of reports in general.

This works for any source of reports. Most of curl's come from people with their own AI tools, and those don't have a settings file. A `SECURITY.md` that asks for the same things is the closest you'll get.

## If you only use open source

A project with a long list of open reports isn't necessarily in worse shape than a quiet one. It may just be the one that looked. I'd ask how fast it fixes the serious ones.

And if your company depends on a small project, sending another scan won't help it much. Offer someone's time to sort the queue.

I wrote last week that [ideas are cheap now, and checking them is the job](/notes/2026-12-18-claude-conjectures-verification-bottleneck). That was biology. This is the same thing with 85,077 rows. When I look at [malware on a skills leaderboard](/notes/2026-12-22-leaderboardcoup-skills-sh-ranking-attack) or [fake fixes in issue comments](/notes/2026-12-21-fake-fix-comments-github-issues-powershell-malware), it's the same tired person at the end of the line, deciding what to trust.

## What I couldn't check

- **Most numbers come from Anthropic**, about its own tool. That includes the patch counts, which it finds by matching commits to its reports.
- **The expert reviewers could see the scanner's ratings**, which may have nudged theirs.
- **Projects chose to join**, so they may be more likely to act on reports. Anthropic says so too.
- **curl is one project.** It's also one of the most heavily tested, so what's left to find there may be unusually small.

## References

- [OSS Scanner: Early results and updates](https://www.anthropic.com/research/oss-scanner-dec-2026), Anthropic, 22 December 2026
- [OSS Scanner FAQ](https://red.anthropic.com/oss-scanner/) and [enrolment repo](https://github.com/anthropics/oss-scanner). My counts are from commit `25ca70f`, 24 December 2026
- [Anthropic's vulnerability disclosure dashboard](https://red.anthropic.com/2026/cvd/), for the manual programme's numbers up to 5 December
- [curl on OSS-Scanner](https://daniel.haxx.se/blog/2026/11/18/curl-on-oss-scanner/), [Scrutinize our assessments](https://daniel.haxx.se/blog/2026/11/03/scrutinize-our-assessments/) and [curl 2026 unwrapped](https://daniel.haxx.se/blog/2026/12/21/curl-2026-unwrapped-with-graphs/), Daniel Stenberg
- [After 7 months, Glasswing overwhelms maintainers](https://www.vulncheck.com/blog/anthropic-glasswing-november-update), VulnCheck, 9 November 2026: a more critical view, with the early curl count
