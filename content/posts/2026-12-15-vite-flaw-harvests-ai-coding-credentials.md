---
title: "The Vite flaw that harvests AI coding credentials"
date: 2026-12-15
tags: [security, vite, cve, supply-chain, claude-code, codex, gemini-cli, credentials, ai-agents]
series: building-ai-systems
summary: "CVE-2026-140097 is a critical flaw in the Vite dev server (CVSS 9.1): a module name from the URL is pasted into JavaScript unescaped, which gives file read and code execution on any dev server reachable from the network. Since 12 December a backdoor kit has used it to hook the server in memory and harvest Claude Code, Codex, Gemini CLI and Antigravity credentials, cloud keys and SSH keys. This blog pinned an affected Vite for 244 days, 35 of them after the fix shipped, and was saved only because its dev server never left localhost. The exploit chain, why agent tokens lead the attacker's list, the near miss in this repo, and the checklist I'd run on any agent-assisted project."
---

At 09:41 this morning kq, the Muse agent that opens pull requests on this repo, bumped Vite from 8.3.5 to 8.3.7. I merged it a minute later. The commit message named the reason: CVE-2026-140097.

The flaw is in the Vite dev server, the thing `npm run dev` starts. It scores 9.1 on CVSS 4.0. CISA added it to its Known Exploited Vulnerabilities catalog on 11 December with a federal due date of 14 December, yesterday. And since 12 December a backdoor kit has been using it to collect the login files of AI coding agents: Claude Code, Codex, Gemini CLI, Antigravity, opencode.

8.3.5 is inside the affected range. So was every Vite version this site has used since I rebuilt it in April. This note walks through the attack, looks at why agent credentials are at the top of the attacker's list, goes through how close this repo came, and ends with the checklist I now run on every project where an agent writes code.

Short version:

1. **The bug is an escaping mistake.** Vite builds two virtual modules by pasting a name from the URL into a JavaScript template. A backtick in that name breaks out of the template, and Vite then evaluates what follows. That gives arbitrary file read and code execution in the dev-server process.
2. **It needs a dev server on the network.** Only servers started with `--host`, `server.host`, or inside a container or preview environment that publishes the port are exposed. Localhost-only servers are not.
3. **The kit goes for AI agents first.** 12 of the 20 named entries in its harvest list are agent logins or AI API relay configs. Its second version, three and a half hours after the first, was changed to dump the full Claude and Codex credential files.
4. **This repo was in range for 244 days and patched 35 days late.** Its dev server never bound to anything but localhost, so it was never exposed. Nothing in the repo flagged the advisory. An agent reading the news did.

## The flaw

Vite's advisory, [GHSA-p4f5-76q4-ffq7](https://github.com/vitejs/vite/security/advisories/GHSA-p4f5-76q4-ffq7), was published on 10 November. The dev server generates the source of two virtual modules, `__vite-browser-external:<name>` and `__vite-optional-peer-dep:<name>`, on request. In the advisory's words, "these modules embedded the module ID, which is derived from the URL, without escaping." The weakness class is CWE-116, improper encoding of output.

Two things follow. An injected `import` of any path lets that file pass Vite's `server.fs` allow-list, so an attacker can read files outside the project. And because Vite evaluates module values for `new Worker` and `import.meta.glob`, an injected expression runs as code inside the dev server, with the developer's user, files and environment.

The precondition is in the advisory too: the server must be explicitly exposed "using `--host` or `server.host` config option". The CVSS vector marks this as `AT:P`, attack requirements present. That single condition is the difference between a critical bug and a non-event, and the rest of this post keeps coming back to it.

Affected and fixed versions:

| Branch | Affected | Fixed |
| --- | --- | --- |
| 8.3 | 8.3.0 – 8.3.6 | 8.3.7 |
| 8.2 | 8.2.0 – 8.2.4 | 8.2.5 |
| 8.0 / 8.1 | 8.0.0 – 8.1.6 | 8.1.7 |
| 7.x | 7.0.0 – 7.3.7 | 7.3.8 |
| 4.x – 6.x | 4.0.0 – 6.4.5 | 6.4.6 |
| vite-plus | ≤ 1.5.0 | 1.5.1 |

The 8.x fixes depend on Rolldown: 1.2.17 for Vite 8.3.7 and 8.2.5, 1.1.7 for 8.1.7. This repo's lockfile now resolves Rolldown 1.2.19.

## The exploit chain

