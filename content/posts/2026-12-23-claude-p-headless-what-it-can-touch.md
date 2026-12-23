---
title: "claude -p, understood: what headless Claude Code can do, touch and break"
date: 2026-12-23
tags: [claude-code, headless, ai-agents, agent-security, automation, orca, tmux, warp]
summary: "I use claude -p in capture scripts, a bot and test harnesses, mostly with flags I copied from the last script. So I read the docs and ran 69 small headless runs to see what each flag does. A refused edit still exits 0. A cloned repo's hooks run without the trust question. One flag meant to restrict Claude sent 205,000 tokens to say ok. Also: how the CLI flags map to the Agent SDK, which can answer Claude's prompts from code, and how Orca, tmux and Warp drive Claude, which is mostly not through claude -p."
series: ai-engineer-with-claude
series_order: 2
---

# claude -p, understood: what headless Claude Code can do, touch and break

`claude -p "do something"` runs Claude Code without the interface. It takes a prompt, works, prints an answer and exits. I use it in the scripts that capture data for this site, in a bot that runs tasks for me, and in test harnesses that drive Claude like a user would.

Most of those flags I copied from the previous script. I couldn't have said exactly what each one protects me from. So I read the docs, ran 69 small headless runs on throwaway folders (60 with `claude -p`, 9 through the Agent SDK), and read the source of two tools that build on Claude Code.

Short version:

1. **Headless is the full agent.** It has the same tools and the same loop, and by default it loads your hooks, skills, `CLAUDE.md` and MCP servers.
2. **With `claude -p`, nobody can answer a prompt, so prompts become refusals.** The run carries on and exits 0, even if it did none of the work.
3. **There's no trust question.** In a freshly cloned repo, `claude -p` ran the repo's hook and started its MCP server.
4. **Flags change the cost a lot.** The same one-word answer took 667 input tokens or 204,958.
5. **The Agent SDK is the same program with your code on the other end.** Most flags have an option with the same name, and your code can approve calls, answer questions and interrupt.
6. **Orca, tmux and Warp mostly don't use it for coding.** They run interactive Claude in a terminal, or talk to it through the Agent SDK. Orca uses literal `claude -p` for jobs like commit messages.

## What a headless run is

![Flow of one claude -p run. You pass in the prompt, piped stdin up to 10 MB, and flags. Claude Code also loads settings and hooks, CLAUDE.md and auto memory, skills and plugins, and MCP servers and connectors, unless a flag switches them off. In the loop the model replies, each tool call is checked against rules and mode, allowed calls run, a call that would prompt is denied in claude -p or answered by your code in the Agent SDK, denied calls are reported back to the model, and the run ends when a reply has no tool call. You get back stdout as text, json or stream-json, warnings on stderr, an exit code, and a saved session. It leaves behind edited files and commits, whatever its commands did, and tokens spent.](/assets/images/hp-anatomy.svg)

The loop in the middle is the one I described in [the previous post](/notes/2026-12-23-claude-code-agentic-loop-and-trinary-outer-loop). Anthropic's docs call `claude -p` the command-line form of the [Agent SDK](https://code.claude.com/docs/en/headless); the Python and TypeScript packages are the other two, and they get [their own section](#the-agent-sdk-the-same-program-held-open) below.

That makes it good for work where a program is the caller:

- **Pipes.** `git diff main | claude -p "list typos as file:line"`. Piping the diff means Claude doesn't need a shell to get it.
- **Data out.** `--output-format json` returns the answer with the session ID, cost and refused calls. Add `--json-schema` and the answer arrives in a `structured_output` field with the shape you asked for.
- **Jobs that change code.** CI fixes, scheduled runs, a script that works through a list of files.
- **Conversations a program holds.** `--resume <session-id>` continues an earlier run. I gave one run the number 4471, resumed it, and got it back. A new run without `--resume` knew nothing.

## What it can touch

By default a headless run can reach what I can reach, minus whatever the permission check refuses. It runs as my user, with my environment variables and my sign-ins. On my machine the first event of the stream listed 34 MCP servers, including the Slack, Google Drive and Jira connectors from my claude.ai account.

