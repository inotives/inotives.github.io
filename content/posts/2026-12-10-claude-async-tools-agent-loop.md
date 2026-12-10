---
title: "Claude Stops Waiting: Async Tools Change the Shape of the Agent Loop"
date: 2026-12-10
tags: [ai-agents, agent-harness, claude, tool-use, async, orchestration, state-management]
series: building-ai-systems
summary: "On 9 December Anthropic made async tools generally available on the Messages API: your app answers a slow tool call with a running result, Claude keeps working, and the real result arrives later. That breaks the oldest assumption in every agent loop, that a tool call is a pause. I go through how the feature works, what it breaks in a harness built for blocking calls, the new failure modes (stale results, abandoned calls, results that look real but aren't), and a small test: one 60-second tool and two fast ones called in parallel, blocking loop against async loop."
---

Every agent loop I have written has the same line in it somewhere. Claude asks for a tool, the loop runs the tool, the loop sends back the result, Claude carries on. While the tool runs, nothing else happens. A 4-minute test suite means 4 minutes of silence, and if Claude asked for a file read in the same breath, that 1-second read sits behind the 4-minute suite too.

On 9 December Anthropic [shipped async tools](https://claude.com/changelog/async-tools-keep-claude-working) to general availability on the Messages API, with a public beta in Claude Managed Agents. The changelog entry is three sentences long. Your app can now answer a tool call with a result marked `"status": "running"`, send the real result in a later message, and give Claude a `wait` tool for when it has nothing else to do. It works on Claude Opus 4.8 and newer.

Three sentences, but they remove the pause, and the pause was holding up a lot of harness design. This post is about what moves when it goes.

Short version:

1. **A tool call can now get more than one result.** The first can say "still running". Later ones carry progress or the outcome. A call is open until a final result lands in `messages`.
2. **The API tracks none of it.** No open connection, no timeout, no list of running calls. Anthropic's docs say the API "reads a call's state only from the conversation". The running-call table lives in your harness.
3. **`end_turn` no longer means done.** Claude can end its turn while a call runs. A loop that exits on `end_turn` drops the result on the floor.
4. **The failure modes are scheduling bugs, not model bugs.** Stale results, abandoned calls, duplicate runs, and text that pretends to be a result.
5. **In my test, the fast results got to the user a minute sooner. The slow one didn't speed up.** With a 60-second tool and two fast ones called together, Claude reported the fast results after about 6 seconds instead of 66. The final answer landed at about the same time either way. It took twice the requests and three times the input tokens.

## How async tools work on the API

The mechanics are small. You declare one extra tool on the first request:

```json
{ "type": "wait_20261101", "name": "wait", "max_wait_seconds": 600 }
```

When Claude calls a slow tool of yours, you start the work and answer straight away with a running result:

```json
{
  "type": "tool_result",
  "tool_use_id": "toolu_01",
  "content": "Started job 12. The tests are still running.",
  "status": "running"
}
```

Claude reads that, does whatever else it can, and then either ends its turn or calls `wait`. A wait call is a tool call your app answers, and the trick is that you don't answer it yet. You *hold* it until a running call has something to send, the user says something, or the time limit passes. Then you answer the wait (`"A result arrived."`) and put the late result in the same message, with the same `tool_use_id` as the original call:

```json
{ "type": "tool_result", "tool_use_id": "toolu_01", "content": "227 passed, 1 failed: test_login" }
```

No `status` means final. `status` can also be `completed` or `failed`, and a late result that is still `running` is a progress update.

![Two lanes. A blocking call: tool_use, the conversation stops, one tool_result ends the call. An async call: tool_use, then a first result with status running sent at once, then optional progress updates that are still running, then a final result, completed or failed, that ends the call. Meanwhile Claude calls other tools, answers the user, calls wait or ends its turn, and each result for the call needs a Claude response before it. Anything after the final result is rejected with a 400, was sent after the call ended. An abandoned call gets a failed result ending "This tool call was stopped before it finished. Its outcome is unknown." The API keeps no connection open, measures no timeout and doesn't report which calls are running.](/assets/images/at-call-lifecycle.svg)

A few limits are worth knowing before you plan around this. Only custom tools you define can be async: not server tools, not MCP connector tools, not the Anthropic-schema bash or text editor tools, not calls made from Claude's own code. If your agent runs slow commands through the bash tool, the docs tell you to give it a separate custom tool for them. Async tools don't work in the Batch API or with the SDK's tool runner, so you write the loop yourself. On-demand compaction returns a 400 once a running or late result is in the history.

The docs are also candid about the cost model. Each late result is another request and another response. For a tool that returns in seconds, an ordinary result is simpler and cheaper. Async is for tools that take minutes.

## What breaks in a harness built for blocking calls

I went through the docs with my own loops in mind. Most of the rules are reasonable on their own. Together they say that the harness has become a small scheduler, whether or not it was designed as one.

**The exit condition is wrong.** Nearly every loop ends with `if stop_reason != "tool_use": break`. With async tools, Claude ending its turn is "a normal part of the conversation, not the end of the work", to quote the docs. It may end its turn to answer the user while the tests run. The loop has to keep going until no call is running, then wait for the next result and send it in a `user` message that only contains late results.

**"One call, one result" is baked into data structures.** If you keep a dict from `tool_use_id` to result, it now needs a list, or a status. There is also an ordering rule: two results for one call need a Claude response between them. If a progress update and the final result arrive while a request is in flight, you merge them into one block with the newer status. Send them separately and you get a 400 (`each tool_use must have a single result`).

**History trimming can orphan a call.** Lots of harnesses drop old messages to save context. Drop the message holding a running call and the late result arrives pointing at a `tool_use_id` the API can no longer find. You keep a call and all its results while it runs, and you keep the tool's definition in `tools` for the rest of the conversation even after the call has ended.

**"The response is the answer" stops being true.** With structured outputs, Claude can end its turn with valid JSON while a call is still running. The docs suggest adding a "finished" field to the schema, or checking your own running calls before treating the JSON as final.

**What the user sees changes.** On some models, text Claude writes before a tool call, `wait` included, comes back as a `thinking` block, which is empty at the default display setting. So the nice "the config says 3 replicas, tests still running" message may never reach your UI. The docs recommend a `send_to_user` tool for these mid-run reports. I used one in the test below, and Claude used it every time.

**Caches go cold during long waits.** A held wait that outlasts the prompt cache's lifetime loses the cache. The docs' fix is to resend the previous request with `max_tokens: 0` before the cache expires, which is a keep-alive timer you now own.

None of these are hard. They are just the work a blocking loop never had to do, because the pause did it for free.

## The state of a run now includes work in flight

In [State Is the Real Agent Interface](/notes/2026-07-30-state-is-the-real-agent-interface) I argued that typed state, not the prompt, is what lets an agent workflow survive retries and handoffs. In [The Checkpoint Is the Real Agent Interface](/notes/2026-08-01-checkpoints-are-the-real-agent-interface) I said a checkpoint should record the decision boundary: the goal, the evidence, and the next permitted step.

Async tools add a field neither post had: **work that has started and not finished.** A checkpoint taken mid-run now has to say which jobs are running, their IDs, and the last result sent for each. The API won't tell you. The conversation records that a call is open, and only your harness knows where the job is and how to reach it.

That changes what "resume" means. If a process dies with a call open and you resume from the transcript, Claude sees a call whose latest result says `running` and may wait for a result that will never come. The docs spell out the fix: unless you can still deliver the real outcome, write a `failed` result that names the job and ends with "This tool call was stopped before it finished. Its outcome is unknown." That sentence ends the call in the conversation. It does nothing to the job, which may still be running on some build server.

So the checkpoint needs a small registry next to the transcript, something like:

```yaml
running_calls:
  - tool_use_id: toolu_01
    tool: run_tests
    job_id: 12
    started_at: 2026-12-10T09:14:03Z
    last_result_sent: running        # running | progress | final
    pending_output: null             # output received but not yet sent
    cancel: "ci cancel 12"
```

`pending_output` is there because of the ordering rule above. Output can arrive while a request is in flight, and it has to wait for Claude's response before it can go out.

[The CPU Renaissance](/notes/2026-06-01-ai-computation-shift-gpu-to-cpu-agent-harness) post argued that harness work, not GPU time, eats most of an agent's wall clock. Async tools are the API admitting it. The harness was already waiting on tools for most of a run; now it is expected to schedule around them.

## The new failure modes

**Stale results.** This is the one I'd worry about most in a coding agent. Claude starts the test suite, then keeps working: it reads files, and nothing stops it editing them. Four minutes later the late result arrives and says `test_login` failed. Failed against which code? The result describes the tree as it was when the job started. The API has no idea, and Claude might not either unless the result says so. My fix would be to put the commit or a content hash in the late result, and to have the tool refuse to start while uncommitted edits are pending. That is my own suggestion, not something from the docs.

**Abandoned calls.** The user cancels, the process restarts, the job hangs. The API never requires a call to end, so an abandoned call lingers until someone writes its `failed` result. The docs also suggest your own overall time limit, longer than your slowest tool, after which you end the calls.

**Duplicate runs.** "In rare cases, Claude calls the same tool again and doesn't use the late result", the docs say. If the tool deploys or pays, a second call has to return the job already running or its stored result, not start another. Idempotency keys, again.

**Results that aren't results.** This is the security angle, and Anthropic gives it a whole page. A result can now show up long after its call, and while a call is running, text in *another* tool's output can look like that call's result. Claude "sometimes treats it as the real result". Their example is an email, written to look like a refund approval, arriving in another tool's output while the agent waits for the real approval. Their answer is the right one: enforce risky steps in your own code. The refund tool takes a refund ID, checks your approval records, and takes the amount and payee from your own data. A `user` message that holds only late results is not the user approving anything.

**Late results nobody can deliver.** On a message thread, which the API only keeps for a short time, a call that runs for minutes can outlive the thread, and the request with its late result gets a 404. Then you replay the conversation from your own copy. Which you have, because you kept one. Right?

## A small test: one slow tool, three parallel calls

I wanted a number for the main promise, that Claude can use fast results while a slow one runs. So I built the smallest loop I could that follows the docs, and a blocking twin.

The task asks Claude for three things at once: run the `api` package tests, read `config/deploy.yaml`, and search the issue tracker for "login timeout". The tools are simulated with sleeps: `read_config` takes 1 second, `search_issues` 2 seconds, `run_tests` 60 seconds. Both loops also offer a `send_to_user` tool, and the system prompt tells Claude to report each result as soon as it has it.

- **Blocking loop:** runs the three calls concurrently, waits for all three, then sends the three results in one message. This is the standard parallel-tool pattern.
- **Async loop:** answers `run_tests` at once with a running result, answers the two fast tools with their normal results, holds `wait` calls, and sends the test result late.

Model `claude-opus-5-5`, effort `medium`, prompt caching on, three runs of each, run from Singapore on 10 December. I measured the time until Claude first reported something to the user, the time until its final answer, the number of requests, and tokens.

![Timelines of run 1 of each loop over 0 to 70 seconds. Claude calls run_tests (60 seconds), read_config (1 second) and search_issues (2 seconds) in parallel at 1.8 seconds. Blocking loop: the fast results are ready at 3.8 seconds but held until the tests finish at 61.8 seconds, and Claude's first and only report arrives at 66.9 seconds, after 2 requests. Async loop: Claude reports the config and the issue search through send_to_user at 5.8 seconds, calls wait at 6.9 seconds, the wait is held for 54.9 seconds, and the final answer arrives at 65.1 seconds, after 4 requests. Means over three runs each: first report 66.5 seconds blocking and 5.8 seconds async; final answer 66.5 and 65.1 seconds; requests 2 and 4; input tokens processed 1,796 and 5,584; output tokens 554 and 641.](/assets/images/at-test-timeline.svg)

| Mean of 3 runs | Blocking | Async |
|---|---|---|
| First report to the user | 66.5 s (66.0–66.9) | **5.8 s** (5.6–6.1) |
| Final answer | 66.5 s (66.0–66.9) | 65.1 s (65.0–65.3) |
| Requests | 2 | 4 |
| Input tokens processed (incl. cache) | 1,796 | 5,584 |
| Output tokens | 554 | 641 |
| Cost per run at list prices | about 1.3¢ | about 1.8¢ |

The runs barely varied, which is what you'd expect when the tools are sleeps.

**The fast results arrived a minute earlier.** In the blocking loop, the config and issue results were ready 3.8 seconds in and then sat in memory for 58 seconds behind the tests. Claude noticed, too. Its final answer in the first blocking run opened with "All three finished at the same time, so I'm reporting them together here instead of one by one." In the async loop, Claude got the fast results with the running result for the tests, reported both through `send_to_user` at about 6 seconds, said the tests were still running, and called `wait`.

**The slow result didn't arrive any sooner.** The final answer came 1.4 seconds earlier on average in the async loop, which I wouldn't read anything into. Async tools don't make a slow tool faster. They let everything else stop queueing behind it.

**It cost more, and for a reason you can see in the logs.** Every async run took four requests. In two of the three, Claude called `send_to_user` and `wait` in the same response. The docs say not to hold a wait that comes with another call, because that would delay the other call's result, so my loop answered it at once with "No news". Claude then called `wait` again on its own, and that second wait was the one held for about 55 seconds. Each of those requests re-reads the conversation, which is where the 3x in input tokens comes from. Caching made most of it cache reads, so in money it came to about 1.8¢ against 1.3¢ per run, at Opus 5.5's list prices. On a real 4-minute test suite, the extra half a cent is nothing next to four minutes of a person staring at a spinner.

**`end_turn` never fired while the tests ran.** In all three runs Claude chose to `wait` rather than end its turn, so my "Claude ended its turn mid-run" branch never ran. That's with a system prompt asking for reports via a tool. A chat UI where the user keeps typing would exercise that branch far more, and I'd test it before trusting it.

This is a toy: three simulated tools, one task, one model, three runs each. It tells you the mechanics behave as documented, and what they cost per round-trip. It doesn't tell you how Claude behaves with ten running jobs or a user interrupting halfway.

## What I'd do with an existing harness

If you have a Messages API loop today and a tool that takes minutes, the change is contained. Roughly in the order I'd do it:

1. Declare `wait` on the first request, even before any tool is async. Adding it later changes `tools` and invalidates the cache.
2. Pick one slow tool and answer it with a running result only if it hasn't finished after a few seconds. The docs list this as an option, and it keeps fast runs of that tool on the cheap path.
3. Replace the loop's exit condition with "no tool call pending *and* no call running".
4. Keep a running-call table next to the transcript, and checkpoint both.
5. Add a `send_to_user` tool so mid-run reports reach the UI.
6. Put a time limit on the whole run, and write `failed` results for anything still open when it passes.
7. Make every tool that changes the world idempotent, and put approvals in code.

The pause made agent loops easy to write. Without it, the loop has to track what is running, what is late and what might be stale. In my own loops I'll start with steps 3 and 4, the exit condition and the running-call table, because those are what they'd get wrong first.

## References

- Claude changelog: [Async tools now keep Claude working](https://claude.com/changelog/async-tools-keep-claude-working) (9 Dec 2026)
- Claude Platform docs: [Async tools](https://platform.claude.com/docs/en/agents-and-tools/tool-use/async-tools)
- Claude Platform docs: [Make tool calls async](https://platform.claude.com/docs/en/agents-and-tools/tool-use/make-tool-calls-async)
- Claude Platform docs: [Build an async tool loop](https://platform.claude.com/docs/en/agents-and-tools/tool-use/async-tool-loop)
- Claude Platform docs: [Manage async tool calls](https://platform.claude.com/docs/en/agents-and-tools/tool-use/manage-async-tool-calls)
- Claude Platform docs: [Handle async tool output safely](https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-async-tool-output-safely)
- Claude Platform docs: [Async tools with other features](https://platform.claude.com/docs/en/agents-and-tools/tool-use/async-tools-with-other-features)
- Claude Platform docs: [Async tool errors](https://platform.claude.com/docs/en/agents-and-tools/tool-use/async-tool-errors)
- Claude Platform docs: [Parallel tool use](https://platform.claude.com/docs/en/agents-and-tools/tool-use/parallel-tool-use)
- Claude Platform docs: [Async tools in Claude Managed Agents](https://platform.claude.com/docs/en/managed-agents/async-tools)
- AI TLDR: [Anthropic releases](https://ai-tldr.dev/releases/org/anthropic/)
- Earlier posts: [State Is the Real Agent Interface](/notes/2026-07-30-state-is-the-real-agent-interface), [The Checkpoint Is the Real Agent Interface](/notes/2026-08-01-checkpoints-are-the-real-agent-interface), [The CPU Renaissance](/notes/2026-06-01-ai-computation-shift-gpu-to-cpu-agent-harness)
