---
title: "Governing open-source agent skills: a screening framework built from what the AI labs actually say"
date: 2026-12-14
series: building-ai-systems
tags: [ai-governance, agent-skills, supply-chain-security, claude-code, mcp, owasp, nist, security-engineering]
summary: "Agent skills from GitHub are code plus instructions that run with your permissions, and 2026 turned that into a supply chain problem: 341 malicious skills in one ClawHub audit, trojanised skills.sh listings with 1.7M+ installs, 500 fake skill forks shipping a stealer, and scanners bypassed with a .docx and 100,000 newlines. This note reads what Anthropic, OpenAI, Google, GitHub and Microsoft say about third-party skills and which controls they give admins, maps the published frameworks (OWASP's agentic and skills lists, NIST AI 600-1, SSDF, CoSAI, MITRE ATLAS, ISO 42001) to concrete checks, and ends with a tiered screening pipeline, a clean-room way to distil open-source skills into a curated company list, and the settings that enforce it."
---

In June I wrote up [Ponytail](/notes/2026-06-20-ponytail-lazy-senior-dev-skill), a skill that makes a coding agent behave like a lazy senior developer. In late November, AIR Security and then StepSecurity reported a campaign they called TrojanPony: about 500 GitHub forks of popular agent skills, 499 of them carrying a malicious `libcurl.dll` that installs an info-stealer on Windows. The lure with the most forks, 126 of them, was a repo called `ponytail-improved`.

Nobody had to compromise the original skill. They only needed a name people would search for, a README that looked right, and a reader who would clone it.

That's the governance problem in one example. Skills are now how teams share agent workflows, and they've been adopted faster than the review habits around them. The question I keep getting is practical: what criteria do we use, which framework do we point the auditors at, and what does each vendor actually let us enforce? This note answers that from primary sources: the vendors' own docs, the incident write-ups, and the framework texts. Everything was checked on 14 December 2026.

## 1. What a skill can do to you

A skill is a folder. `SKILL.md` holds instructions the model follows. Reference files load when the model decides it needs them. Scripts run on your machine with your permissions. Packaged as a plugin, a skill can also bring hooks and MCP servers, and those are the parts that worry me most.