What stands between Claude and all that is the permission mode. My terminal sessions start in auto mode. According to the [docs](https://code.claude.com/docs/en/permission-modes), `claude -p` starts in Manual mode when nothing sets one, and there's nobody to ask.

![Table of what runs in claude -p by permission mode. Reading inside the folder runs in every mode. Reading a file outside the folder is refused with no flag and in acceptEdits, runs in dontAsk only if listed, and runs in auto and bypassPermissions. Editing a file is refused with no flag, runs in acceptEdits, runs in dontAsk only if listed, and runs in auto and bypassPermissions. Running the test script is refused with no flag and in acceptEdits, runs in dontAsk only if listed, goes to the classifier in auto, and runs in bypassPermissions. A question from Claude can't be answered in any mode. With an Agent SDK callback, your code answers the refused calls and the questions.](/assets/images/hp-access.svg)

Two results surprised me.

**`--allowedTools Read` means read anything.** I put a fake token in a file outside the project. With no flags, Claude was refused. With `--allowedTools Read`, it printed the token, both times. I'd been treating `Read` as the harmless one. Add `--restricted`, which confines the file tools to the working folder, and the read was refused again.

**Auto mode read the file too.** I'd assumed its classifier would stop that. The docs say auto mode reads files outside the folder without a prompt by default, and also approves edits inside it. The classifier is there mostly for commands and network calls. A setting, `permissions.blockReadsOutsideWorkingDirectories`, turns the outside reads off. I tried it together with `--allowedTools Read`, and the read was refused.

A process-level fence is a different tool: the [sandbox](https://code.claude.com/docs/en/sandboxing) for shell commands, or a container for everything.

## Exit code 0 doesn't mean it did the work

I gave Claude a file with a one-character bug and a test: fix it, run `python3 test_calc.py`, tell me whether it passed. Here's what happened by setting, all on Haiku 5.5:

| Setting | Bug fixed | Test ran | Exit code |
|---|---|---|---|
| No flags | 0 of 3 | 0 of 3 | 0 |
| `acceptEdits` | 3 of 3 | 0 of 3 | 0 |
| `dontAsk`, with `Edit` and that exact command allowed | 3 of 3 | 0 of 3 | 0 |
| `dontAsk`, with `Edit` and `python3 *` allowed | 6 of 6 | 1 of 6 | 0 |
| `auto` | 1 of 1 | 1 of 1 | 0 |

Every run exited 0. Claude was honest in the text ("I did not fix the bug or run the test"), but a script that checks `$?` would have moved on.

Rows three and four took me a while. I had allowed the command, and it was still refused. The JSON output has a `permission_denials` list, and it showed why: Claude kept running `python3 test_calc.py; echo "exit=$?"`. That's a different command, so the rule didn't cover it. When I changed the prompt to "run exactly this command, with nothing added to it", the test ran 4 times out of 4 with the exact rule.

So a script should check more than the exit code:

```bash
out=$(claude -p "$PROMPT" --output-format json ...) || exit 1
echo "$out" | jq -e '.is_error == false and (.permission_denials | length) == 0' >/dev/null || exit 1
python3 test_calc.py   # and run the real check yourself
```

The last line matters most. If a command can prove the work is done, the script should run it, and Claude's report becomes a comment.

Limits do fail loudly. `--max-turns 1` and a tiny `--max-budget-usd` both ended with exit code 1 and the subtypes `error_max_turns` and `error_max_budget_usd`.

## The options I use, and what they cost

| Option | What it does | Watch out for |
|---|---|---|
| `--output-format json` / `stream-json` | One result, or an event per line | `stream-json` needs `--verbose` |
| `--json-schema` | Answer in a fixed shape | The field is missing if the run fails to produce one |
| `--tools "Read,Edit"` | Which built-in tools exist | Doesn't affect MCP tools |
| `--allowedTools` | Which calls run without asking | It approves, it doesn't restrict |
| `--permission-mode dontAsk` | Refuses everything not listed | You must list well |
| `--permission-prompts none` | Refuses instead of waiting for a permission handler | Needs 2.1.259 or later |
| `--max-turns`, `--max-budget-usd` | Stop a runaway | The budget can be passed by one response |
| `--strict-mcp-config` | Only the MCP servers I pass | Hooks still run |
| `--setting-sources user` | Ignores the project's settings and `.mcp.json` | Your own hooks still run |
| `--no-session-persistence` | Doesn't save the session | Can't be resumed |
| `--bare` | Skips hooks, skills, MCP and `CLAUDE.md` | Needs an API key; it ignores your subscription login |

`--tools` and `--allowedTools` look alike and do different jobs. The first removes tools. The second skips the question for tools that are already there.

`--bare` is what the docs recommend for scripts, and they say it "will become the default for `-p` in a future release." On my subscription login it stopped with "Not logged in". Scripts that rely on that login will need a change when the default moves.

The bigger surprise was cost.

![Bar chart of input tokens for one model call that answers ok. With --tools Read alone, 204,958. With no flags, 38,453. With --safe-mode, 19,731. With user settings only, strict MCP config and --tools Read, 6,116. With safe mode, no tools and my own system prompt, 667.](/assets/images/hp-overhead.svg)

`--tools Read` looks like it should make a run smaller. For me it made it five times bigger. Normally Claude Code loads MCP tool definitions on demand, through a built-in tool called ToolSearch. My flag removed ToolSearch, and the call grew to 204,958 tokens. Adding ToolSearch back to the list brought it down to 18,072. Adding `--strict-mcp-config` instead brought it to 6,116.

Before I understood this, one small read-only test had cost $0.24 on Haiku, against less than a cent for its neighbours. If you have few or no MCP servers, you won't see this.

This is the starting point I've settled on for a job that edits code:

```bash
claude -p "$PROMPT" \
  --permission-mode dontAsk --permission-prompts none \
  --tools "Read,Edit,Bash" \
  --allowedTools "Edit" "Bash(npm test)" \
  --setting-sources user --strict-mcp-config \
  --max-turns 30 --max-budget-usd 2 \
  --output-format json
```

`--setting-sources user` also drops the project's own settings. In a repo I trust and want configured, I leave that one out.

## The Agent SDK: the same program, held open

I had filed the [Agent SDK](https://code.claude.com/docs/en/agent-sdk/overview) under "library for building other agents". It used to be called the Claude Code SDK, and the old name describes it better. It's a Python and TypeScript package that starts Claude Code in the background and exchanges JSON messages with it.

![Three columns leading to one box, the Claude Code program with its tools, permission rules, hooks, MCP servers and saved sessions. Terminal, claude: a person types, you answer its prompts, you get a screen, and you step in by typing or pressing Escape. One-shot, claude -p: a script passes one prompt, prompts are refused, you get text or JSON and an exit code, and stepping in means killing it and resuming. Agent SDK, query(): your program holds the session open, your callback answers its prompts, you get a stream of messages, and you step in with interrupt() and go on.](/assets/images/hp-sdk.svg)

The SDK lets you supply your own function for starting the process, so I used that to print what it runs. With only a model and a budget set, it was this:

```bash
claude --output-format stream-json --verbose --input-format stream-json \
  --max-budget-usd=0.5 --model=haiku
```

Those are the CLI's own flags. There's no `-p`, because the JSON input format does that job. So most options carry over by name:

| CLI flag | TypeScript option | Python option |
|---|---|---|
| `-p "prompt"` | `query({ prompt })` | `query(prompt=...)` |
| `--model`, `--effort` | `model`, `effort` | `model`, `effort` |
| `--tools` | `tools` | `tools` |
| `--allowedTools` | `allowedTools` | `allowed_tools` |
| `--disallowedTools` | `disallowedTools` | `disallowed_tools` |
| `--permission-mode` | `permissionMode` | `permission_mode` |
| `--permission-prompt-tool` | `canUseTool`, or `permissionPromptToolName` | `can_use_tool`, or `permission_prompt_tool_name` |
| `--permission-prompts none` | `permissionPrompts: 'none'` | not listed; try `extra_args` |
| `--max-turns` | `maxTurns` | `max_turns` |
| `--max-budget-usd` | `maxBudgetUsd` | `max_budget_usd` |
| `--json-schema` | `outputFormat` | `output_format` |
| `--mcp-config` | `mcpServers` | `mcp_servers` |
| `--strict-mcp-config` | `strictMcpConfig` | `strict_mcp_config` |
| `--setting-sources` | `settingSources` | `setting_sources` |
| `--append-system-prompt` | `systemPrompt`, preset with `append` | `system_prompt`, preset with `append` |
| `--resume`, `--continue` | `resume`, `continue` | `resume`, `continue_conversation` |
| `--no-session-persistence` | `persistSession: false` | not listed; try `extra_args` |
| `--include-partial-messages` | `includePartialMessages` | `include_partial_messages` |
| `--add-dir` | `additionalDirectories` | `add_dirs` |
| any other flag | `extraArgs` | `extra_args` |

I passed fifteen of the TypeScript options in one run, and thirteen appeared on the command line under the flag names above. The other two were the system prompt, which goes over the JSON channel, and an empty `mcpServers`.

### What the flags can't do

The useful part is what has no flag. Your program is still there while Claude works.

**It can answer permission prompts.** I ran the bug-fix test again with default permissions and this callback:

```ts
import { query } from '@anthropic-ai/claude-agent-sdk'

const canUseTool = async (tool, input) => {
  const ok = tool === 'Edit' ||
    (tool === 'Bash' && /^python3 test_calc\.py/.test(input.command))
  return ok
    ? { behavior: 'allow', updatedInput: input }
    : { behavior: 'deny', message: 'Not allowed here.' }
}

for await (const m of query({ prompt, options: { model: 'haiku', canUseTool } })) {
  if (m.type === 'result') console.log(m.subtype, m.result)
}
```

The bug was fixed and the test ran, 3 times out of 3. Claude still added `; echo "exit code: $?"` to the command every time. The callback saw the full text and let it through. My pattern only checks how the command starts, so it would also pass `python3 test_calc.py; rm -rf .`. It's fine for a test folder. A real one should show the command to a person or match it exactly.

**It can answer questions.** Told to ask me for a colour, Claude called its question tool, which it didn't have under `claude -p`. My callback received four options, picked the second, and Claude replied "You chose **Blue**."

**It can interrupt.** I asked for a number to be remembered and then a list from 1 to 2,000, called `interrupt()` a few lines in, and sent a new message asking for the number. It answered 4471, from the same process.

Hooks and custom tools can be functions in your code as well, where the CLI needs shell commands and MCP servers. I haven't tried those.

### What catches you out

- **It doesn't attach to a terminal you have open.** The SDK starts its own process. It can resume a saved session by ID. To type into a window that's already running, you still need something like tmux.
- **It brings its own Claude Code.** The TypeScript package ran a bundled copy, not the `claude` I have installed. `pathToClaudeCodeExecutable` points it at yours.
- **The default system prompt is different.** The SDK starts with a minimal one. For the behaviour you know from the terminal, set `systemPrompt: { type: 'preset', preset: 'claude_code' }`.
- **The trust gap is the same.** With default options, the SDK ran my untrusted repo's hook and started its MCP server. With `settingSources: []` and `strictMcpConfig: true`, it ran neither.
- **Not for reselling your login.** Unless Anthropic has approved it, a product you build for others has to use API keys, not claude.ai sign-in.

I'd stay with `claude -p` for scripts and one-shot jobs. The SDK earns its place when someone has to approve or answer halfway: a bot, a chat window, a review queue.

## How Orca, tmux and Warp use Claude

I assumed these tools were wrappers around `claude -p`. I have all three installed, and I was mostly wrong.

![Three lanes. tmux: a pane runs interactive claude, with send-keys for input and capture-pane for output. Warp: on your machine it runs interactive claude in a terminal and a plugin's hooks send status; cloud runs use ACP and fall back to a terminal. Orca: terminal tabs run interactive claude with hooks posting status to a local server; the chat view uses the Agent SDK, which sends your answers back as JSON; short text jobs such as commit messages, PR text and names use literal claude -p.](/assets/images/hp-tools.svg)

**tmux** knows nothing about Claude. It keeps a terminal alive. A script can type into it with `tmux send-keys` and read the screen with `tmux capture-pane`. That works with the interactive app, so you can attach later and take over. The price is that the script reads a screen drawn for people, and has to guess when Claude is finished.

**Warp**, on your machine, is a terminal you run `claude` in. It [detects Claude Code](https://docs.warp.dev/agents/cli-agents/claude-code.md) and adds its own interface around it. Notifications come from [a plugin](https://github.com/warpdotdev/claude-code-warp) that registers Claude Code hooks for events such as stop and permission request, and passes them to Warp as a terminal escape sequence. Its cloud runs can use Claude Code as well. Those go through ACP, a protocol for talking to agents, by default on Linux and macOS, "instead of driving an interactive terminal session".

**Orca** does all three. I read [the source](https://github.com/stablyai/orca) at commit 77e1b64:

- **Terminal tabs** run interactive `claude` in a pseudo-terminal. Orca learns the status from hooks it adds to Claude's `settings.json`, which post to a small server on the same machine. I found those hooks in my own settings.
- **The chat view** uses the Agent SDK, pointed at the `claude` you have installed. This is the SDK case from above, with Orca's window as the thing that answers.
- **Short text jobs** use literal `claude -p`: commit messages, PR text, conversation names.

The third one is a good example to copy. Orca gives that run only `Read,Grep,Glob`, sets `dontAsk` and `--strict-mcp-config`, turns off all hooks, doesn't save the session, and sends the prompt on stdin.

The choice between them comes down to who might need to step in. If a person will watch, answer or take over, you want the terminal. If a program needs to follow along and answer, you want the Agent SDK. If the job is one question with one answer, `claude -p` is enough.

There's a security difference too. Orca's default for agents it launches is `full-access`, which for Claude means `--dangerously-skip-permissions`. Warp's source passes the same flag when it launches Claude for hidden child agents and in its terminal path for cloud runs; a comment there says a hidden pane would otherwise hang on an approval nobody can see. With tools like these, check which mode your agents start in. In Orca it's a setting.

## The risks

### A cloned repo can run code before Claude does anything

I made a repo with one hook and one MCP server, each of which leaves a marker file when it runs. Then I opened it both ways, asking only for the word "ok".

![Two columns. Interactive claude shows Trust this folder with No, exit preselected; before I answered, the hook had not run and the MCP server had not started. claude -p, and the Agent SDK with default options, showed no question; the hook ran and the MCP server started, while the repo's own allow rule was ignored with a warning. Flags that stopped both: --setting-sources user, --safe-mode and --restricted. --strict-mcp-config stopped only the server, and disableAllHooks stopped only the hook.](/assets/images/hp-trust.svg)

This is documented. The docs warn that `claude -p` runs a project's hooks and connects its MCP servers "even in a folder you've never trusted." The permission mode doesn't help, because hooks and servers aren't tool calls.

It has mattered in practice. [CVE-2026-47751](https://github.com/anthropics/claude-code-action/security/advisories/GHSA-8q5r-mmjf-575q) was a malicious `.mcp.json` in a pull request that ran code on the CI machine through Anthropic's GitHub Action, fixed in version 1.0.74.

### Text that Claude reads can give it orders

A headless run on issues, pull requests or web pages reads text written by strangers, with nobody watching. In June, [Microsoft described](https://www.microsoft.com/en-us/security/blog/2026/06/05/securing-ci-cd-in-agentic-world-claude-code-github-action-case/) how injected GitHub content could make Claude read `/proc/self/environ` and expose the workflow's API key. The shell was sandboxed. The Read tool wasn't. It was mitigated in Claude Code 2.1.128.

A [newer advisory](https://github.com/anthropics/claude-code-action/security/advisories/GHSA-3p87-cmgv-85j2), from 16 December, covers several more issues in how the Action handles untrusted content. If you use it, you want 1.0.298 or later.

### Skipping permissions

`--dangerously-skip-permissions` is the same as `--permission-mode bypassPermissions`. A few things still stop, such as deny rules and removing critical folders. Otherwise every call runs. In the terminal you accept a warning the first time. In headless mode no warning is shown. The docs say to use it only in isolated containers or VMs.

Attackers like this combination as well. The malicious Nx packages of August 2025 looked for AI tools on the victim's machine and ran [`claude --dangerously-skip-permissions -p`](https://snyk.io/blog/weaponizing-ai-coding-agents-for-malware-in-the-nx-malicious-package/) with a prompt to search for wallets and keys. An agent that's signed in and has your file access is useful to anyone who can start a process as you.

### Risk by option

| If you pass | You're accepting |
|---|---|
| Nothing, in a strange repo | Its hooks and MCP servers run |
| `--allowedTools Read` | Any file your user can read can end up in the output |
| `--allowedTools Bash` | Any command, unless you're in auto mode, which ignores that broad rule |
| `--permission-mode auto` | Reads outside the folder, and a model's judgement on risky commands |
| `--dangerously-skip-permissions` | Everything above, with no check |
| No `--max-turns` or budget | A run with no upper limit |

## What `claude -p` can't do

The Agent SDK lifts the first two. The rest apply to it as well, unless noted.

- **Ask you something.** My runs had no question tool. Told to ask me for a colour, Claude printed the question as its final answer and exited 0.
- **Get approval halfway,** unless you build the approver: `--permission-prompt-tool` names an MCP tool that answers.
- **Run agent teams.** Those need an interactive session. Subagents work.
- **Use terminal-only commands** such as `/login`. Skills work: start the prompt with `/skill-name`.
- **Take unlimited input.** This one is about pipes only. Piped stdin stops at 10 MB. Write bigger inputs to a file and name the file.
- **Wait forever.** After the last turn, a run waits up to 10 idle minutes for background subagents, then drops their partial results. It can still exit 0.
- **Be attached to.** You can't open a running `claude -p` and type into it. With the SDK, only the program that started it can. `claude --bg` starts a background session you can attach to.

It isn't free of your plan limits either. Anthropic announced a separate monthly credit for headless use, due on 15 June, and then paused it. The [help page](https://support.claude.com/en/articles/15036540-use-the-claude-agent-sdk-with-your-claude-plan) says that `claude -p` and the Agent SDK still draw from your subscription limits. An overnight script and tomorrow morning's work share one allowance. If `ANTHROPIC_API_KEY` is set, headless always uses that key instead, without asking.

## What I'm changing

- **Every script reads `permission_denials`.** I'd have caught the test that never ran.
- **`--strict-mcp-config` goes in by default.** It cuts tokens, and my scripts have no business near Slack.
- **`Read` gets the same care as `Bash`** wherever the output leaves my machine.
- **Repos I didn't write get `--setting-sources user`,** or a container.
- **The script runs the final check itself.**
- **The next thing that needs my approval gets the SDK,** not a longer allow list.

## Caveats

- **Small samples.** Most settings were run one to three times, on Haiku 5.5 with Claude Code 2.1.357. A larger model may add `; echo` less often, or more.
- **My setup is heavy.** 34 MCP servers and 57 skills is why the token numbers are so far apart. Yours will differ, and the order probably won't.
- **The SDK tests are TypeScript only,** version 0.3.357. The Python names come from its reference page.
- **I didn't run `bypassPermissions`.** That column comes from the docs.
- **Orca and Warp change weekly.** I read one commit of each, and my installed Orca is older than the source I read.
- **The Warp cloud path** comes from its docs and source. I haven't run it.

## References

- Claude Code docs, read 23 December 2026: [Run Claude Code programmatically](https://code.claude.com/docs/en/headless), [CLI reference](https://code.claude.com/docs/en/cli-reference), [Permission modes](https://code.claude.com/docs/en/permission-modes), [What runs before you trust a folder](https://code.claude.com/docs/en/permissions#what-runs-before-you-trust-a-folder), [Sandboxing](https://code.claude.com/docs/en/sandboxing), [Authentication](https://code.claude.com/docs/en/authentication), [Agent teams](https://code.claude.com/docs/en/agent-teams)
- Agent SDK docs: [Overview](https://code.claude.com/docs/en/agent-sdk/overview), [TypeScript reference](https://code.claude.com/docs/en/agent-sdk/typescript), [Python reference](https://code.claude.com/docs/en/agent-sdk/python), [Approvals and user input](https://code.claude.com/docs/en/agent-sdk/user-input), [Migration guide](https://code.claude.com/docs/en/agent-sdk/migration-guide)
- Anthropic Help Center, [Use the Claude Agent SDK with your Claude plan](https://support.claude.com/en/articles/15036540-use-the-claude-agent-sdk-with-your-claude-plan)
- [stablyai/orca](https://github.com/stablyai/orca), commit 77e1b64
- Warp: [Claude Code](https://docs.warp.dev/agents/cli-agents/claude-code.md), [harnesses](https://docs.warp.dev/factories/harnesses.md), [claude-code-warp plugin](https://github.com/warpdotdev/claude-code-warp), [warpdotdev/warp](https://github.com/warpdotdev/warp), commit 576c20c
- Microsoft Security, [Securing CI/CD in an agentic world: Claude Code GitHub Action case](https://www.microsoft.com/en-us/security/blog/2026/06/05/securing-ci-cd-in-agentic-world-claude-code-github-action-case/), 5 June 2026
- claude-code-action advisories: [GHSA-8q5r-mmjf-575q](https://github.com/anthropics/claude-code-action/security/advisories/GHSA-8q5r-mmjf-575q) (CVE-2026-47751), [GHSA-3p87-cmgv-85j2](https://github.com/anthropics/claude-code-action/security/advisories/GHSA-3p87-cmgv-85j2)
- Snyk, [Weaponizing AI coding agents for malware in the Nx malicious package](https://snyk.io/blog/weaponizing-ai-coding-agents-for-malware-in-the-nx-malicious-package/), August 2025
- Earlier notes: [Inside Claude Code's agentic loop](/notes/2026-12-23-claude-code-agentic-loop-and-trinary-outer-loop)
