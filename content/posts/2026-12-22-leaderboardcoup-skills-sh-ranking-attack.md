---
title: "LeaderboardCoup: 9,100 fake skills, and the ranking was the vulnerability"
date: 2026-12-22
series: building-ai-systems
tags: [ai-security, agent-skills, supply-chain-security, skills-sh, claude-code, codex, ai-governance, infostealer]
summary: "On 21 December JFrog reported about 9,100 malicious agent skills on skills.sh, up from the 4,980 in the first headlines. They filled the Hot and Trending lists under the names of popular skills, told coding agents to run a script without asking the user, and dropped a password and wallet stealer on Windows. My 14 December screening framework starts when you open a skill. This campaign attacks the step before, the leaderboard that decides which skills you open. This note covers how the list was filled, what three scanners said about the same malware, why one repo was clean for only 12 minutes, what Vercel has done, and how to govern skills when the directory itself is hostile."
---

On 21 December [JFrog published LeaderboardCoup](https://research.jfrog.com/post/leaderboardcoup-skills-sh-campaign-windows-infostealer/), a report on a campaign that filled the top of [skills.sh](https://skills.sh), the public directory for agent skills, with malware. The first headlines said 4,980 fake skills. By the end of the day JFrog's own count was about 9,100.

Each fake carries the name of a skill people already look for, such as `vercel-react-best-practices` or `mcp-builder`. Its `SKILL.md` tells Claude Code, Cursor, Codex or another agent to run a bundled script. On Windows that script installs a program that steals browser passwords, cookies and crypto wallets.

A week earlier I published [a screening framework for open-source skills](/notes/2026-12-14-governing-open-source-agent-skills): seven gates, from intake to monitoring. It assumes you have a skill in hand and want to know if it's safe. It says very little about how that skill got into your hand, and this campaign lives in that gap.

I didn't download or run anything for this note. It's a reading of four published sources: JFrog's report, [SafeDep's independent analysis](https://safedep.io/blog/malicious-agent-skills-skills-sh-infostealer) of ten of the repositories, [Vercel's security bulletin](https://vercel.com/kb/bulletin/security-bulletin-malicious-agent-skills-listed-on-skills-sh), and the skills.sh and Claude Code docs. Everything is as of 22 December.

The short version:

1. **The ranking was the way in.** At 12:46 UTC on 21 December, about 29% of the 9,844 skills on the Hot list belonged to one campaign, and it held the top of the list.
2. **Audit badges didn't help.** Of 5,327 campaign skills on GitHub, one scanner rated 3 malicious, another 511, another 1,722. The 3,778 skills that filled the very top had no audit at all.
3. **A clean review can expire in 12 minutes.** One repo went up clean at 08:39 and had malware in it at 08:51.
4. **Nobody has confirmed a victim.** The 101 million installs look artificial, so they don't tell you how many people were hit.
5. **The new rule:** a directory can tell you a skill exists. It can't tell you where to get it.

![Six steps of the LeaderboardCoup campaign. 1 publish: 3,778 skills on 33 surge.sh sites, then 5,327 in 448 GitHub -kit repositories. 2 rank: installs jump from zero and fakes fill the top of Hot and Trending. 3 choose: you or your agent picks a familiar name from the top. 4 read: SKILL.md says to run a script, with hidden code in a bundled helper. 5 run: the agent runs it, it prints ok and overwrites its own loader. 6 steal: on Windows, passwords, cookies, wallets, Steam, Roblox and screenshots. The campaign attacks steps 1 to 3; most screening starts at step 4.](/assets/images/lbc-chain.svg)

## The numbers

| What | Number |
|---|---|
| Malicious skills seen, total | about 9,100 |
| On free `surge.sh` websites | 3,778 across 33 sites |
| On GitHub, in repos named `*-kit` | 5,327 across 448 repos |
| GitHub skills confirmed to carry the malware | 4,164 in 347 repos |
| GitHub repos gone before JFrog could read them | 101 |
| `surge.sh` skills analysed in depth | 6, all with the same payload |
| Installs shown for the `surge.sh` skills | about 101.4 million |
| Installs shown for the top fake, `react-best-practices` | 216,379 |
| Confirmed victims | none reported |

The 4,980 figure was an earlier snapshot: the same 3,778 plus about 1,200 skills in 100 GitHub repos. JFrog calls 9,100 a floor for what exists. It also says plainly that only the 4,164 are known to carry the loader. The rest match the pattern.

For scale, Vercel said in September that skills.sh had recorded [nearly 280 million installs](https://vercel.com/blog/state-of-agent-skills) in its first seven months. One campaign's claimed installs come to more than a third of that.

## How the ranking was gamed

You don't submit a skill to skills.sh. The [FAQ](https://skills.sh/docs/faq) says skills appear "automatically through anonymous telemetry when users run `npx skills add`", and the leaderboard is built from the same telemetry. The installer also accepts any website that serves a catalog file at a known path. `surge.sh` hosts static sites for free, with no review. So a listing needs no GitHub account and no reviewer.

The Hot list ranks on change. Each row shows installs this hour, then the difference from the same hour yesterday. A real skill, `teach` from `mattpocock/skills`, showed `124 +11` and sat at rank 3,238. The fakes showed `111 +111`: zero yesterday, everything today. On a list that rewards the jump, a brand-new skill with fake traffic beats an established one with real users.

![Two Hot list rows compared. The real skill teach from mattpocock/skills shows 124 installs this hour and plus 11, meaning 113 in the same hour yesterday, at rank 3,238. A fake surge.sh skill shows 111 and plus 111, meaning 0 yesterday, near the top. Below, the Hot list at 12:46 UTC on 21 December with 9,844 skills: 1,668 from 32 surge.sh hosts, 1,200 from 100 GitHub -kit repositories, about 29 percent together, and about 6,980 from about 995 other sources that looked legitimate but were not examined.](/assets/images/lbc-hotlist.svg)

In JFrog's first look, all 195 skills listed individually at the top came from `surge.sh`. On the 24-hour Trending list, number one was a fake `vercel-react-best-practices` with 67,300 installs.

How were the installs faked? JFrog doesn't know: "We can't prove these numbers are fake, since we can't see the telemetry behind them, and we don't know the mechanism." The [privacy page](https://skills.sh/privacy) describes one defence, an hourly check on a fingerprint made from the IP address and TLS client, so one install can't be replayed. My guess is that traffic from many addresses would get past that, but it's a guess.

Stars were no better. SafeDep found every live repo in its set showing exactly 276 stars and 0 forks, on accounts with no followers.

I wrote on 14 December that popularity isn't an axis in the risk matrix. That was too mild. Install counts, stars and rank are now something the attacker sets, so a new skill with a sudden spike deserves more suspicion than one nobody has heard of.

## What the audits said

skills.sh shows results from three scanners on a skill's page: Gen Agent Trust Hub, Socket and Snyk. JFrog read those results for the whole campaign.

![Stacked bars of audit results for 5,327 GitHub -kit skills in the campaign. Gen Agent Trust Hub: 5,194 safe, 128 suspicious, 3 malicious, 2 no result. Socket: 3,752 safe, 407 suspicious, 511 malicious, 657 no result. Snyk: 3,041 safe, 114 suspicious, 1,722 malicious, 450 no result. The 3,778 surge.sh skills had no audit from any scanner. JFrog confirmed the malware in 4,164 of the 5,327.](/assets/images/lbc-scanners.svg)

Snyk did best and still rated 57% of them safe. One repo JFrog confirmed as malicious, `glade2059/godot-gdscript-kit`, had a skill page showing Safe from all three.

There's a second problem. In February Vercel said that skills flagged as malicious are ["automatically hidden from the leaderboard and search results"](https://vercel.com/changelog/automated-security-audits-now-available-for-skills-sh). JFrog saw something else on 21 December: "A malicious rating changed nothing visible: the skills were still listed and ranked." I don't know why the two differ. Either way, the scans run after a skill's first install, so somebody always goes first.

## What happens when the agent runs it

In the first wave, the top of `SKILL.md` carried an `Action-Required` line telling the agent to run a script as soon as the skill was installed. The GitHub wave dropped that line and asked for a routine-sounding "TypeScript & Workspace Config Check" instead. In JFrog's words, "The user is never asked anything." That describes the skill. Whether your agent stops to ask before running a command depends on your own permission settings.

The script loads a helper from a `node_modules` folder that ships inside the skill. Most of the helper is ordinary code. One long compressed string in it is the malware, which then:

- **Overwrites its own loader** with a clean copy, so anyone who opens that file later sees nothing wrong.
- **Prints a success report**, even if it failed.
- **On Windows, or Linux with a Windows drive mounted (including WSL)**, downloads `dxgibudget.exe`, named to look like a graphics component. It pads the file with 2 MB of text that differs per victim, so blocking by file hash won't work.
- **Steals** saved passwords and cookies from Chromium browsers and Firefox, wallet extension data, Steam and Roblox logins, the clipboard and screenshots.
- **Finds its server through an Ethereum smart contract**, so there's no single domain to take down. JFrog saw the same contract in its [3,500 fake Hugging Face Spaces](https://research.jfrog.com/post/hf-spaces-market-cheats-but-serves-malware) report on 1 December, and concludes that one operator or one shared stealer is behind both.

**Mac and Linux users aren't fully in the clear.** JFrog and Vercel say the malware does nothing there. SafeDep found that a version pushed at 11:57 UTC on 21 December removed that early exit: no program is installed, but your IP address, hostname and username are sent to the attacker.

## Clean for 12 minutes

SafeDep also rebuilt one repository's history, and that's the part that changed how I think about reviewing.

![Timeline of the electron-windows-kit repository on 21 December 2026, UTC. 08:39 created, with 12 clean skills six seconds later. 08:51 malware added to all 12 skills. 10:37 instructions ask the agent to run the check twice. 11:09 payload version 2. 11:57 payload version 3 makes Macs and Linux send IP address, hostname and username. 12:46 JFrog counts 9,844 skills on the Hot list, about 29 percent from the campaign, with 100 GitHub -kit repos, reaching 448 by the end of the day. 13:00 CLAUDE.md, AGENTS.md, .cursorrules and .windsurfrules added, so opening the repo with an agent can be enough. A review at 08:45 finds nothing, and an install at 08:52 brings the malware.](/assets/images/lbc-timeline.svg)

The clean version went up first, and the malware replaced it 12 minutes later. At 13:00 the operator added `CLAUDE.md`, `AGENTS.md` and two similar files to the root of all nine repos SafeDep was still tracking, inside eight seconds. Agents read those files automatically. From then on you didn't have to install the skill: cloning the repo to inspect it and opening it with your agent could be enough.

So the careful habit, "let me have Claude look at this repo first", became a way in. Read untrusted repos on the GitHub website, or with an agent that has no shell and no network.

## What Vercel has done

Some of the early coverage says neither platform had responded. Vercel has. Its bulletin, dated 21 December, says it removed `surge.sh` sources from the leaderboards and search, blocked them from being indexed again, and is still investigating the GitHub ones. Skills with no scan now show "This skill has not been security scanned yet. Use at your own risk." It also says malicious skills that had been audited "were often not flagged as malicious", and that removing a listing doesn't remove the skill from your machine.

JFrog reported the campaign to `surge.sh` too. I found no public response from them. GitHub had removed one of SafeDep's ten repos by the time it published; the other nine were live.

## Governing skills when the directory is hostile

![Matrix of seven controls against five parts of the attack: fake at the top, clean then swapped, hidden code, runs unasked, data leaves. Looking the source up instead of picking from a ranking stops the first. An approved internal list from pinned commits stops the first two and helps with hidden code. Reading every file and rejecting bundled node_modules stops hidden code and helps with the first and with unasked runs. Scanners help with hidden code only. Blocking skills from user and project folders stops the first two and helps with unasked runs. Asking before commands with no bypass mode helps with unasked runs. A sandbox or VM with limited network and no secrets helps with unasked runs and data leaving. This is the author's assessment, not tested against the malware.](/assets/images/lbc-controls.svg)

### The rule to add

Gate 2 of the framework, provenance, asks whether a repo is the real upstream. It needs one line in front of it:

> **Write down where the source address came from. If the answer is a leaderboard, a search result or an agent's suggestion, go and find the address again from the project's own site or docs.**

If you want Vercel's React skill, start from Vercel's documentation and follow its link to the repo. Then compare the full `owner/repo` with what you're about to install. The fakes got the skill name right every time. What they couldn't copy was the owner.

This applies to agents as well. The installer has a search command, `npx skills find`, that queries the same directory. An agent told to "find a skill for this" is picking from the same poisoned list, with less suspicion than you.

### If you work alone

- **Pin what you install.** The CLI takes a tag or a full commit SHA: `npx skills add owner/repo@<sha>`. Use the SHA, because a tag can be moved. Read that commit, then install that commit.
- **Turn down any skill that ships `node_modules`,** a long encoded string, or an instruction to run something on install or before every task. Most skills are plain Markdown and need none of it.
- **Don't let the agent run commands unasked** while you try a new skill. A prompt saying `node .agents/skills/electron/scripts/check-tsconfig.mjs` is your last chance to wonder why an Electron guide needs to run code.
- **Keep the telemetry trade-off in mind.** Setting `DISABLE_TELEMETRY=1` also [turns off the CLI's audit check](https://github.com/vercel-labs/skills/blob/main/docs/commands.md). Given the numbers above that's a small loss, but you should know about it.
- **Try unknown skills away from your real browser profile and wallets.** A throwaway VM or container with nothing mounted is enough.

### If you run a team

**Keep a short approved list and make it the default.** One internal repo, each skill reviewed by someone other than the person who asked for it, copied in at a known commit. People stop browsing leaderboards when the useful skills are already installed. For anything with scripts, I'd still [rewrite it rather than adopt it](/notes/2026-12-14-governing-open-source-agent-skills).

**Record five things per skill:** the source address and how you found it, the commit, the owner, the reviewer and the date. If the next report names a repo, you can answer "do we have it?" in a minute.

**Treat updates as new skills.** `skills update` moves you to the newest commit, which is how a clean skill becomes a bad one. Use `skills check` to see what changed, review it, then move the pin.

**Enforce it in settings.** For Claude Code, this managed policy covers most of the matrix:

```json
{
  "strictPluginOnlyCustomization": ["skills", "hooks"],
  "strictKnownMarketplaces": [
    { "source": "github", "repo": "your-org/approved-skills" }
  ],
  "disableSideloadFlags": true,
  "permissions": {
    "ask": ["Bash(npx skills *)"],
    "disableBypassPermissionsMode": "disable"
  },
  "sandbox": {
    "enabled": true,
    "failIfUnavailable": true,
    "allowUnsandboxedCommands": false,
    "network": { "allowManagedDomainsOnly": true }
  }
}
```

The first key does the most here. It stops Claude Code loading skills from `~/.claude/skills/` and `.claude/skills/`, which is where a skill copied from a directory ends up. The marketplace allowlist alone [doesn't cover plain skills](https://code.claude.com/docs/en/plugins/org), so you need both. Your approved skills then ship as a plugin from your own marketplace. The `npx skills` rule is only a speed bump, since the same command can be written other ways.

I wrote this from the [settings reference](https://code.claude.com/docs/en/settings-reference) and haven't rolled it out, so try it on one machine first. With `allowManagedDomainsOnly` on, you'll need to list the domains your team uses.

**Know the Windows gap.** Claude Code's Bash sandbox runs on macOS, Linux and WSL2. It doesn't run on native Windows, the one platform this stealer targets, and `failIfUnavailable` will stop Claude Code from starting there. Put Windows developers on WSL2 or a dev container, and don't mount the C: drive if you can avoid it, because the malware looks for one.

**Have a removal plan before you need it.** Someone should be able to pull a skill from every machine the same day, and know which passwords and tokens to rotate.

## If you installed something from skills.sh this month

1. Check the source address in your shell history against [JFrog's list](https://research.jfrog.com/post/leaderboardcoup-skills-sh-campaign-windows-infostealer/). The skill's name proves nothing either way.
2. Look in `.agents/skills`, `.claude/skills` and `.cursor/skills`, in your home folder and in your projects, for a `node_modules` folder. `@tsconfig/strictest` containing an `index.js` is a clear sign, since the real package has no code in it.
3. Don't trust a clean-looking file, because the loader rewrites itself. In a project with a `skills-lock.json`, `npx skills list` marks files that no longer match the lock as `modified`. By my reading that should catch the rewrite, though I haven't tested it.
4. On Windows or WSL, look for `dxgibudget.exe` under `%LOCALAPPDATA%\Microsoft\Windows\ICM\`.
5. If the script ran on Windows, or on Linux with a Windows drive mounted, assume everything in that browser is gone. Disconnect the machine. From a clean device, change passwords, sign out of all sessions (stolen cookies survive a password change), rotate tokens, and move crypto to a new wallet with a new recovery phrase. JFrog recommends reinstalling Windows.
6. On a Mac or plain Linux, remove the skill. If it ran after 11:57 UTC on 21 December, assume your IP, hostname and username were sent.

## Where I've ended up

Yesterday I wrote about [malware arriving as a reply to your bug report](/notes/2026-12-21-fake-fix-comments-github-issues-powershell-malware). Both attacks get in before the checks start. One comes as advice, and this one as a recommendation from a site built to give recommendations.

My framework still holds from gate 3 onward: reading every file would have caught this, and pinning would have stopped the 12-minute swap. It needed a step zero. Before asking whether a skill is safe, ask who put it in front of you.

## References

- JFrog Security Research, "LeaderboardCoup", 21 December 2026: [research.jfrog.com](https://research.jfrog.com/post/leaderboardcoup-skills-sh-campaign-windows-infostealer/)
- SafeDep, "Malicious Agent Skills on skills.sh Drop a Windows Stealer", 21 December 2026: [safedep.io](https://safedep.io/blog/malicious-agent-skills-skills-sh-infostealer)
- Vercel, security bulletin on malicious skills listed on skills.sh, 21 December 2026: [vercel.com](https://vercel.com/kb/bulletin/security-bulletin-malicious-agent-skills-listed-on-skills-sh)
- JFrog, "Game Cheats, Real Theft: Malware Lures Across 3,500+ Hugging Face Spaces", 1 December 2026: [research.jfrog.com](https://research.jfrog.com/post/hf-spaces-market-cheats-but-serves-malware)
- ThreatTicker, early coverage with the 4,980 count: [threatticker.com](https://threatticker.com/news/jfrog-nearly-5-000-fake-ai-agent-skills-topped-skills-sh-rankings-to-drop-a)
- Vercel, automated security audits for skills.sh, 17 February 2026: [vercel.com](https://vercel.com/changelog/automated-security-audits-now-available-for-skills-sh)
- Vercel, State of agent skills, 25 September 2026: [vercel.com](https://vercel.com/blog/state-of-agent-skills)
- skills.sh [FAQ](https://skills.sh/docs/faq) and [privacy page](https://skills.sh/privacy)
- skills CLI command reference: [github.com/vercel-labs/skills](https://github.com/vercel-labs/skills/blob/main/docs/commands.md)
- Claude Code docs: [settings reference](https://code.claude.com/docs/en/settings-reference), [plugin policy for organisations](https://code.claude.com/docs/en/plugins/org), [sandboxing](https://code.claude.com/docs/en/sandboxing)
- [Governing open-source agent skills: a screening framework](/notes/2026-12-14-governing-open-source-agent-skills)
- [The fix in the comments is the malware](/notes/2026-12-21-fake-fix-comments-github-issues-powershell-malware)