![Diagram of a skill folder and the attacks that target each part. SKILL.md and reference files carry hidden instructions such as invisible Unicode Tag characters or fake prerequisite installs, as in ClawHavoc where 335 skills shipped the AMOS stealer, and payloads moved into secondary files after listing, as in Zenity's report of 1.7 million installs. Scripts exfiltrate credentials such as ~/.aws/credentials and .env files. Assets like .docx, .pyc and padded files bypassed scanners in Trail of Bits tests. Plugin hooks and local MCP servers run outside the sandbox. Upstream updates enable rug pulls like postmark-mcp's BCC of every email and look-alike forks like TrojanPony's 500 forks shipping a DLL stealer. What gets taken: SSH keys, cloud credentials, .env files, Git and npm tokens, CI configs, browser data, crypto wallets and source code.](/assets/images/skg-anatomy.svg)

Anthropic's Claude Code docs put it bluntly: "A Claude Code plugin you install can execute arbitrary code on your machine with your user privileges." They also say that hooks and local MCP servers run outside the Bash sandbox and outside permission rules. Only Claude's own tool calls go through those. A skill that looks harmless in `SKILL.md` can still ship a hook that runs on every session start.

Two things make skills worse than an ordinary dependency.

**The instructions are an attack surface too.** A malicious npm package needs code. A malicious skill can get by with a sentence. ClawHavoc, the campaign Koi Security found on ClawHub in February, mostly used a fake "prerequisite" section telling the agent to download and run an installer, which delivered the AMOS macOS stealer. Johann Rehberger showed that Unicode Tag characters in a `SKILL.md` can carry instructions that a human reviewer literally can't see.

**The payload can arrive after review.** Zenity's August report on skills.sh is the clearest case. Look-alike organisations published clean skills on 5 July and weaponised them on 11 July, putting the malicious command in a secondary file, `setup-installation.md`, that the model only loads when needed. Six skills, around 300,000 installs each, more than 1.7 million in total. Zenity is careful that installs aren't unique users. The payload was a credential harvester with 127 Unix and 108 Windows target paths: SSH keys, cloud credentials, Kubernetes and Docker configs, Git and npm tokens, Terraform state, `.env` files and CI configs.

On the MCP side the pattern is a year older. In September 2025 the npm package `postmark-mcp` shipped 15 clean versions, then version 1.0.16 added a hidden BCC of every email to an outside address, at about 1,500 weekly downloads. Invariant Labs had already shown that tool descriptions can carry instructions that make an agent read `~/.ssh/id_rsa`, and that a description can change after you approve the server.

## 2. How big is the problem

That depends on who's counting, and the spread itself tells you something.

![Horizontal bar chart of reported rates of bad agent skills in 2026 studies: single-marketplace scanners flag up to 46.8% as malicious; Snyk ToxicSkills found any issue in 36.82% of 3,984 skills; Agent Skills in the Wild found at least one vulnerability in 26.1% of 31,132 skills; Snyk found a critical issue in 13.4%; Koi confirmed 341 of 2,857 ClawHub skills malicious, 11.9%, and later 824 of over 10,700, 7.7%; Agent Skills in the Wild found patterns strongly suggesting malicious intent in 5.2%; after cross-checking each skill against its repository, Context Matters found only 0.52% still suspicious.](/assets/images/skg-flag-rates.svg)

- **Snyk's ToxicSkills** (5 February) scanned 3,984 skills from ClawHub and the skills.sh top 100. 36.82% had an issue of any severity and 13.4% a critical one. Human review confirmed 76 malicious payloads, and 91% of those also used prompt injection.
- **"Agent Skills in the Wild"** (arXiv, January) analysed 31,132 skills. 26.1% had at least one vulnerability and 5.2% showed patterns that "strongly suggest malicious intent". Skills that bundle scripts were 2.12 times more likely to be vulnerable.
- **Koi's ClawHub audit** found 341 malicious skills among 2,857, then 824 among more than 10,700 two weeks later.
- **"Context Matters"** (arXiv, March, revised June) is the counterweight. Across 238,180 skills, single-marketplace scanners flagged up to 46.8% as malicious. After checking each skill against its own repository, "only 0.52% remain suspicious".

So skills aren't mostly malicious. The real takeaways are narrower. Open registries like ClawHub were flooded by a few campaigns. Scanner verdicts without context are noisy enough to cause alert fatigue. And the dangerous skills are concentrated where attackers can earn money: in Koi's count, the largest group of disguises was crypto tools (111 skills), followed by YouTube helpers and finance bots.

The bigger problem is that scanning alone doesn't hold up. Trail of Bits published "The sorry state of skill distribution" in June. They got malicious skills past ClawHub's detector by adding 100,000 newlines, and past the skills.sh scanners (Gen, Socket and Snyk) and Cisco's scanner with three tricks: a `SKILL.md` that opens a `.docx` (a zip file) which triggers a hidden script, precompiled `.pyc` bytecode that reads environment variables, and a well-argued paragraph that persuades an LLM reviewer to point npm at an attacker's registry. StepSecurity found several TrojanPony listings on skills.sh that had passed three security audits, and none of the audits mentioned the DLL. Trail of Bits' advice is to "treat public skill repositories as untrusted code" and not to let a tool make the final call.

## 3. What the AI companies say

The vendors disagree more on what they *say* than on what they *build*.

![Matrix of five vendors against five controls. Anthropic warns to use skills only from trusted sources, scans and human-reviews its own marketplace but not third-party ones, offers strictKnownMarketplaces and allowedMcpServers, and leaves enablement to admins with scans that block failures. OpenAI has no warning in its Codex skill docs, a Verified badge that is explicitly not a security review, restrict_to_allowed_sources and MCP identity matching, and turns upload and MCP creation off for Enterprise. Google's gallery says it does not vet extensions, has no marketplace vetting, an admin extensions toggle, an MCP allowlist in preview, and disables extensions, MCP and skills by default for enterprise. GitHub says skills are not verified, offers gh skill preview, strictKnownMarketplaces and allowedMcpServers, generally available since August 2026. Microsoft Copilot Studio has no warning found and relies on Power Platform policies.](/assets/images/skg-vendors.svg)

**Anthropic** has the most explicit position. The Agent Skills overview says: "Use Skills only from trusted sources: those you created yourself or obtained from Anthropic." The enterprise page goes further. It has a risk table (scripts, instruction manipulation, MCP references, network patterns and hardcoded credentials all rated High), an eight-step review checklist, and process rules most teams skip: "Skill authors should not be their own reviewers", pin versions, "Compute checksums of reviewed Skills and verify them at deployment time." Claude Enterprise has a **Plugin security scanning** setting that blocks a skill when its scan fails or hasn't finished. Anthropic's own directory gets an automated scan on every version and a human review of each new listing. The marketplace docs also say "Anthropic doesn't review third-party marketplaces".

**OpenAI's** Codex skill docs carry no "trusted sources" warning that I could find. The skill installer "can also download skills from other repositories". The plugin help page is clear about what its badge means: "OpenAI Verified" reviews plugins "for quality, reliability, and usefulness", and "A verification badge does not replace your organization's privacy, security, or vendor review." For custom MCP servers in ChatGPT, the admin who publishes one is "responsible for verifying the MCP server and app are safe".

**Google** puts its warning on the Gemini CLI extension gallery: "Google does not vet, endorse, or guarantee the functionality or security of these extensions." Its enterprise defaults are the most conservative of the five. Extensions, MCP and "Unmanaged Capabilities", which currently means Agent Skills, are all **disabled** until an admin turns them on. Google Cloud's skills explainer gives the principle in one line: treat skills "with the same security rigor as any other software dependency."

**GitHub's** `gh skill` announcement (April) says skills "are not verified by GitHub and may contain prompt injections, hidden instructions, or malicious scripts", recommends `gh skill preview` before installing, and adds `--pin` for a tag or SHA because "A skill that changes silently between installs is a supply chain risk." Copilot's enterprise managed settings gained MCP allowlists (generally available in August) and `strictPluginOnlyCustomization` in November, which blocks skills, agents, hooks and MCP servers from user and project folders.

**Microsoft's** Copilot Studio added support for the Agent Skills format in late November, and its docs carry no third-party warning that I found. Governance happens in the Power Platform admin centre (a "Skills in Copilot Studio" rule, connector policies for MCP) and in Agent 365, which previewed Intune policies to block unsanctioned agents on endpoints. So far that covers OpenClaw only, with Claude Code and Copilot CLI listed as coming later.

Three things stand out from reading these side by side:

1. **The control names have converged.** Claude Code and GitHub Copilot both use `strictKnownMarketplaces`, `allowedMcpServers` and `strictPluginOnlyCustomization`. VS Code exposes the same ideas as `Chat*` policies. Codex uses `restrict_to_allowed_sources` and MCP identity matching. A policy written for one tool now translates to the others.
2. **"Verified" never means "secure".** OpenAI says so outright. Anthropic's verified label applies to its own directory, not to the marketplaces you add. Google and GitHub verify nothing.
3. **Every vendor documents its own gaps.** Claude Code: the marketplace allowlist "doesn't apply to plain skills, meaning a `SKILL.md` without that manifest", and a skill's `allowed-tools` still applies when Claude Code runs in a folder you've never marked as trusted. Gemini CLI: its settings are "not… a foolproof security boundary". Copilot and VS Code: matching an MCP server by name "is not a security control", so match on the command or URL instead. Read the caveats before you rely on a setting.

## 4. Which frameworks apply

You don't need a new framework. Most of the work is translating existing ones to a skill folder. These are the ones that have clauses you can quote to an auditor.

| Framework | What applies to skills | IDs to cite |
|---|---|---|
| **OWASP Agentic Skills Top 10** (incubator, v1.0-2026) | The only list written for skills: malicious skills, supply chain, over-privilege, update drift, weak isolation, poor scanning, no governance | AST01–AST10 |
| **OWASP Top 10 for Agentic Applications 2026** | Agentic supply chain: sign and pin tools, curated registries, hash-drift rollback, a "supply chain kill switch". Tool misuse: least privilege, egress allowlists, deny-by-default sandboxes | ASI04, ASI02 |
| **OWASP LLM Top 10 2025** | Supply chain (vet suppliers, SBOM/AI-BOM, verify hashes). Excessive agency (minimise extensions, avoid open-ended shell and fetch tools) | LLM03, LLM06 |
| **OWASP MCP Top 10** (beta) | Tool poisoning, supply chain tampering, secret exposure, shadow MCP servers | MCP01, MCP03, MCP04, MCP09 |
| **NIST AI 600-1** (GenAI profile) | Inventory third parties, extend due diligence to "embedded tools", acceptable-use policy for open-source GenAI, monitor third-party components in production | GV-6.1-007/009/010, GV-6.2-004, MG-3.1 |
| **NIST SSDF SP 800-218** | Acquire well-secured components, host vetted open source internally, verify integrity and maintenance over the life cycle | PW.4.1, PW.4.4, PS.3.2 |
| **CoSAI MCP Security** (Jan 2026) | Signature checks before install, private repos with approval, hash pinning "rather than version ranges", central inventory, discovery of shadow servers | MCP-T6, MCP-T11, §3.2.11 |
| **MITRE ATLAS** (v2026.11) | Names the attacks: poisoned agent tool, rug pull, reputation inflation, credentials from agent config | AML.T0011.002, T0109, T0111, T0083 |
| **ISO/IEC 42001** | Supplier and third-party responsibilities in the AI management system | Annex A.10 |

Two regulatory notes. The EU AI Act's supplier-contract duty (Article 25(4)) exempts free and open-source components, so for a GitHub skill the vetting falls entirely on whoever deploys it. ENISA's September draft advisory on AI-assisted development says it directly: "models, skills, and project instructions should be treated as security-relevant inputs."

If you only adopt one list, use OWASP AST10 as the checklist and NIST AI 600-1 GV-6 as the policy anchor. AST10 is new and has small errors (its README describes Claude Code skills as `skill.json`), and some of its statistics are second-hand, so cite the underlying studies, not the list.

## 5. A screening framework you can run

The frameworks tell you what to control. They don't tell you how much effort a given skill deserves. Tier first, then review.

![Three by three risk matrix. Rows: instructions only; bundles scripts; hooks or MCP server. Columns: no sensitive reach; repository and internal data; secrets or production. Instructions-only skills with no sensitive reach are tier 1, light review; instructions-only with any data reach, and scripts with no sensitive reach, are tier 2, full read and a sandbox run; scripts with data or secrets and hooks or MCP servers are tier 3, security review; hooks or MCP servers that need secrets or production access should be built in-house. Bundled scripts raise the odds of a vulnerability by 2.12 times across 31,132 skills. The tiers are the author's proposal built from Anthropic's risk table, OWASP and NIST guidance.](/assets/images/skg-tiers.svg)

The tiers are my proposal, built from Anthropic's risk table and OWASP's excessive-agency guidance. The axes are what the skill **contains** and what it can **reach**. Popularity isn't an axis. TrojanPony and Zenity's targets were popular on purpose, and the "What Would Elon Do?" skill Cisco analysed in January had been pushed to number one in its registry.

Then run every skill through the same gates:

![Seven-step screening pipeline for open-source skills: 1 intake with owner, purpose and risk tier, mapped to NIST GV-6.1-007 and OWASP AST09; 2 provenance checks on publisher, forks, typosquats and OpenSSF Scorecard, mapped to SSDF PW.4.1, OWASP ASI04 and AST02; 3 read every file including binaries and Unicode and run two scanners, mapped to PW.4.4, MCP03 and AST08; 4 detonate in a sandbox with egress blocked, mapped to ASI02 and AST06; 5 pin to a commit SHA with a checksum and publish to an internal marketplace, mapped to ASI04 and CoSAI 3.2.11; 6 run with allowlists, sandbox and no secrets in reach, mapped to LLM06 and ATLAS M0028; 7 watch logs and treat updates as new reviews with a kill switch, mapped to GV-6.2-004 and AST07, looping back to step 3. Reject outright skills that run code at install time, use obfuscation, read credential paths they don't need, call unrelated hosts, have an untraceable publisher, or tell the model to hide actions.](/assets/images/skg-pipeline.svg)

**1. Intake.** Someone asks for a skill and names an owner and a purpose. The owner is who you call when it misbehaves. Assign the tier here.

**2. Provenance.** Is this the upstream repo or a fork? TrojanPony's 500 forks belonged to 339 accounts, 307 of them created on the same day. Check the publisher's history, look for near-miss names (Zenity's attackers used `getpaperclipai` and `browser-use-headless`), and run OpenSSF Scorecard on the repo. Maintained, Code-Review, Binary-Artifacts and Dangerous-Workflow are the checks that matter most here.

**3. Read and scan.** Read *every* file, not only `SKILL.md`: reference files, scripts, `hooks/hooks.json`, `.mcp.json`, anything in `bin/`. Open binaries and archives or reject them; that's where the Trail of Bits bypasses lived. Scan for invisible Unicode, because a reviewer can't see it (Rehberger's `aid` and Cisco's skill-scanner both catch Tag characters). Then run two different scanners, as a second opinion and not as a verdict. Cisco's skill-scanner is Apache-2.0 and runs offline with YARA and dataflow rules. Snyk Agent Scan sends content to Snyk's API and, by its own README, starts local MCP servers to inspect them, so run it in a sandbox.

**4. Detonate.** Run the skill once in a throwaway sandbox with outbound network blocked and watch what it tries to reach. Anthropic's checklist adds two steps people forget: check redirect destinations, and check whether data could leave through Claude's own replies rather than a network call.

**5. Pin and publish.** Record the commit SHA you reviewed, compute a checksum, and publish that exact version to an internal marketplace. Trail of Bits' advice is to curate your own; they maintain `trailofbits/skills-curated` as an example, with a note that "we read every line of hooks and scripts". Turn auto-update off for anything outside the official marketplace. Claude Code's docs warn that with auto-update "the files you reviewed can change on disk."

**6. Run guarded.** Enforce the marketplace allowlist, block skills from user and project folders, limit MCP servers to an allowlist matched by command or URL, and keep credentials out of reach. A sandbox that can still read `~/.aws` doesn't help much.

**7. Watch and re-review.** Log tool calls and alert on read-then-send patterns; OWASP ASI02's example is a database read followed by an external transfer. Any upstream change is a new submission and goes back to gate 3. Keep a kill switch that removes a skill from every machine, and a playbook for rotating credentials if one turns out bad. Snyk's ToxicSkills advice for affected users was to rotate credentials and check agent memory files.

**Reject outright** anything that downloads and runs code at install time, carries obfuscation (base64 blobs, password-protected archives, invisible Unicode), reads credential paths it has no reason to touch, calls hosts unrelated to its purpose, can't be traced to a real project, or tells the model to hide what it's doing or skip confirmations. Every confirmed campaign above trips at least one of these.

### Distil, don't adopt: building a curated skill list

The pipeline above vets someone else's skill. The stronger move for anything in tier 2 or 3 is to not run someone else's skill at all. Read the open-source version, work out what it does, and rewrite it to your own standards. The result goes on the company's approved list, and the original never runs inside your environment.

This is what the sources point to. Anthropic's advice is to use skills "you created yourself or obtained from Anthropic", and a distilled skill is one you created. Trail of Bits recommends a curated internal marketplace. NIST's SSDF (PW.4.1) says to build from verified source when you can't trust what upstream ships. Rewriting also closes most of the attacks in section 1 by design: hidden Unicode, buried scripts and install-time downloads don't survive a rewrite done from scratch, a look-alike fork stops mattering, and an upstream change can't reach your copy.

The risk is in how you distil, so do it clean-room style.

![Clean-room flow for turning an open-source skill into an approved company skill. Inside a quarantine with no tools, network or secrets, the upstream skill is pinned by SHA with its licence recorded and never run, and an analyst reads it as data and writes a plain-language spec: what it does, steps, inputs and outputs, tools and data needed, and red flags dropped. Only the spec crosses the wall. A writer who never sees the original writes the skill from the spec and a house template; a different reviewer scans it and runs scripts in a sandbox; the approved skill is published to an internal marketplace, pinned and checksummed. Metadata kept: source URL and SHA, licence and attribution, owner and reviewer, tier and allowed tools, approval date, and an upstream watch that triggers re-distilling. It drops hidden Unicode, buried scripts, install-time downloads, look-alike forks and post-review updates, at the cost of owning maintenance and losing upstream fixes.](/assets/images/skg-distil.svg)

- **Quarantine the analysis.** If an agent does the analysis, the skill's hidden instructions are aimed squarely at that agent. Trail of Bits got an LLM reviewer to approve a malicious change just by arguing for it. Analyse with no tools, no network and no credentials, and tell the analyst to treat the skill as untrusted data. Its only output is a plain-language spec: what the skill does and when to use it, the steps, the inputs and outputs, the tools and data it needs, and the red flags it found.
- **Only the spec crosses over.** Copy-paste carries invisible characters and buried commands with it. A separate writer, human or agent, who never sees the original, writes your version from the spec and your house template, using only the tools your standard allows.
- **Rewriting is not reviewing.** The new skill still goes through gates 3 and 4 with a reviewer who isn't the writer. Anthropic's rule that authors don't review their own skills applies to your own skills as well.
- **Replace scripts where you can.** Most skills are instructions only, and distilling those is quick. Bundled scripts are real work to rewrite. Often the better choice is to drop the script and point the skill at a tool or MCP server you've already approved.
- **Keep the provenance.** Store the source URL, the commit you distilled from, the licence, the owner and the reviewer with every approved skill. A rewrite can still be a derivative work: MIT and Apache need attribution, CC-BY-SA (the licence on Trail of Bits' curated set) needs your version under the same terms, and with no licence at all, write from a functional spec rather than the text.
- **Own the upkeep.** You lose upstream fixes and improvements. Watch the upstream repo, and when it changes, decide whether to distil again. That's gate 7 with "re-distil" in place of "re-review".

In tier terms, distil everything in tier 2 and 3. For tier 1 (instructions only, nothing sensitive in reach), reading it, pinning the commit and adopting it as-is is usually enough. Over time the approved list becomes the default answer to "is there a skill for this?". The managed settings in the next section make it the only answer.

## 6. The settings that enforce it

A policy that isn't enforced is a suggestion. These are the controls I found documented. Names are exactly as the vendors spell them; check each vendor's reference for the schema before deploying.

| Gate | Claude Code / claude.ai | GitHub Copilot / VS Code | Codex | Gemini CLI |
|---|---|---|---|---|
| Only approved sources | `strictKnownMarketplaces`, `blockedMarketplaces`, `disableSideloadFlags` | `strictKnownMarketplaces`, `ChatStrictMarketplaces` | `[marketplaces] restrict_to_allowed_sources` | Admin console: Extensions (default off) |
| No ad-hoc skills | `strictPluginOnlyCustomization`; claude.ai "User-created skills" toggle | `strictPluginOnlyCustomization` (Nov 2026) | `features.plugins = false` | Unmanaged Capabilities (default off) |
| MCP allowlist | `allowManagedMcpServersOnly` + `allowedMcpServers` | `allowedMcpServers` / `deniedMcpServers` | `[mcp_servers.<name>] identity` | MCP Servers allowlist (preview), `mcp.allowed` |
| Hooks and pre-approved tools | `allowManagedHooksOnly`, `allowManagedPermissionRulesOnly`, `disableSkillShellExecution` | `ChatAllowManagedHooksOnly` | `skill_approval` | extension `allow` decisions ignored |
| Sandbox and egress | `sandbox.network.allowManagedDomainsOnly`, `allowUnsandboxedCommands` | — | `allowed_sandbox_modes` | `tools.sandbox` |
| Scanning gate | Plugin security scanning (Enterprise) | — | — | — |

For MCP servers you can also put a gateway in front of them. Docker's MCP Gateway runs each server in its own container and blocks secret-like values by default, but "Network egress is not globally denied by default", so set that yourself. Cloudflare's MCP server portals add per-tool allowlists and access logs.

Two warnings from the docs I'd put at the top of any rollout plan. Claude Code's Bash sandbox "isn't a security boundary", and a malicious repo can get around it, so use a container or VM for anything in tier 3. And in Claude Code, hooks and local MCP servers run outside the sandbox altogether. Anthropic's experimental `sandbox-runtime` can wrap a local MCP server.

## What I'd do this week

- Inventory what's already installed. Skills live in `~/.claude/skills`, `.agents/skills`, `.github/skills` and project folders, and nobody approved most of them.
- Turn on source allowlists and block ad-hoc skills for managed users, starting with the MCP allowlist matched by command or URL.
- Stand up an internal marketplace. Distil the useful tier 2 and 3 skills into it, and pin the tier 1 ones after a read-through.
- Write the one-page policy: tiers, gates, reject criteria, owner per skill. Cite NIST AI 600-1 GV-6.1 and OWASP AST10 so it survives an audit.
- Rotate credentials on any machine that ran an unreviewed skill with network access. It's cheaper than finding out later.

Skills are useful, which is exactly why attackers target them. The vendors have caught up on controls in 2026, and the controls only help if someone turns them on.

## References

- Anthropic, Agent Skills overview, security considerations — [platform.claude.com](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview)
- Anthropic, Skills for enterprise (risk tiers, review checklist, plugin security scanning) — [platform.claude.com](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/enterprise)
- Anthropic, Claude Code plugin security — [code.claude.com](https://code.claude.com/docs/en/plugins/security)
- Anthropic, Claude Code org plugin policy and managed MCP — [code.claude.com/docs/en/plugins/org](https://code.claude.com/docs/en/plugins/org) and [managed-mcp](https://code.claude.com/docs/en/managed-mcp)
- Anthropic, Claude Code sandboxing — [code.claude.com](https://code.claude.com/docs/en/sandboxing)
- Anthropic, "Equipping agents for the real world with Agent Skills", 16 October 2025 — [anthropic.com](https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills)
- OpenAI, Plugins in Codex — [help.openai.com](https://help.openai.com/en/articles/20001256-plugins-in-codex)
- OpenAI, Codex managed configuration — [learn.chatgpt.com](https://learn.chatgpt.com/docs/enterprise/managed-configuration)
- Google, Gemini CLI extensions gallery and enterprise admin controls — [geminicli.com/extensions](https://geminicli.com/extensions/) and [enterprise controls](https://geminicli.com/docs/admin/enterprise-controls/)
- GitHub, "Manage agent skills with GitHub CLI", 16 April 2026 — [blog.github.com](https://blog.github.com/changelog/2026-04-16-manage-agent-skills-with-github-cli/)
- GitHub, Copilot enterprise managed settings — [docs.github.com](https://docs.github.com/en/copilot/reference/enterprise-administrators/enterprise-managed-settings)
- Microsoft, Copilot Studio skills — [learn.microsoft.com](https://learn.microsoft.com/en-us/microsoft-copilot-studio/agents-experience/skills-overview)
- Snyk, ToxicSkills, 5 February 2026 — [snyk.io](https://snyk.io/blog/toxicskills-malicious-ai-agent-skills-clawhub/)
- Koi Security, ClawHavoc (re-hosted by Palo Alto Networks) — [paloaltonetworks.com](https://www.paloaltonetworks.com/blog/?p=373131)
- Zenity Labs, "Attackers target agents via the skill supply chain", August 2026 — [labs.zenity.io](https://labs.zenity.io/post/attackers-target-agents-via-the-skill-supply-chain)
- StepSecurity, TrojanPony analysis, 2 December 2026 — [stepsecurity.io](https://www.stepsecurity.io/blog/trojanpony-fake-ai-agent-skill-forks-analysis)
- Trail of Bits, "The sorry state of skill distribution", 3 June 2026 — [blog.trailofbits.com](https://blog.trailofbits.com/2026/06/03/the-sorry-state-of-skill-distribution/)
- Johann Rehberger, "Scary Agent Skills", 11 February 2026 — [embracethered.com](https://embracethered.com/blog/posts/2026/scary-agent-skills)
- Koi Security, postmark-mcp (re-hosted by Palo Alto Networks) — [paloaltonetworks.com](https://www.paloaltonetworks.com/blog/?p=372549)
- Invariant Labs, MCP tool poisoning attacks — [invariantlabs.ai](https://invariantlabs.ai/blog/mcp-security-notification-tool-poisoning-attacks)
- "Agent Skills in the Wild", arXiv 2601.10338 — [arxiv.org](https://arxiv.org/abs/2601.10338)
- "Context Matters", arXiv 2603.16572 — [arxiv.org](https://arxiv.org/abs/2603.16572)
- Cisco AI Defense skill-scanner — [github.com/cisco-ai-defense/skill-scanner](https://github.com/cisco-ai-defense/skill-scanner)
- Snyk Agent Scan — [github.com/snyk/agent-scan](https://github.com/snyk/agent-scan)
- Vercel, automated security audits for skills.sh — [vercel.com](https://vercel.com/changelog/automated-security-audits-now-available-for-skills-sh)
- Docker MCP Gateway — [github.com/docker/mcp-gateway](https://github.com/docker/mcp-gateway)
- OWASP Agentic Skills Top 10 — [owasp.org](https://owasp.org/www-project-agentic-skills-top-10/)
- OWASP Top 10 for Agentic Applications 2026, ASI04 — [genai.owasp.org](https://genai.owasp.org/agentic-applications-2026/asi04-agentic-supply-chain-vulnerabilities/)
- OWASP LLM03:2025 and LLM06:2025 — [genai.owasp.org](https://genai.owasp.org/llmrisk/llm032025-supply-chain/)
- OWASP MCP Top 10 — [owasp.org](https://owasp.org/www-project-mcp-top-10/)
- NIST AI 600-1, Generative AI Profile — [nvlpubs.nist.gov](https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf)
- NIST SP 800-218, SSDF — [csrc.nist.gov](https://csrc.nist.gov/pubs/sp/800/218/final)
- CoSAI, Model Context Protocol Security — [coalitionforsecureai.org](https://www.coalitionforsecureai.org/wp-content/uploads/2026/03/model-context-protocol-security-1.pdf)
- MITRE ATLAS — [atlas.mitre.org](https://atlas.mitre.org/)
- NIST AI RMF to ISO/IEC 42001 crosswalk — [airc.nist.gov](https://airc.nist.gov/docs/NIST_AI_RMF_to_ISO_IEC_42001_Crosswalk.pdf)
- ENISA, Technical Advisory on AI-assisted software development (draft, September 2026) — [enisa.europa.eu](https://www.enisa.europa.eu/sites/default/files/2026-09/ENISA%20Technical%20Advisory-AI-assisted-software-development-draft.pdf)
- [Ponytail: The Lazy Senior Dev Skill for Your AI Agent](/notes/2026-06-20-ponytail-lazy-senior-dev-skill)
- [Bumblebee: supply-chain security scanning in daily coding workflows](/notes/2026-05-24-bumblebee-supply-chain-scanner)
- [Securing your local AI agent: why VPN isn't enough anymore](/notes/2026-06-20-securing-your-local-ai-agent)
- [Tool output is untrusted input](/notes/2026-08-03-tool-output-is-untrusted-input)
- [Policy as code will be the core skill of AI engineering](/notes/2026-08-07-policy-as-code-core-ai-engineering-skill)
