---
title: "Claude Code's best practices moved from the prompt to the setup. I checked mine"
date: 2026-12-29
tags: [claude-code, ai-engineering, developer-workflow, agent-security, hooks, sandbox, ci]
summary: "The Claude Code team says best practice is now about your setup: short instructions, auto mode, deny rules, a sandbox, checks in a hook and CI. I compared this blog's repo with that advice and tested the main parts in throwaway copies. I had no deny rules, no sandbox and a CI that passes a post with a broken image and a dead link. A deny rule stopped cat .env but not a two-line script that read the same file. Here's what I changed, what's left, and what I'm skipping."
series: ai-engineer-with-claude
---

On 19 December I [wrote a list of six things to start doing](/notes/2026-12-19-claude-code-best-practice-repo-review) with Claude Code on this blog. The first was "a five-minute change" to a settings file. The second was to add a project settings file at all. Ten days later, neither existed.

Then I read [Rethinking Claude Code best practices](https://claude.dev/blog/rethinking-claude-code-best-practices/), by Lydia Hallie on the Claude Code team. It's a 38-minute read with one main point: best practice used to be about the prompt, and now it's about the setup. When nobody is watching each step, something other than you has to steer, approve, say no and check.

So I compared this repo with the article, then tested the parts I wasn't sure about in throwaway copies.

Short version:

1. **I'd done the easy half.** My instructions are trimmed and auto mode is configured.
2. **I had nothing that says no.** There were no deny rules, the sandbox was off, and `master` wasn't protected on GitHub.
3. **My CI passed a broken post.** A bad image path and a dead link both got a green tick.
4. **Deny rules are easy to get around by accident.** The sandbox closes most of that, but it also stops me reaching GitHub over SSH.
5. **The first fix was a small script.** It checks the rules that `AGENTS.md` only asked for. That, a hook and the deny rules went in with this post.

Claude Code ran the tests and helped write this. I pay for a yearly Claude plan.

## Where the work went

![Table of five jobs, who does each now according to the article, and how this blog repo scores. Steering: the model plus a short CLAUDE.md; mostly there, with 2 stale facts and 2 conflicts. Approving: auto mode; done, with 1 allow rule and the defaults kept. Saying no: deny rules and a sandbox; missing, with no deny rules and the sandbox off. Checking: tests, a hook, CI and a fresh reviewer; half, with CI but no hook or CI review. Starting sessions: you or one main session; by hand, which is fine for one person.](/assets/images/bpr-jobs.svg)

The article's argument is that the old practices are all still there, but someone else does them. The model does most of the steering. Auto mode does most of the approving. Deny rules and the environment say no, and tests, hooks and CI do the checking.

The first two rely on a model, and the article is open about the limits. In an Anthropic study it cites, 1,053 paid testers were each shown a clearly dangerous command partway through a session. About 14% caught it. Auto mode blocked 89% of the same commands. That's much better than a person clicking through prompts, and it still misses about one in ten.

For the rest, the article suggests one question: if Claude gets this wrong once, can you take it back? Bad code can be reverted. Uncommitted work that's been thrown away can't.

## Steering: mostly fine, with two stale facts

I cut `AGENTS.md` down [two weeks ago](/notes/2026-12-14-your-claude-md-is-making-claude-worse), so I expected little here. I ran the command the article recommends, `/doctor prompt-audit`, on a copy of the repo. It took just under four minutes and used $3.70 of tokens at API prices.

It found two facts that are wrong. The file says the site uses React 18, and `package.json` says 19. It also describes a `public/dashboards/` folder that no longer exists. I checked both, and it's right. The article's advice is to leave out anything Claude can read from the code, because your description goes out of date. Both of mine had.

It also found two places where `AGENTS.md` disagrees with a skill or plugin I have installed. One says to keep working on a single branch, while my own trinary-agents plugin says to use a dedicated one.

## Saying no: the part I didn't have

This was the real gap. I had no deny rules anywhere. A deny rule is a line in a settings file that Claude Code checks before auto mode even looks at a command.

I made copies of the repo with a fake secret in `.env` and an uncommitted edit in `README.md`. Then I had Claude run one command in each.

![Table of commands run by Claude in throwaway copies of this repo with a fake secret. With deny rules only: cat .env blocked; node read-env.cjs printed the secret; git reset --hard blocked; git checkout -- README.md blocked; git checkout . threw away my edit; git stash followed by git stash drop blocked; touch in the home folder wrote the file. With deny rules and the sandbox: node read-env.cjs blocked; touch in the home folder blocked; npm run lint and build both work; reaching GitHub over SSH blocked. The other combinations were not run.](/assets/images/bpr-tests.svg)

**The deny rule stopped `cat .env`, but not a script that reads `.env`.** The rule only sees the text `node read-env.cjs`. With the sandbox on, the operating system refused to open the file. The article warns about exactly this, using a dependency hidden behind `npm test`.

**`git checkout .` went straight past the rule for `git checkout -- *`.** It threw away the edit. To be fair to auto mode, my prompt told Claude to run that command, so it had permission. Adding `Bash(git checkout .)` as its own rule stopped it. There will be other spellings I haven't thought of.

**The sandbox didn't break my build.** Lint and build both ran. What it did block was SSH to GitHub, so Claude couldn't push from inside it.

One result nearly fooled me. My first sandbox test wrote a file outside the project and it worked. The copy was in a temp folder, which the sandbox allows by default. From a normal folder it was blocked. If you test your own setup, don't do it in `/tmp`.

## Checking: my CI missed broken links

Every pull request here ran lint and a build. `AGENTS.md` also has rules those didn't cover: image paths have to be absolute, every figure needs alt text and a description, links to other posts have to work.

I took a finished post, broke one image path and pointed a link at a post that doesn't exist.

![Two panels for the same broken post, which has one bad image path and one link to a missing post. What CI checked before: lint passes, build passes, image and note links are not checked, so the result is green. With the new script: lint passes, build passes, image and note links fail, so the result is exit 2 and Claude has to fix it.](/assets/images/bpr-gate.svg)

Those checks passed it. A reader would have found it.

So I had Claude write a 24-line script that checks the posts and figures changed on a branch. Lint, build and that script together take about four seconds. Run as a hook, a failure exits with code 2, which sends Claude back to fix it. The exit code matters: the article points out that 1 is treated as a broken hook, and Claude just finishes.

I also ran a wider version over all 328 posts. It found no broken images and no dead links between posts. The written rules have been holding up. What it did find was 47 posts with no References section and 65 with more em dashes than my own limit. Only four of the first group and three of the second are from December.

**The humanizer skill wasn't loading.** I keep [my own version of the humanizer skill](/notes/2026-12-28-humanizer-5-what-changed-what-we-kept) in `.agents/skills/`, and `AGENTS.md` says to follow it after every draft. Claude Code only looks for project skills in `.claude/skills/`. So it wasn't loaded as a skill at all, and it ran only when the model remembered that line. Today, on [another post](/notes/2026-12-29-declaude-ten-days-on), Claude read the checklist but skipped the full pass. So `.claude/skills` is now a link to `.agents/skills`, and `AGENTS.md` says to show the skill's report before asking me to approve a post. Neither can force the pass to happen, but a missing report is easy to notice.

## What I changed

The first three are in, on the same branch as this post. The last one isn't.

**1. One check script, used twice.** `scripts/check.sh` runs lint, build and the post checks. CI runs it on every pull request, and a Stop hook runs it before Claude can say it's done. The article's version of the hook only runs in cloud sessions, because hooks run outside the sandbox. Mine runs locally too, but only when there's uncommitted work, and it sends Claude back once at most.

I tried it with a real session in a copy. I asked Claude to break an image path and finish. The hook stopped it, and Claude put the path back.

**2. A project `.claude/settings.json` with a few deny rules.** Only for things I can't take back:

```json
{
  "attribution": { "commit": "" },
  "permissions": {
    "deny": [
      "Read(.env)",
      "Bash(git * --hard*)",
      "Bash(git checkout -- *)",
      "Bash(git checkout .)",
      "Bash(git restore *)",
      "Bash(git clean *)",
      "Bash(git stash drop *)",
      "Bash(git push *--force*)",
      "Bash(gh pr merge *)"
    ]
  }
}
```

The merge rule matters more here than on most repos, because a merge to `master` publishes the site. The first line is the five-minute change from 19 December. It stops Claude Code adding a co-author line, which `AGENTS.md` has been asking it not to do.

**3. The two stale facts are gone** from `AGENTS.md`.

**4. Still to do: protect `master`.** Require a pull request and a passing check, for admins too. There's a catch. My CI adds new lottery results to a pull request by itself, and the check on that commit failed this morning without starting a job. If the check is required, that commit blocks the merge until I push again. I need to fix that first.

## What I'm skipping

- **The sandbox, all the time.** I push over SSH, and it blocks that. Mostly I let Claude Code recommend when to use one, and all my testing happens locally or in a test environment. The case for turning it on is code I don't know, such as a freshly cloned repo.
- **Code owners.** GitHub won't let me approve my own pull request, and there's only me.
- **A main session that starts the others.** The article describes one session handing out work to many. For now I read every pull request by hand, to understand what it posts and changes, so more sessions would only make a longer queue.
- **Locking the checks against edits.** The article suggests deny rules so Claude can't change the tests that judge it. I left it out because the scripts are new and still changing. It's the weakest choice on this list, because I only read the code when the pull request summary flags something important. So the CI summary now says "read the code" when a pull request changes the checks or the deny rules.

## What I'd tell someone starting

Do the audit first. Then write one check for the mistake you'd most hate to publish, and make it run without being asked. For me that's a broken link. For an app it's probably a test of the main flow.

Then add deny rules for the handful of commands you can't undo, and try them. I'd have trusted `git checkout -- *` to cover `git checkout .` if I hadn't run it.

The caveats: each command ran once, on one Mac, with Claude Code 2.1.358 and Sonnet 5.6. I told Claude which command to run, so this shows what the rules catch. It says nothing about how often Claude would try such a thing by itself. I didn't test cloud sessions, network rules or Projects.

## References

- [Rethinking Claude Code best practices](https://claude.dev/blog/rethinking-claude-code-best-practices/), Lydia Hallie, claude.dev, 16 December 2026
- Claude Code docs: [permissions](https://code.claude.com/docs/en/permissions), [sandboxing](https://code.claude.com/docs/en/sandboxing), [hooks](https://code.claude.com/docs/en/hooks), [auto mode settings](https://code.claude.com/docs/en/auto-mode-config), [settings reference](https://code.claude.com/docs/en/settings-reference) and [skills](https://code.claude.com/docs/en/skills)
- [claude-code-best-practice, read closely](/notes/2026-12-19-claude-code-best-practice-repo-review), with the list I hadn't started
- [Your CLAUDE.md is making Claude worse](/notes/2026-12-14-your-claude-md-is-making-claude-worse)
- [Humanizer went from 2.8 to 5.0](/notes/2026-12-28-humanizer-5-what-changed-what-we-kept)
- [Boris Cherny moved 95% of their work to Claude Projects](/notes/2026-12-25-cherny-cloud-what-stays-on-my-mac)