The best account of the attack is [Lupovis's write-up](https://www.lupovis.io/blog/vite-sw-rpc-backdoor-claude-codex-antigravity), published on 13 December. They named the kit after the endpoint it adds, `/_sw_rpc`.

![Six steps. 1, Reach: the attacker finds a Vite dev server reachable from the network through vite --host, server.host, or a dev container or preview environment that publishes the port. 2, Inject: a GET request to /@id/__vite-browser-external: followed by a backtick and code; Vite pastes the module name into a JavaScript template without escaping it (CWE-116). 3, Execute: Vite evaluates the injected import.meta.glob in the dev-server process, so the code runs as the developer. 4, Hook: the kit patches http.Server.prototype.emit in memory so any POST to /_sw_rpc runs as JavaScript; nothing is written to disk and it ignores SIGINT, SIGTERM and SIGHUP. 5, Harvest: Claude Code, Codex, Antigravity and Gemini CLI tokens, .env files, AWS, Kubernetes and gcloud credentials, every process's environment, and SSH private keys. 6, Persist: root through passwordless sudo or the Docker socket, a new /etc/sudoers.d/99-user file, and the operator's SSH key appended to authorized_keys. Side notes: there is no outbound callback, results come back in the same HTTP response, so inbound logs are the evidence; and restarting the server removes the in-memory hook but not stolen tokens or keys. Sources: Vite advisory GHSA-p4f5-76q4-ffq7, 10 November 2026; Lupovis, 13 December 2026.](/assets/images/vcv-exploit-chain.svg)

The first request is a GET to `/@id/__vite-browser-external:` with a backtick and a payload after it. The payload closes Vite's template and calls `import.meta.glob`, which Vite evaluates. From there the kit patches `http.Server.prototype.emit` and its HTTPS twin, so that any POST ending in `/_sw_rpc` is decompressed and run as JavaScript. The hook lives only in memory. It ignores SIGINT, SIGTERM and SIGHUP, so Ctrl-C doesn't stop it. A `kill -9` does.

Then it harvests. I come back to the list in the next section. After the harvest it tries for root: `sudo -n` if passwordless sudo works, otherwise a privileged container through the Docker socket that mounts `/etc` and writes `/etc/sudoers.d/99-<user>` with NOPASSWD. It appends the operator's ed25519 key to `~/.ssh/authorized_keys` and to root's. It also takes each user's own private SSH key.

The detail that worries me most is the exfiltration. There isn't any outbound traffic. "The victim never connects out," Lupovis writes. Results come back inside the same HTTP exchange: in a Vite error message, as a `//` comment on the next response, or in the `/_sw_rpc` reply. Egress filtering, the usual backstop on a developer laptop, sees nothing.

Lupovis saw three versions of the kit on 12 December: v1 at 15:41 UTC, v2 at 19:14, v3 at 22:34. They also describe a separate family, LILITH_VITE_V3, first seen on 15 November, five days after the advisory. The `_sw_rpc` kit came through 48 relay addresses on 39 networks in 20 countries, and Lupovis is careful to say "we cannot prove these machines were taken through this bug". [AI Briefing's summary](https://aibriefing.io/security/vite-cve-2026-140097-backdoor-steals-claude-code-codex-gemini-cli-credentials-700-ips-gitlab-hidden-agent-instructions-what-developer-teams-should-do/) cites VulnCheck for "700-plus IPs" and exploitation from 1 December. I couldn't read VulnCheck's data, and those figures don't line up with Lupovis's, so I'd treat them as unconfirmed.

## Why agent tokens are worth stealing

Lupovis published the kit's target list. I grouped the named entries by what they are:

![A bar chart of the named targets in the _sw_rpc kit's credential list, by category. AI coding agents: 9 targets: ~/.claude/.credentials.json, ~/.claude.json, the macOS Keychain item Claude Code-credentials, ~/.codex/auth.json, Antigravity's state.vscdb, Gemini CLI, opencode, OpenClaw and Hermes. Process and SSH: 3: /proc/*/environ, id_ed25519 and id_rsa. Cloud: 3: ~/.aws, ~/.kube/config and gcloud application default credentials. AI API relays: 3: cli-proxy-api, 9router and sub2api configs. Project files: 2: .env files and Docker Compose files. 12 of the 20 entries are AI agent logins or relay configs. Version 2 of the kit, 3.5 hours after version 1, was changed to dump the full Claude and Codex credential files. Counts are named entries, not files. Source: Lupovis, 13 December 2026.](/assets/images/vcv-targets.svg)

Nine entries are coding-agent logins and three more are AI API relays. Cloud keys and SSH keys are on the list as you'd expect, but AI comes first. Four reasons it makes sense from the attacker's side, the last two my own reading:

**The files are where the docs say they are.** Every agent CLI keeps its login at a fixed, documented path: `~/.claude/.credentials.json` on Linux, a Keychain item named `Claude Code-credentials` on macOS, `~/.codex/auth.json`, a SQLite file for Antigravity. A harvester doesn't need to search. It needs a list, and the list is short.

**A token turns straight into spend.** An API key or a subscription login is model usage someone else pays for. The relay entries are telling: cli-proxy-api, 9router and sub2api are tools that serve a subscription login as an API endpoint. A kit that also collects relay configs looks to me like it's built to pool and resell access, not just to read someone's chats.

**Agent machines carry more secrets in process memory.** An agent session, its MCP servers and the tools it launches all run with API keys in their environment. `/proc/*/environ` is on the list for that reason: one read catches every running process's variables. And a dev server started by an agent inherits the agent's environment.

**Agents make the precondition more common.** Agents start dev servers to check their own work. Cloud sandboxes and dev containers publish those ports so you can open a preview, and `docker -p 5173:5173` binds to every interface by default. Each of those is a dev server reachable from somewhere other than localhost, started by something other than you.

There's a link here to [honeytokens](/notes/2026-12-08-honeytokens-agent-sandbox-escapes), which I wrote about last week. Anthropic's red team planted decoy strings where an agent should never look. The same trick works against this kit: a fake `~/.aws/credentials` with a canary key would raise an alert the moment step 5 runs, even though the kit sends nothing out.

## The near miss in this repo

Here is the lockfile history of this site, set against the advisory:

![Top panel, April to December 2026: this repo's lockfile pinned Vite 8.0.8 from 15 April, 8.3.0 from 19 September and 8.3.5 from 2 November, all inside the affected ranges, until 8.3.7 on 15 December: 244 days in the affected range. Bottom panel, 10 November to 15 December: the advisory and fixed versions were published on 10 November; a first exploit family, LILITH_VITE_V3, was seen on 15 November; CISA added the CVE to KEV on 11 December; the _sw_rpc credential kit appeared in three versions in under 7 hours on 12 December; the federal due date was 14 December; this repo bumped to 8.3.7 at 09:41 on 15 December, 35 days after the fix. Sources: Vite advisory GHSA-p4f5-76q4-ffq7; CISA KEV catalog; Lupovis, 13 December 2026; this repo's package-lock.json history.](/assets/images/vcv-timeline.svg)

Vite 8.0.8 came in with the React rebuild on 15 April. 8.3.0 replaced it on 19 September, and 8.3.5 on 2 November. All three are affected. That's 244 days in range, and 35 of them after 8.3.7 was available.

What kept it a near miss is one line that isn't there. `vite.config.js` sets a port, a proxy for the stock-signals mock and an output folder. It doesn't set `server.host`, and `npm run dev` runs plain `vite` with no `--host`. I searched the git history: neither has ever been set. So Vite used its default, and the dev server bound to loopback. On my laptop right now `lsof` shows it listening only on `[::1]:8551`. The deployed site isn't affected either way: GitHub Pages serves the static output of `vite build`, and CI only runs the build.

Two things are less comfortable.

Nothing in the repo told me. There's no Dependabot config and no `npm audit` step in CI, so an advisory published on 10 November sat unread for five weeks. The fix arrived because kq reads the morning security news and opened a pull request. That worked, but only because the bug made the news. Most advisories don't.

And the bump didn't reach my laptop. When I started writing this, `package-lock.json` said 8.3.7 and `node_modules` still held 8.3.5, because nobody had run `npm ci` after the merge. The dev server I had open was running the vulnerable version. A lockfile records what should run. `node_modules` is what actually runs, and only a reinstall makes them match.

My laptop also has the files the kit wants. Claude Code, Codex and Gemini CLI are all signed in, in their default places. Had I ever typed `npm run dev -- --host` to check the site on my phone, all of this would have been one GET request away from anyone on the same Wi-Fi.

## An exposure checklist for agent-assisted projects

![A decision flow. Question 1: is the Vite that actually runs in an affected range? Check the installed version with node -p "require('vite/package.json').version", not the lockfile. Affected: 4.0.0 to 6.4.5, 7.0.0 to 7.3.7, 8.0.0 to 8.1.6, 8.2.0 to 8.2.4, 8.3.0 to 8.3.6, and vite-plus 1.5.0 or older. If no, keep the dev server on localhost. If yes, upgrade to 8.3.7, 8.2.5, 8.1.7, 7.3.8 or 6.4.6, run npm ci and restart every running dev server. Question 2: was it ever reachable from another machine, through --host, server.host, docker -p 5173:5173, a forwarded or preview port, a tunnel, or an agent sandbox that publishes ports? Check with lsof; 127.0.0.1 or [::1] is local, * or 0.0.0.0 is not. If no, the upgrade is enough. If yes, treat the machine as compromised: kill -9 the server, check authorized_keys, sudoers.d/99-* and privileged containers since 12 December, grep logs for /_sw_rpc, and rotate AI agent logins, API keys, cloud keys, .env secrets and SSH keys. Sources: Vite advisory GHSA-p4f5-76q4-ffq7; Lupovis, 13 December 2026.](/assets/images/vcv-exposure-check.svg)

Two questions decide how much work you have. The version decides whether you upgrade. Network exposure decides whether you rotate every credential on the machine. In order:

1. **Check what runs, not what's pinned.** `node -p "require('vite/package.json').version"` in each project, and `npm ls vite` for nested copies. Lockfile and `node_modules` drift apart until someone reinstalls.
2. **Upgrade, reinstall, restart.** Bump to a fixed version, run `npm ci`, then stop every dev server that's already running. An old server keeps serving the old code until it restarts.
3. **Check what the server binds to.** `lsof -nP -iTCP -sTCP:LISTEN | grep node`. `127.0.0.1` or `[::1]` is local; `*` or `0.0.0.0` is not. If you need the site on another device, use an SSH tunnel or a VPN like Tailscale rather than `--host` on a shared network.
4. **Check the places that publish ports for you.** Dev containers, `docker -p` mappings, Codespaces and other forwarded ports, preview tunnels, and agent sandboxes that expose a preview URL. Agents start dev servers too, so check their configs as well as your own.
5. **If it was ever exposed, assume the worst.** `kill -9` the server. Look for unknown keys in `~/.ssh/authorized_keys` and root's, files named `/etc/sudoers.d/99-*`, and privileged containers started since 12 December. Search request logs for `/_sw_rpc` and for `__vite-browser-external:` followed by a backtick or `%60`. Lupovis publishes the full IOC list, Sigma and Suricata rules and payload hashes.
6. **Rotate agent credentials the way each vendor expects.** For Claude, sign out and back in, and revoke API keys in the console. For Codex, `codex logout`. For Google tools, revoke access at your Google account's permissions page. Then cloud keys, `.env` secrets and SSH keys. The kit also takes your private SSH key, so replace the key, not just the `authorized_keys` entry.
7. **Plant a decoy.** A canary credential at `~/.aws/credentials` or in a `.env` file turns a silent read into an alert. Against a kit with no outbound traffic, that may be the only alert you get.
8. **Make advisories arrive without the news.** Turn on Dependabot security updates, or add `npm audit --audit-level=high` to CI. This repo had neither, and an agent reading headlines did the job a config file should have done.

The [Claude-BugHunter audit](/notes/2026-12-05-claude-bughunter-skill-bundle-audit) ended on the same point from another direction: code you install runs with your home directory, so read it first. A dev server is the same kind of code. It runs with your shell's environment and can read your home directory, and with one flag it is reachable from the network. Since April, the only thing keeping it off the network here has been a default I never changed.

## References

- Vite, [GHSA-p4f5-76q4-ffq7: Remote code execution using `__vite-browser-external` virtual module](https://github.com/vitejs/vite/security/advisories/GHSA-p4f5-76q4-ffq7) (10 Nov 2026)
- CISA, [Known Exploited Vulnerabilities catalog](https://www.cisa.gov/known-exploited-vulnerabilities-catalog) (CVE-2026-140097 added 11 Dec 2026, due 14 Dec 2026)
- Lupovis, [analysis of the Vite `_sw_rpc` backdoor and IOC list](https://www.lupovis.io/blog/vite-sw-rpc-backdoor-claude-codex-antigravity) (Xavier Bellekens, 13 Dec 2026)
- AI Briefing, [coverage of the CVE-2026-140097 credential-stealing backdoor](https://aibriefing.io/security/vite-cve-2026-140097-backdoor-steals-claude-code-codex-gemini-cli-credentials-700-ips-gitlab-hidden-agent-instructions-what-developer-teams-should-do/) (14 Dec 2026; cites VulnCheck and Unit 42, which I could not read)
- AI Briefing, [Week 51](https://aibriefing.io/week/2026-W51/) (14 Dec 2026)
- This repo, `948d226` "Bump vite to 8.3.7 (CVE-2026-140097)" (15 Dec 2026)
- [Honeytokens: the containment layer that would have stopped 93% of agent sandbox escapes](/notes/2026-12-08-honeytokens-agent-sandbox-escapes)
- [Claude-BugHunter, read before you install](/notes/2026-12-05-claude-bughunter-skill-bundle-audit)
