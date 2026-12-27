---
title: "Claude Artifacts can see and hear you now. Where does the video go?"
date: 2026-12-27
tags: [claude, artifacts, generative-ui, privacy, permissions, ai-security, browser-security]
series: building-ai-systems
summary: "Since 22 December a Claude artifact can ask for your camera and microphone. Anthropic's help pages don't say where the video goes or how long it's kept, so I built a small motion meter and tried every way out with a test image. The camera feed stays in your browser until the page's code moves it. Sending it to another site was blocked. Saving it to the artifact's own storage worked with no prompt, and the camera prompt reads the same whether a page can do that or not."
---

On 22 December Anthropic's developer account announced that Claude artifacts can use your camera and microphone. A generated page can now follow your movement, respond to your voice or react to music. It's [reported](https://www.midnightai.dev/2026/12/claude-artifacts-camera-microphone-launc.html) to work on web and desktop, on every plan including Free, with Enterprise off until an admin opts in.

The same report points out what the announcement left out: where the audio and video go, and how long they're kept. I looked through Anthropic's help pages and found nothing there either. So I built a small camera artifact and tried to get a picture out of it.

Short version:

1. **The feed stays in your browser until the page's code moves it.** Asking for the camera doesn't upload anything by itself.
2. **Another website isn't one of the exits.** Every direct attempt to send my test image to an outside site was blocked.
3. **The artifact's own storage is an exit.** My image was saved to the server with no prompt.
4. **The camera prompt doesn't tell you which kind of page you have.** I got the same words from a page that could store images and one that couldn't.
5. **Retention is still undocumented** for anything a page captures.

## What shipped

I couldn't open the [original post on X](https://x.com/ClaudeDevs/status/2135482569533657371), so the plan and Enterprise details above are second-hand. The rest of this post comes from two things I could check: my own test pages, and the runtime contract, which is the technical description Claude reads before it writes an artifact. I read version 0.2.113 through the artifacts tools in Claude Code.

This is a real change. In August, [Pluto Security](https://pluto.security/blog/inside-claude-artifacts-how-your-agent-publishes-to-the-web/) took the artifact sandbox apart and found that "Camera, microphone and geolocation are denied outright." Now a page can declare `camera` or `microphone` and then call `getUserMedia`, the standard browser function.

When I [rebuilt a trading desk in OpenUI](/notes/2026-12-06-openui-generative-ui-standard-trading-desk), generated UI was something that showed answers and took clicks. This kind takes in the room behind you as well.

## The prompt is most of the protection

Here is what I saw when my page first asked:

![Screenshot of Claude's dialog. Title: Let this artifact use your camera? Text: This artifact can save what it captures, or send it to Claude or others. Allowing will reload this artifact. Buttons: Decline and Allow.](/assets/images/acm-prompt.png)

That second sentence is the clearest answer I found anywhere to the question in the title. It says what a page *can* do with the video. It doesn't say what this page does.

There are more checks around it, but they cover wider things.

![Four steps in order. 1: the page declares the camera; the author writes this and you don't see it. 2: Claude asks "Let this artifact use your camera?", once per artifact, and a no is remembered. 3: the browser asks on behalf of claude.ai, not the artifact, and is skipped if you allowed claude.ai before. 4: the operating system privacy setting covers the whole browser. Only step 2 is about this particular artifact.](/assets/images/acm-gates.svg)

If you've ever allowed the camera for claude.ai, the browser has nothing left to ask, and Claude's dialog is the only one between a new artifact and your camera.

Saying no does stick. I declined, pressed the button again and got an error with no second prompt. Then I updated the artifact to a new version that could also store files, and the refusal still held. You can change your mind under **⋯ > More > Permissions**. If someone opens a public link, the contract says they're asked on every visit.

I don't know whether a *yes* also carries over to later versions. If it does, you could approve a harmless page and be using a different one next week. I'd want that documented.

## Two pages, one prompt

My test page is a motion meter. It shrinks each camera frame to 64 × 48 pixels, compares it with the previous one and shows how much changed. Everything happens in the page.

The Mac mini I work on has no camera, so I tested the meter in a local copy with Chromium's fake camera. The reading moved between 0% and 14%, and the page made no network requests in 10 seconds with the camera on.

Then I put it on claude.ai as two private artifacts with identical code. One declared only the camera. The other also declared file storage, a database and image access to Claude. A button on each tried to get a drawn test image out by every route I could think of.

![Table of exits for two artifacts. Sending to another site by fetch, beacon or WebSocket: blocked on both. Loading an image from another site: blocked on both. WebRTC video call connection: not available on either. Text in the address of an allowed script CDN: gets out to the CDN on both. Keeping it in this browser with localStorage: works on both. Saving to the artifact's storage: no on the camera-only page; yes, with no prompt, on the other. Sending to Claude: no on the camera-only page; available but not called on the other.](/assets/images/acm-exits.svg)

The outside world is mostly shut. The browser refused `fetch`, `sendBeacon`, WebSocket and remote images under the page's security policy, and WebRTC wasn't there at all. In my [note on agent attacks](/notes/2026-12-23-how-ai-agents-get-attacked), an image loaded from someone else's server was a favourite way to leak data. That route is closed here.

One small gap: pages may load scripts from a few public CDNs, and text I added to a script's address went out with the request. It reaches the CDN, not the page's author, so it's a poor way to steal video. It does mean "nothing can leave" would be too strong.

Storage is the exit that matters. On the second page the 265-byte test image was saved and read back from the server, seconds after I had *declined* the camera. That's by design, since storage is a separate capability and I own the page. But no dialog mentioned it, and the camera prompt had been word for word the same as on the page with no storage.

The Permissions panel doesn't mention it either:

![Screenshot of the Permissions panel, titled This artifact uses connectors. Use Claude: this artifact can send images to Claude, counts toward your usage limits, switched on. Camera: switched off. Microphone: this artifact can turn what you say into text through your browser's speech service, switched off. File storage and the database are not listed.](/assets/images/acm-permissions.png)

This page declares five capabilities and the panel lists three. "Use Claude", which includes sending it images, was already on, and I had never been asked. I was looking as the owner, so a visitor may see something different. The contract says the first call to Claude asks for consent. I didn't make that call.

## Sound has three routes

A page that listens can be built in three ways, and the sound goes somewhere different in each.

![Table. microphone: the page gets raw sound, handled in your browser by the page, and it stays there unless the page moves it. speech: the page gets text, and the sound goes to your browser's speech service, which can be remote. dictation: the page gets text; the contract doesn't state who processes the sound or how long it is kept.](/assets/images/acm-sound.svg)

`speech` uses the browser's own recogniser, and [MDN notes](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition) that some browsers send the audio to a server for that. `dictation` is Claude's version. Dictation in Claude Code [streams audio to Anthropic's servers](https://code.claude.com/docs/en/voice-dictation), and I'd guess this one does too, but the contract doesn't say.

The panel blurs these. My page declared only `microphone`, the raw kind, and the panel described it as speech to text.

## So where does the video go?

It depends on what the page declares and what its code does:

- **Camera only:** it's processed in your browser and gone when the page closes, unless the code keeps it in browser storage.
- **With file storage:** it can be saved to Anthropic's servers. Anyone who can edit the artifact can open any stored file, according to the contract. By default only editors can upload, but the author can open that up to other people.
- **With Claude:** single frames can be sent to a model as images.
- **With connectors:** the page can call the viewer's connected services. I didn't test this one.

How long is it kept? The [artifacts docs](https://code.claude.com/docs/en/artifacts) say content is stored on "Anthropic-operated infrastructure", and that organisation owners can set how long artifacts live before they're deleted. I found no default period, and nothing about captured audio or video. The [admin guide](https://support.claude.com/en/articles/16994751-artifacts-admin-guide-for-team-and-enterprise-plans) has a switch for recording in Claude Motion, but I couldn't find one named for artifact cameras.

## Rules for generated pages with a camera

If you're **opening** one:

1. **Ask what it can do before you click Allow.** If it's your page, ask Claude which capabilities it declares. If it's somebody else's, ask them, and assume it can save.
2. **Decline first if you're unsure.** A decent page still works, and you can switch the camera on later.
3. **Turn the camera off under Permissions** when you've finished with it.

If you're **making** one, tell Claude up front. This is what I'd paste in:

```markdown
This page uses the camera. Follow these rules:
- Declare only the capabilities it needs. Leave out storage, database
  and Claude access unless I ask for them.
- Process frames in the page. Keep numbers, not pictures.
- Start the camera only from a button, and show clearly when it's on.
- Stop every track on Stop and when the tab is hidden.
- If access is refused, say so and offer a way to use the page without it.
- If anything is saved or sent, say what, where and who can open it,
  next to the button that starts the camera.
- For voice, tell me which you used: microphone, speech or dictation.
```

The first rule does the most. A page without storage or Claude access can't use those exits, whatever its code tries. The others rely on the code being written well, so read it or have it reviewed. Stopping the camera takes two lines:

```js
stream.getTracks().forEach(track => track.stop());
video.srcObject = null;
```

I [prefer artifacts to documents](/notes/2026-12-16-claude-docs-vs-artifacts-for-design-docs) because a page can do things, and I'd happily use the motion meter for a game. The sandbox did better than I expected. What I'd change is one sentence in the prompt: "This artifact can save what it captures" should appear only on pages that can.

## What I didn't test

I never clicked Allow, so I haven't seen a live feed inside claude.ai, the browser's own prompt or what happens to a yes after an update. I used one account, as the owner, in Chrome on a Mac. The contract says the camera isn't available in Claude's mobile apps. This is five days old and the contract is versioned, so expect details to move.

## References

- [Claude Artifacts camera and microphone launch](https://www.midnightai.dev/2026/12/claude-artifacts-camera-microphone-launc.html), Midnight AI, 23 December 2026: the report I started from
- [ClaudeDevs announcement on X](https://x.com/ClaudeDevs/status/2135482569533657371), 22 December 2026. I couldn't open it
- [Share session output as artifacts](https://code.claude.com/docs/en/artifacts), Claude Code docs: storage, retention settings and security policy
- [Artifacts admin guide for Team and Enterprise plans](https://support.claude.com/en/articles/16994751-artifacts-admin-guide-for-team-and-enterprise-plans), Claude Help Center
- [Voice dictation](https://code.claude.com/docs/en/voice-dictation), Claude Code docs
- [Inside Claude Artifacts](https://pluto.security/blog/inside-claude-artifacts-how-your-agent-publishes-to-the-web/), Pluto Security, 6 August 2026
- [SpeechRecognition](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition), MDN
- Artifact runtime contract 0.2.113, read through the Claude artifacts tools on 27 December 2026. I have no public link for it
- [Generative UI just got a standard, and the shadcn post was the warm-up](/notes/2026-12-06-openui-generative-ui-standard-trading-desk)
- [I tried Claude Docs for my technical design doc, and I'm staying with the artifact](/notes/2026-12-16-claude-docs-vs-artifacts-for-design-docs)
- [Scams written for machines: how AI agents get attacked, and what stops it](/notes/2026-12-23-how-ai-agents-get-attacked)
