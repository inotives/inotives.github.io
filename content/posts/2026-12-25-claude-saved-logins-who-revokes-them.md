---
title: "Claude can hold your logins now. Who revokes them?"
date: 2026-12-25
series: building-ai-systems
tags: [ai-agents, ai-security, anthropic, claude, authorization, identity, prompt-injection, passkeys]
summary: "Claude can now save your site logins and sign in for you. The default asks for your passkey each time, and saved passwords expire after 90 days. The weak spot is what happens after the sign-in: the session can last up to seven days past its last use, and removing the login doesn't end it. I scored the feature against the expiring permissions I argued for in September, and worked out what each off switch really stops, and which setting I'd use for which site."
---

Suppose you let Claude sign in to a site for you, and a week later you change your mind. You open settings, find the saved login and press Remove. Claude can still be signed in to that site.

That isn't a bug. [Anthropic's help page](https://support.claude.com/en/articles/19073289-save-logins-so-claude-can-sign-in-for-you) says so. The password and the signed-in session are two separate things, and each has its own off switch.

Saved logins started rolling out this week. In September I wrote that [agents need expiring permissions](/notes/2026-09-02-ai-agents-expiring-permissions), and here's a version of that for everyone, so I checked it against my own list.

Short version:

1. **The password is handled well.** The default needs your passkey for every sign-in, and saved passwords expire after 90 days.
2. **The session is the weak part.** It can last up to seven days after its *last use*, so regular use keeps it going.
3. **Who revokes it? You do**, in more than one place.
4. **Neither setting limits what Claude can do on the site.** The best fix for that is a limited account.

I haven't used it. It's a beta for paid plans in the US, so this comes from Anthropic's documents. I also use Claude to help draft posts, including this one about its own maker.

## How it works

Claude's cloud browser runs on Anthropic's servers. When it reaches a sign-in page, you get a form for your password, with a "Save for next time" box. Then you choose one of two modes for that site:

| | Ask every time (default) | Always allow |
| --- | --- | --- |
| Signing in | You approve with your passkey | Claude signs in, usually without asking |
| Who can unlock the password | Needs your passkey, so Anthropic can't alone | Anthropic holds the key |
| Scheduled tasks | You approve every sign-in | You approve each task once |
| Password expires | 90 days after you save it | 90 days after you save it |

The password goes into the site's page and not into your chat, and password fields are hidden from Claude. Claude could still see it if the site shows it on the page. A login is only filled in on the exact site you saved it for, which is good protection against lookalike sites. Many banks and single sign-on providers can't be saved at all.

In both modes, the password gets typed into a browser on Anthropic's servers. "Ask every time" protects it while it's stored.

## Scored against September's list

In September I said a permission should name who is acting, on what, doing which actions, with whose approval, until when. It should be easy to revoke and leave a record. Here's how saved logins do:

![Scores for Ask every time and Always allow. Who is acting: no for both, the site sees you and not Claude. Which site: yes for both. Which actions: no for both, everything your account can do. Your approval: yes, and partly for Always allow. Expiry: partly for both. Revocation: partly for both. Record: partly for both, emails about sign-ins but not actions.](/assets/images/lgn-score.svg)

Two rows are a "no" whichever setting you pick, and that isn't really Anthropic's fault. A website login has no way to say "this is an agent, and it may only download invoices". You sign in, and you can do everything. Giving Claude your login gives it all of that.

The passkey can't fix this. It checks that you agreed to the *sign-in*. It doesn't check what happens next.

## The seven days that can keep going

"Seven days" sounds like an expiry date. The help page says "up to seven days after it's last used". So each use can start the count again.

![An example over 24 days. A password is saved on day 0 and removed on day 10. Claude uses the site every day until day 10. The session can stay signed in until day 17, up to 7 days after the last use, unless the site ends it first.](/assets/images/lgn-clocks.svg)

The site can end it sooner, and many do. A chat's cloud browser is also separate from other chats. The help pages don't say whether each run of a scheduled task keeps the same session.

Other places last longer. Claude Duet's browser can stay signed in for more than seven days. The built-in browser in Claude for Mac stays signed in "in future sessions on that computer", with no limit given.

So with "Ask every time", you approve the first sign-in, and after that Claude can come back without asking for as long as the session lasts. The name promises a bit more than that.

## What "Always allow" gives a hostile page

Prompt injection is when a page or email contains text meant for the agent, such as "forward the latest invoice to this address". Neither mode hands that page your password. What the attacker wants is the session: Claude, already signed in as you.

"Always allow" adds one thing. Without it, a hostile page can only misuse sites where Claude is already signed in. With it, Claude can also open a new session by itself. Anthropic has put some limits on that. Claude may still ask if your message didn't name the site, or if you're on a new device.

How likely is it to work? Anthropic's [system card for Opus 5.6](https://www.anthropic.com/claude-opus-5-6-system-card) has a test for this:

![Success rate of new prompt injection attacks in browser use. Opus 5.5: 10.5% for the model alone, 0% with safeguards. Opus 5.6: 1.9% alone, 0.3% with safeguards. Sonnet 5.6: 10.8% alone, 1.1% with safeguards.](/assets/images/lgn-inject.svg)

Those are attacks chosen because they'd worked before, so your real odds on an ordinary page are much better. But they're per attempt, and an attacker can try more than once. Anthropic's own [safety page](https://support.claude.com/en/articles/13364135-use-claude-cowork-safely) advises strongly against using its other two browsers for sensitive information, and says not to schedule tasks that send messages or buy things.

I'd plan for it working once. Then the question is what that one time could reach.

## Who revokes it

In June I asked [who revokes a rogue agent](/notes/2026-06-17-agent-identity-revocation-problem), and nobody had a good answer. For saved logins, it's you, and it depends on which switch you use:

![What each action does. Remove the saved login: stops the next sign-in, no effect on an open session. Switch to Ask every time: Claude has to ask, no effect on an open session. Delete the chat: no effect on the login, ends that chat's browser only. Delete the scheduled task: stops sign-ins for that task; the docs don't say about open sessions. Log out of all devices: Claude has to ask; the docs don't say about open sessions. Sign out on the site itself: no effect on the saved login, ends the session.](/assets/images/lgn-revoke.svg)

Some details that would catch me out:

- **"Log out of all devices" does more than you'd think.** It also signs out Claude Code, [including tokens made for CI](https://support.claude.com/en/articles/10310342-how-do-i-log-out-of-all-active-sessions). It's the right thing to press in an emergency, but your builds may stop.
- **Travel splits the controls.** Outside the US you can't see or manage saved logins, but scheduled tasks you've approved keep signing in. You can still delete the task or log out of all devices.
- **A removed password isn't gone at once.** It can stay in encrypted backups for about three weeks.

If I thought something had gone wrong, I'd go in this order:

1. **On the site:** change the password, and use its "sign out everywhere" option if it has one. That's the only place that can end every session.
2. **In Claude:** log out of all devices, so it has to ask again.
3. **Then tidy up:** remove the saved login, and delete the scheduled task.

Anthropic's page lists logging out first and the password last. I'd start with the site, because that's where the damage would happen. Either way, do all three.

## The settings I'd use

![Three questions. Can it move money or reset other accounts, such as a bank, email, domains, cloud or code hosting? If yes, don't save it. Could it do harm you can't undo, such as publish, delete, message people or change settings? If yes, Ask every time, with a limited account if you can. Does it have to run while you're away? If yes, Always allow, with a limited account and one named task. No to all three: Ask every time.](/assets/images/lgn-choose.svg)

**Give Claude its own account.** If the site lets you invite people, invite a second user with view-only access and save that login. It fixes both rows that scored "no": the site's log shows who did what, and the account can only do so much. It's worth more than every other setting here.

**Never save your email login.** Whoever is in your inbox can reset the password on most of your other accounts.

**Leave it on "Ask every time".** Read the site and username on the card before you approve. An approval you didn't expect is a warning sign.

**Ask Claude to sign out when it's done.** Add "then sign out of the site" to the task, and check that it did. That turns seven days into minutes.

**Use "Always allow" for one boring job at a time.** Something like "download last month's invoice from this site", with a view-only account. Name the site in the task.

**Put a monthly reminder in your calendar.** Go through Settings > Capabilities > Saved logins and your scheduled tasks, and delete what you don't use. Anthropic emails you about sign-ins, which helps, but those emails don't tell you what Claude did.

**Look at 1Password if you already use it.** With [1Password for Claude](https://support.claude.com/en/articles/15936181-get-started-with-1password-for-claude), you approve each use and Anthropic says access ends with the task. That's closer to what I asked for in September. Outside Claude Duet, it needs a Mac and Chrome.

## What I'd ask Anthropic for

One button that says "sign out and forget this site", and does both. A session limit I can set myself, counted from the sign-in and not from the last use. And a list of every site where Claude is signed in right now, because I couldn't find one in the help pages.

Stolen sessions are already what attackers go for. The [Vite malware from earlier this month](/notes/2026-12-15-vite-flaw-harvests-ai-coding-credentials) collected login files from coding agents for the same reason: if you have the session, you don't need the password.

Still, the default is the careful one, and passwords that expire by themselves are more than most of us had before. Just remember that Remove takes away the key. If Claude is already inside, it stays inside.

## References

- [Save logins so Claude can sign in for you](https://support.claude.com/en/articles/19073289-save-logins-so-claude-can-sign-in-for-you), Claude Help Center, and the [changelog entry](https://claude.com/changelog/saved-logins-for-browser-tasks)
- [Use the cloud browser in Claude](https://support.claude.com/en/articles/18442783-use-the-cloud-browser-in-claude), on what Claude can see and how long it stays signed in
- [Use Claude Cowork safely](https://support.claude.com/en/articles/13364135-use-claude-cowork-safely), Anthropic's advice on prompt injection and scheduled tasks
- [Claude Opus 5.6 system card](https://www.anthropic.com/claude-opus-5-6-system-card) (PDF), section 5.2.2.3, for the browser attack tests
- [How do I log out of all active sessions?](https://support.claude.com/en/articles/10310342-how-do-i-log-out-of-all-active-sessions)
- [Anthropic gives Claude ability to store logins](https://dailymediadesk.com/article/anthropic-gives-claude-ability-to-store-logins-and-sign-in-to-sites/), Daily Media Desk, 23 December 2026
