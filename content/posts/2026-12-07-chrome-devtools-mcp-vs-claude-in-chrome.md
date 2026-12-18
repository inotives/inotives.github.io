---
title: "Chrome DevTools MCP vs Claude in Chrome: two ways to give an agent a browser"
date: 2026-12-07
tags: [mcp, browser-automation, chrome, devtools, claude-code, claude-in-chrome, ai-agents, web-performance, security]
series: ai-engineer-with-claude
summary: "Google's Chrome DevTools MCP and Anthropic's Claude in Chrome both let an AI agent drive Chrome, and they overlap on clicking, typing, screenshots and console logs. They're built for different jobs. DevTools MCP is an open-source developer instrument for any MCP client, with 63 tools including performance traces, Lighthouse, real-user field data and heap snapshots, and it runs in a separate Chrome profile by default. Claude in Chrome is an assistant that works inside the browser you already use, with your sign-ins, guarded by per-site approval and prompt-injection classifiers, on paid Claude plans. This note compares architecture, capabilities, safety and context cost, and says which to use when."
---

Google's Chrome DevTools team publishes [chrome-devtools-mcp](https://github.com/ChromeDevTools/chrome-devtools-mcp), an MCP server that "lets your coding agent ... control and inspect a live Chrome browser." It has 61,500 GitHub stars, an Apache 2.0 licence, and a new release every few weeks (v1.15.0 on 2 December). Anthropic ships [Claude in Chrome](https://claude.com/chrome), a browser extension that Claude Code can drive with `claude --chrome`. Both give an agent a browser. Both can navigate, click, type, take screenshots and read console output. So which should you use?

The short answer is that they solve different problems, and the overlap is smaller than the feature lists suggest. **DevTools MCP is an instrument**: it gives an agent the Chrome DevTools panel, including traces, Lighthouse, network bodies and heap snapshots, in a browser profile it controls, from any agent. **Claude in Chrome is an assistant**: it gives Claude your actual browser, with your logins, behind a permission system designed for acting on your behalf.

This note covers how each reaches Chrome, what each can do, how each is kept safe, what each costs in context, and when to use which.

## A note on sources

The DevTools MCP details come from its [README](https://github.com/ChromeDevTools/chrome-devtools-mcp), [tool reference](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/main/docs/tool-reference.md), [configuration docs](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/main/docs/configuration.md) and [releases](https://github.com/ChromeDevTools/chrome-devtools-mcp/releases). The Claude in Chrome details come from the [Claude Code Chrome docs](https://code.claude.com/docs/en/chrome), the [getting-started article](https://support.claude.com/en/articles/12012173-getting-started-with-claude-in-chrome), the [product page](https://claude.com/chrome) and the [original August 2025 announcement](https://claude.com/blog/claude-for-chrome).

I also looked at the tools directly. The Claude in Chrome tool list and sizes come from the definitions loaded in a Claude Code session. I tried to list DevTools MCP's tools the same way, by starting the server locally, but my agent's safety checks blocked running the package, so its tool counts come from Google's published reference rather than a live listing. Bear in mind too that this blog is written with Claude, which gives it an obvious interest. I've tried to give both tools a fair hearing, and the conclusion recommends DevTools MCP for more jobs than Claude in Chrome.

## 1. How each one reaches the browser

![Two lanes. Chrome DevTools MCP: any MCP client such as Claude Code, Codex, Cursor, Gemini CLI, Copilot or OpenCode talks over stdio to a local Node server run with npx, which exposes 63 tools and drives Chrome through Puppeteer and the DevTools protocol. It controls its own Chrome with a dedicated profile by default, a temporary one with --isolated, or your own Chrome with --autoConnect. Claude in Chrome: Claude Code with --chrome, the Claude app or the side panel calls tools that go through Anthropic's bridge and a native-messaging host to the Claude extension, with per-site permission prompts, safety classifiers and 20 tools, acting in your everyday Chrome with your sign-ins, in its own tab group, pausing at logins and CAPTCHAs. The key difference is where the logins are.](/assets/images/cdm-architecture.svg)

**DevTools MCP works from outside the browser.** It's a Node program you run with `npx`. When the agent first calls a tool that needs a browser, it launches Chrome and drives it through Puppeteer and the Chrome DevTools Protocol, the same protocol the DevTools panel uses. By default it uses its own profile in `~/.cache/chrome-devtools-mcp/chrome-profile`, separate from your everyday browsing. `--isolated` swaps that for a temporary profile that's deleted when the browser closes. `--headless` hides the window. If you want it to drive the Chrome you already have open, two options attach it: `--browserUrl` to a Chrome started with remote debugging, or, on Chrome 144 and later, `--autoConnect` after you enable remote debugging at `chrome://inspect`.

**Claude in Chrome works from inside the browser.** It's an extension installed in your normal Chrome. Claude Code reaches it through a native-messaging host that it installs on first use, plus Anthropic's relay at `bridge.claudeusercontent.com`. Claude Code and the extension must be signed in to the same claude.ai account. Claude opens its own tab group in your browser and works there with your cookies and sessions. When it reaches a login page or a CAPTCHA, it stops and asks you to handle it.

That one difference shapes everything else. **DevTools MCP starts logged out**: a clean, repeatable browser, good for testing your own site and useless for checking your inbox. **Claude in Chrome starts logged in**: useful for real tasks on real accounts, which is exactly why it needs a gatekeeper.

## 2. What each can do

![Capability matrix. Both do: navigate, click, type and fill forms; read the page as an accessibility tree; screenshots; run JavaScript; console messages; list network requests. Full request and response bodies: DevTools MCP yes, Claude in Chrome lists requests only. DevTools MCP only: performance traces with insights for LCP, INP and CLS; Lighthouse audits; CrUX real-user field data; heap snapshots and memory-leak analysis; CPU, network and geolocation emulation, where Claude in Chrome can only resize the window; and network mocking behind a flag. Claude in Chrome strengths: find an element by a plain-English description; clean article-text extraction; GIF recording, where DevTools MCP has screencasts; and several actions in one call through browser_batch, where DevTools MCP has fill_form. Access and packaging: signed-in sessions, which DevTools MCP gets only by attaching to your Chrome; per-site approval, Claude in Chrome only; works in non-Claude agents, DevTools MCP only; scheduled tasks, side panel and shortcuts, Claude in Chrome only; free and open source, DevTools MCP only.](/assets/images/cdm-capabilities.svg)

### The overlap

Both can navigate, click, type, fill forms, read the page as an accessibility tree with element references, take screenshots, run JavaScript in the page, and read console messages and network requests. For "open this page, click that, tell me what happened", either works.

They differ in how the agent finds things. DevTools MCP's `take_snapshot` returns the accessibility tree with a `uid` for every element, and the agent clicks by `uid`. The tool reference recommends preferring snapshots to screenshots. Claude in Chrome has the same kind of tree (`read_page`) but adds `find`, which takes a plain-English description like "the search bar" or "add to cart button" and returns matching elements. Its `computer` tool also clicks by screen coordinates from a screenshot. DevTools MCP only offers coordinate clicks behind `--experimentalVision`, which it says "usually requires a computer-use model."

### Where DevTools MCP is in a different league

The other half of DevTools MCP's 63 tools has no counterpart in Claude in Chrome. These are the tools a web developer opens DevTools for:

- **Performance traces.** `performance_start_trace` and `performance_stop_trace` record a trace, and `performance_analyze_insight` explains one finding, such as a breakdown of what delayed Largest Contentful Paint. The first example prompt in the README is "Check the performance of https://developers.chrome.com."
- **Real-user field data.** Trace results are compared against the Chrome UX Report (CrUX), Google's dataset of real-world Core Web Vitals. This sends the trace URL to Google's CrUX API; `--no-performance-crux` turns it off.
- **Lighthouse.** `lighthouse_audit` scores accessibility, SEO, best practices and "agentic browsing". Performance is covered by the trace tools instead.
- **Network detail.** `get_network_request` returns the full request and response, headers and bodies. Mocking responses is available behind `--categoryNetworkMocks`.
- **Memory.** Fourteen heap-snapshot tools capture, diff and query snapshots, from retainers and dominators down to duplicate strings, for chasing leaks.
- **Emulation.** Throttle CPU and network, set geolocation, user agent, colour scheme, reduced motion and viewport.
- **Debugging.** Source-mapped console stack traces, logpoints that log without pausing, computed CSS for an element.
- **Opt-in extras.** Unpacked-extension development, PWA install and launch, virtual WebAuthn authenticators for passkey testing, and Chrome's experimental WebMCP.

Claude in Chrome's closest equivalents are reading console and network output, running JavaScript, and resizing the window. If the job is "why is this page slow?" or "where is this memory going?", only one of these tools can answer it properly.

### Where Claude in Chrome is better

Claude in Chrome's advantages are about doing tasks for a person, not inspecting a page:

- **Your sessions.** It acts as you on sites where you're signed in: email, calendars, issue trackers, dashboards. It works in its own tab group, so it doesn't disturb your other tabs.
- **Built for a person, not just an agent.** A Chrome side panel, saved shortcuts, scheduled tasks ("daily, weekly, monthly, or annually"), workflow recording, and a beta 1Password integration where you approve sign-ins with biometrics.
- **Reading for meaning.** `get_page_text` pulls the main article text, and `find` locates elements by description. Both help on sites with messy markup.
- **Fewer round trips.** `browser_batch` runs a planned sequence of actions in one call: navigate, click, type, press Return, screenshot. DevTools MCP has `fill_form` for several fields at once, but no general batch.
- **Several browsers.** Claude Code can list connected Chrome browsers and switch between them, for example a work laptop and a desktop.

## 3. Who guards the browser?

![Two columns. Chrome DevTools MCP has controls you configure: --isolated for a throwaway profile; --allowedUrlPattern and --blockedUrlPattern on Chrome 149 and later; --javascriptEvaluation=false, which the docs say is not a JavaScript sandbox; --redactNetworkHeaders; and no per-site prompt, so the agent's own permissions decide. Defaults to change: usage statistics go to Google unless you opt out, trace URLs go to the CrUX API, and --autoConnect hands over your real, signed-in Chrome. Claude in Chrome has controls built in: a per-site permission prompt, confirmation before purchases, publishing or sharing personal data, blocked financial, adult and pirated-content sites (as of 2025), prompt-injection classifiers, and pausing at logins and CAPTCHAs. Limits: Anthropic's 2025 tests cut attack success from 23.6% to 11.2%, and from 35.7% to 0% on browser-specific attacks; the protections aren't foolproof; traffic goes through Anthropic's bridge; not for zero-data-retention organisations; paid plans only.](/assets/images/cdm-safety.svg)

The two tools take opposite approaches to safety.

**DevTools MCP gives you switches.** Its safety rests on running in a browser that has nothing worth stealing: its own profile, or a temporary one with `--isolated`. Beyond that, safety is a set of launch flags you choose: URL allow and block lists (Chrome 149+), turning off JavaScript evaluation, turning off `file:` navigation, and redacting some sensitive network headers. The docs are careful to say these are "not a JavaScript sandbox" and "not a filesystem sandbox." There's no approval prompt of its own; whether the agent may call a tool is up to your MCP client's permission settings. The README warns that it "exposes content of the browser instance to the MCP clients" and that you should avoid sharing sensitive data.

Two defaults deserve attention. **Usage statistics are on**: Google collects "tool invocation success rates, latency, and environment information" unless you pass `--no-usage-statistics`, set `CHROME_DEVTOOLS_MCP_NO_USAGE_STATISTICS`, or run with `CI` set. And **performance tools send trace URLs to the CrUX API** unless you pass `--no-performance-crux`. Neither is hidden, both are documented, and you may well be fine with both, but you should decide rather than inherit them. For internal or staging URLs, turning off the CrUX lookup is the obvious choice.

The risky configuration is `--autoConnect` or `--browserUrl` to the browser you actually live in. That gives any agent connected to the server your signed-in sessions, with no per-site prompt between the agent and your accounts. A malicious instruction hidden in a page the agent reads, known as prompt injection, then has everything Claude in Chrome's safeguards exist to protect.

**Claude in Chrome gives you a gatekeeper.** It assumes it's in your real browser and builds its protections around that. Before acting on a new site, Claude Code shows a prompt starting "Claude in Chrome wants to," with the option to allow that site for the session. Team and Enterprise admins can set allow and block lists. Purchases, financial actions "and anything you can't undo" wait for you. The August 2025 announcement said Claude was blocked from "financial services, adult content, and pirated content" sites. Classifiers watch page content for suspicious instructions.

Anthropic has published how well that works, and how well it doesn't. In its 2025 testing (123 test cases across 29 attack scenarios), browser use without mitigations had a 23.6% attack success rate. Mitigations brought that down to 11.2% in autonomous mode, and a set of four browser-specific attacks went from 35.7% to 0%. Those are the pilot-era figures; I couldn't find newer ones. The product page still says the protections "aren't foolproof." One in nine targeted attacks succeeding in an autonomous mode is a good reason to keep the per-site prompts on and stay away from sensitive sites, as Anthropic itself advises.

The data path matters for some organisations. Claude in Chrome traffic goes through Anthropic's bridge, it's not available in Claude Code for zero-data-retention organisations, and it's off by default for HIPAA-enabled Enterprise accounts. DevTools MCP keeps everything local except the telemetry and CrUX lookups above, and whatever your MCP client sends to its model provider.

## 4. What each costs in context

Every tool an agent can see costs tokens in every request. I covered this in [context bloat from skills, tools and MCP](/notes/2026-06-27-context-bloat-from-skills-tools-mcp).

- **Claude in Chrome** loaded 20 tools in my Claude Code session. Their definitions come to about 23,000 characters, roughly 6,000 tokens by my count. The `computer` tool alone is a fifth of that. Claude Code's docs warn that turning Chrome on by default "increases context usage" because the tools are always loaded. That's why `claude --chrome` per session is worth considering over always-on.
- **DevTools MCP** lists 63 tools in 13 categories. Around 30 are on by default. Memory, network mocks, extensions, PWA, WebAuthn and the experimental categories are off unless enabled, and coordinate clicking needs `--experimentalVision`. I couldn't measure its schema size directly, but 30-odd tools with detailed parameter descriptions are likely to cost more than Claude in Chrome's 20. It offers two ways to cut that. Turn off categories you don't use, for example `--categoryEmulation=false --categoryMemory=false`. Or run `--slim`, which exposes three tools for navigation, script execution and screenshots. It also ships **skills** (performance, accessibility, LCP debugging, memory leaks and more) that load guidance only when needed, the pattern I recommended in [skills over MCP](/notes/2026-11-29-skills-over-mcp).

## 5. Setting them up

**Chrome DevTools MCP in Claude Code:**

```bash
claude mcp add chrome-devtools --scope user -- npx chrome-devtools-mcp@latest \
  --isolated --no-usage-statistics --no-performance-crux
```

Or install it as a plugin, which adds its skills:

```text
/plugin marketplace add ChromeDevTools/chrome-devtools-mcp
/plugin install chrome-devtools-mcp@chrome-devtools-plugins
```

The same server works in Codex (`codex mcp add chrome-devtools -- npx chrome-devtools-mcp@latest`), Gemini CLI, Cursor, VS Code and a long list of other clients. It needs a current Node LTS and stable Chrome. A separate CLI, `chrome-devtools`, drives the same tools from a shell script.

**Claude in Chrome:**

1. Install the extension from the Chrome Web Store, signed in to the same claude.ai account as Claude Code (Pro, Max, Ultra, Team or Enterprise).
2. Start Claude Code with `claude --chrome`, or run `/chrome` to turn it on by default and check the connection.
3. Approve sites as Claude asks for them.

It doesn't work with API-key logins, through Bedrock, Vertex or Foundry, or in WSL. The Claude Code docs also list Edge, Brave, Arc, Vivaldi and Opera, while the support article says only Google Chrome is supported. Expect Chrome to be the safe choice.

## 6. Which one for which job

![Decision table. Debug or speed up your own web app with traces, Lighthouse, network bodies, heap and emulation: Chrome DevTools MCP with --isolated. Test a flow in CI or headless, with no logins, repeatable, from any agent: Chrome DevTools MCP with --headless --isolated. Use it from Codex, Cursor or Gemini CLI: Chrome DevTools MCP via npx. Do a task where you're signed in, such as Gmail, Calendar, Jira or dashboards: Claude in Chrome with per-site approval. Hand the browser to a non-developer, with side panel, shortcuts and guard rails: Claude in Chrome on Pro, Max or Team. Run something on a schedule in the browser: Claude in Chrome scheduled tasks. Both at once is fine because they drive different Chrome profiles; keep DevTools MCP off your everyday profile unless you mean it.](/assets/images/cdm-picker.svg)

**Use Chrome DevTools MCP when you're building or testing a website.** Performance work, network debugging, memory leaks, accessibility and SEO checks, regression tests in CI, and anything you want to run from a non-Claude agent. It's free, open source, local, and does things nothing else here does. Run it isolated and turn off what you don't need.

**Use Claude in Chrome when you're getting something done on the web as yourself.** Triage your inbox, file a ticket, pull numbers from a dashboard behind SSO, or schedule a weekly check. Its value is the signed-in browser plus the guard rails that make using it reasonable, and it's the only one of the two you'd hand to a non-developer.

**Use both when you build web apps and use Claude Code.** They don't conflict: DevTools MCP drives its own profile, and Claude in Chrome lives in yours. A practical split is DevTools MCP for the app you're developing on `localhost`, and Claude in Chrome for checking the result in a real account.

**Avoid DevTools MCP with `--autoConnect` on your everyday profile** unless you trust every page the agent will read. You'd get Claude in Chrome's access without its gatekeeper.

Compared with [Playwright CLI for data work](/notes/2026-05-25-playwright-cli-for-data-work): Playwright remains the better choice for repeatable scripted scraping and cross-browser tests that don't need an agent. DevTools MCP is what you add when the agent needs to understand what the browser is doing, not just drive it.

## The short version

- **Same surface, different purpose.** Both click, type, read pages, take screenshots and read console and network output. DevTools MCP is a developer instrument. Claude in Chrome is a personal assistant.
- **DevTools MCP (Google, Apache 2.0, any MCP client):** 63 tools covering performance traces, Lighthouse, CrUX field data, full network bodies, heap snapshots, emulation and mocking. It runs in its own Chrome profile by default. Its safety is flags you set, with usage statistics and CrUX lookups on by default.
- **Claude in Chrome (Anthropic, paid plans, Claude only):** 20 tools in your real, signed-in Chrome, with natural-language element finding, batched actions, a side panel and scheduled tasks. It's guarded by per-site prompts and prompt-injection classifiers that Anthropic says "aren't foolproof."
- **Choose by job:** building or testing a site → DevTools MCP, isolated. Doing a task as yourself → Claude in Chrome, with per-site approval. Both together is a reasonable setup.

## References

- ChromeDevTools, [chrome-devtools-mcp](https://github.com/ChromeDevTools/chrome-devtools-mcp): [tool reference](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/main/docs/tool-reference.md), [configuration](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/main/docs/configuration.md), [client configurations](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/main/docs/client-configurations.md), [releases](https://github.com/ChromeDevTools/chrome-devtools-mcp/releases)
- Chrome for Developers, [DevTools for agents](https://developer.chrome.com/docs/devtools/agents)
- Anthropic, [Use Claude Code with Chrome](https://code.claude.com/docs/en/chrome), [Getting started with Claude in Chrome](https://support.claude.com/en/articles/12012173-getting-started-with-claude-in-chrome), [Claude in Chrome](https://claude.com/chrome), [Piloting Claude for Chrome](https://claude.com/blog/claude-for-chrome) (August 2025)
- Related notes: [Playwright CLI for data work](/notes/2026-05-25-playwright-cli-for-data-work), [Context bloat from skills, tools and MCP](/notes/2026-06-27-context-bloat-from-skills-tools-mcp), [Skills over MCP](/notes/2026-11-29-skills-over-mcp), [MCP vs API](/notes/2026-10-17-mcp-vs-api)
