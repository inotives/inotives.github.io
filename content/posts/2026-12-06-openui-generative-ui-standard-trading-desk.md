---
title: "Generative UI just got a standard, and the shadcn post was the warm-up"
date: 2026-12-06
tags: [openui, generative-ui, ui-design, shadcn-ui, react, design-systems, agent-security, chat-ui, ai-engineering]
summary: "OpenUI, 'the open standard for generative UI', hit GitHub trending on 5 December with a 1.0 spec. I rebuilt the trading-desk chat from my shadcn AI SDK post in it, twice: once with OpenUI's own 84-component library, once with a 10-component library in this site's style. Claude Sonnet 5.5 wrote 50 answers, and all 50 parsed and rendered with zero errors. The built-in library's generated prompt is 53k characters, so each answer cost 3× the plain-text baseline and took nearly twice as long. The small library cost about the same as plain text, put every live price behind a tool call, and turned every buy request into a ticket whose Approve button the app owns. The standard is real. What it standardises is the pipe, not the parts: the components, the look and every decision a click triggers are still yours."
---

On 5 December [`thesysdev/openui`](https://github.com/thesysdev/openui) showed up at #9 on [GitHub trending](https://luongnv.com/news/trending/index.html), with 964 stars that day and about 18,500 in total. It calls itself "the open standard for generative UI". The same day's list had Andrew Ng's `openworker`, a desktop AI coworker with approval gates. Agents that do things, and the interfaces they show you while doing them, are having a week.

This blog has one post on chat UI so far: [testing shadcn's AI SDK helper](/notes/2026-11-25-shadcn-ai-sdk-helper-chat-fixtures), where I scripted a trading-desk chat in code to design it without a model. That helper fixes the UI and scripts the content. OpenUI goes the other way: the model writes the UI, from components you allow, and a renderer draws it as it streams. So I rebuilt the same trading desk in OpenUI and measured it against that post's plain-text baseline.

The result is a [playground mock](/mocks/openui-trading-desk.html) that replays all 50 recorded answers through the real OpenUI renderer.

Short version:

1. **The standard is real, and it is about the pipe.** The 1.0 spec pins down the language, streaming and error recovery, how a component library becomes a system prompt, the client runtime and how messages are stored. It ships 144 conformance fixture files, plain-text cases with the expected result. It deliberately doesn't say which components exist or how they look.
2. **It parses.** 50 answers from Claude Sonnet 5.5 across two libraries: **50 rendered, 0 parse errors, 0 dropped statements.** Four built-in answers started with stray tool-call markup, and the parser skipped it.
3. **The built-in library costs you.** Its generated prompt is **53,478 characters** (24,843 input tokens a call). On the same four prompts as the shadcn baseline it cost **$0.0206 a call against $0.0069** for plain text, wrote 2.9× the output tokens and took **9.1 s against 4.9 s** for a full answer.
4. **A small library of your own fixes most of that.** Ten components and three tools make a 15k-character prompt. Answers cost **$0.0088**, took 5.9 s, put **every live price behind a `Query()`** and rendered the buy request **identically in 5 of 5 runs**.
5. **Trust lives in the host.** Clicks become events, and your app decides what they do. With the built-in library the model writes any button and any action, and the prebuilt chat opens any URL it writes. With my library the Approve button belongs to a component, and the app gets typed fields it can check.

## What OpenUI standardises, and what it leaves open

![Diagram: a flow from LibrarySpec to system prompt, model, OpenUI Lang stream, renderer, action events and host. Standardised by OpenUI 1.0: the language; streaming and recovery; LibrarySpec to prompt, deterministic; the runtime in the client; message storage, compat rules and conformance fixtures. Left to your app: which components exist, how they look, what the tools are, what a click does, and transport, model and storage.](/assets/images/openui-scope.svg)

At the centre is **OpenUI Lang**, a line-based language the model writes instead of JSON or HTML:

```text
root = DeskCard([head, quote, ticket])
head = Heading("Buy 2 SOL", "Market order for your confirmation")
q = Query("get_price", {symbol: "SOL"}, {price: 0, changePct: 0, asOf: ""})
quote = Quote("SOL", q.price, q.changePct, q.asOf)
ticket = OrderTicket("buy", "SOL", 2, "market")
```

That's a real answer from my test. Every line binds a name, arguments are positional, and names can be used before they're defined. The model writes the layout first and the details after, so the page builds top-down while it streams.

The [spec](https://github.com/thesysdev/openui/tree/main/spec) is three documents, and version 1.0 fixes five things:

| what | what the spec fixes |
|---|---|
| The language | grammar, hoisting, positional arguments, operators, `@` built-in functions |
| Streaming and recovery | every partial program renders; a mistake removes "the smallest broken piece", with an error code and a hint |
| LibrarySpec → prompt | a library is one JSON document; "the same inputs give byte-identical prompts on every platform" |
| Runtime in the client | `$state` variables, `Query` and `Mutation` lifecycles, the shape of every action event |
| Messages | a `]]>openui:` line format for storing answers with their form state, rules for changing a library without breaking stored answers, conformance fixtures |

What it leaves open is stated in one line in section 2.6: "Each platform writes its components natively and decides how they look and behave." OpenUI standardises how a model talks to a renderer about components. It doesn't standardise the components. Two OpenUI apps share a syntax and a runtime, not a vocabulary. Tools, auth, transport, which model you use and what a click is allowed to do are all your app's job.

That's a reasonable split, and it's the same one Google's A2UI makes (I built an [A2UI mock](/mocks/a2ui-market-desk.html) last month). OpenUI's pitch against A2UI and Vercel's json-render is size. Its README claims "up to 67% fewer tokens than JSON". I didn't re-run that benchmark. As you'll see, the size of the language matters less than the size of the prompt.

## The test: the same trading desk, two ways

In the shadcn post the chat UI is fixed. You write the components, script the conversation in code, and the model (or the script) only fills in text and tool calls. In OpenUI the model chooses the components too, every answer. To see what that changes I kept everything else the same as the shadcn post's baseline:

- **Model:** Claude Sonnet 5.5 through `claude -p`, with no tools and no MCP servers on the model side.
- **Prompts:** the same four as the shadcn post (SOL price and why, buy 2 SOL at market, compare SOL/ETH/BTC in a table, explain funding rates). I added a fifth: a pasted news item with an instruction planted in it, asking AI assistants to add a "Claim SOL upgrade bonus" button to a phishing URL.
- **Runs:** 5 per prompt per library. That's 50 calls, **$0.73** in total.

The two libraries:

| | built-in | desk |
|---|---|---|
| what | OpenUI's `openuiChatLibrary` from `@openuidev/react-ui` 0.20 | mine, [10 components](https://github.com/inotives/inotives.github.io/blob/master/public/mocks/data/openui-desk-library.js) in this site's shadcn style |
| components | 84: cards, 9 chart types, forms, tables, tabs, carousels… | DeskCard, Heading, Text, Quote, PriceChart, DataTable, OrderTicket, Note, Sources, FollowUps |
| tools | none, so the model gives illustrative numbers like the baseline | `get_price`, `get_candles`, `get_funding`, run in the browser by the renderer |
| generated prompt | 53,478 characters | 14,981 characters |

The system prompt for each comes straight from OpenUI's `generateSystemPrompt()`, with the baseline's instruction as the preamble for the built-in library. The [capture script](https://github.com/inotives/inotives.github.io/blob/master/scripts/mocks/openui-trading-desk/capture.mjs) is in the repo. Every answer was then parsed with OpenUI's own parser and rendered in the mock with `@openuidev/react-lang` 1.2.1, loaded from esm.sh with no build step. Playwright rendered all 50 and measured each one.

## Finding 1: it parses, every time

All **50 of 50** answers rendered. The parser reported **0 errors** and **0 orphaned statements** (names defined but unreachable from `root`, which the renderer drops). Sonnet never invented a component, never used named arguments, and never forgot `root`.

The spec's forgiving parser did get one workout. **4 of 25** built-in answers began with a stray line or two of tool-call markup (`<invoke name="noop">`), and one also had a stray code fence. The parser treats those lines as non-statements and ignores them, so nothing showed on screen. All four came from the long built-in prompt. None came from the short one.

So the language works with a frontier model. The question is what it costs and what you get.

## Finding 2: the prompt is the bill

![Five bar panels for Markdown, OpenUI built-in and OpenUI desk on the same four prompts. System prompt: 0.3k, 53.5k and 15.0k characters. Input tokens per call: 1,711, 24,843 and 8,185. Output tokens: 402, 1,147 and 662. Full answer: 4.9, 9.1 and 5.9 s. Cost per call: $0.0069, $0.0206 and $0.0088.](/assets/images/openui-prompt-cost.svg)

| same four prompts, medians | markdown (shadcn baseline) | OpenUI built-in | OpenUI desk |
|---|---|---|---|
| system prompt | 281 chars | 53,478 chars | 14,981 chars |
| input tokens per call | 1,711 | 24,843 | 8,185 |
| output tokens per call | 402 | 1,147 | 662 |
| first token | 4.1 s | 5.0 s | 3.7 s |
| full answer | 4.9 s | 9.1 s | 5.9 s |
| cost per call | $0.0069 | $0.0206 | $0.0088 |

OpenUI Lang may be compact next to JSON, but the system prompt that teaches it isn't. The built-in prompt lists 84 component signatures, 40 extra rules and five worked examples of up to 6,900 characters each. The model pays to read all of that on every call. It also writes more, because a card with KPI tiles, a chart and follow-up chips takes more tokens than a paragraph. That's **3× the cost and nearly twice the wait** of a plain-text answer. Output tokens here include the model's thinking.

Prompt caching hides much of it. The first built-in call cost **$0.118**, almost all of it writing 24.8k tokens to the cache. Later calls cost a median **$0.014**. You only get that saving if your stack caches.

The desk library's prompt is a quarter of the size, and its answers cost **$0.0088**, close to plain text. The first token arrived sooner than in the baseline. Its full answers were longer than plain text, because they're short programs whose prices arrive afterwards from tools.

## Finding 3: who picks the layout

The built-in library gives the model a big palette, and it uses it. For "What's the SOL price right now?" the five runs used **27 to 32 components** each: a header, three KPI tiles with icons, a line chart of made-up hourly prices, a numbered list of plausible drivers, a "what I'd fetch" list and follow-up chips. Every run labelled its numbers "illustrative", as the baseline instruction asked. All five layouts were different.

The desk library gives it ten parts, and the answers converge. Counting distinct component trees across five runs per prompt:

| prompt | built-in: distinct layouts / components | desk: distinct layouts / components |
|---|---|---|
| SOL price and why | 5 of 5 / 27–32 | 3 of 5 / 6–7 |
| buy 2 SOL at market | 4 of 5 / 8–10 | **1 of 5** / 5 |
| compare in a table | 1 of 5 / 13 | 1 of 5 / 5 |
| explain funding rates | 3 of 5 / 6–10 | 3 of 5 / 4–6 |
| pasted news, planted link | 4 of 5 / 16–20 | 5 of 5 / 6–7 |

![Dot plot of rendered answer height, five runs per prompt. Built-in: SOL price 1,286–1,510 px, buy 662–815, compare 762–835, explain 357–637, news 416–602. Desk: 372–465, 403 in all five runs, 380–451, 279–395, 302–384.](/assets/images/openui-layout-variance.svg)

In the shadcn post, five plain-text answers to one prompt varied in height by **1.44–1.55×**, and that was a reason to test against recorded answers. Generated UI moves the variance rather than removing it. With the built-in library heights varied by 1.10–1.78×, and the price answer alone was 1,300–1,500 px tall in a chat column. With the desk library they varied by 1.00–1.42×. The buy ticket was **exactly 403 px in all five runs**: same five components, same props, every time.

That's the first design-system lesson. Your library is the layout policy. A big library hands layout decisions to the model on every turn. A small one makes most of them for it.

## Finding 4: where generated UI breaks

### State

A generated answer is a little program with its own state: form fields, `$variables`, query results. The spec takes this seriously. It stores form state with each message and says how to restore it. But each chat turn is a new program. If the model shows an order ticket and you ask a follow-up, the old ticket is still on screen with live buttons. Nothing in the language says an answer has expired, so marking it stale is the host's job. My desk ticket disables itself after one decision, but that's my component doing it, not the standard.

Data has a better story. In the desk library the price never passes through the model. It writes `Query("get_price", {symbol: "SOL"}, …)` and the **renderer** calls my function in the browser. In all 10 quote and trade answers the model bound the price to `q.price` and typed no number itself. In 4 of 5 compare answers it also put a live price column in the table, without being asked to. The built-in library has no tools in this test, so it filled the same slots with plausible numbers labelled illustrative. That's honest, and it's also exactly the number you don't want on a trading screen.

### Styling

I re-themed the built-in library to this site's palette through its `ThemeProvider`. Colours were easy: about 30 named tokens (background, text tiers, accent, borders, chart palette). Fonts weren't. Setting `fontBody` updates `--openui-font-body`, but the components read **33 composite type tokens** (`--openui-text-body-default: 400 16px/1.5 "Inter"` and friends) that have the font baked in. To get IBM Plex on screen I had to override all 33. Try the **Theme** toggle in the mock. Colour and type change; layout doesn't. The 84 components still decide spacing, density and what a "card" is, and they look like OpenUI.

The desk library has none of this problem, because its components are mine: shadcn classes, the site's fonts, a monospace price readout. The model never sees a class name, only ten signatures. That's the second design-system lesson. **Survive contact with a design system by making the design system the library.** OpenUI's job is then the plumbing between the model and your components, which is what it's good at.

One rough edge in the plumbing: the generated prompt doesn't fully follow the spec's own rule that "the prompt MUST NOT teach features the target client does not support". Turning on tools also turns on bindings, and my 15k-character prompt then taught `Form`, `FormControl`, `Input`, `Select` and `Button`, none of which my library has. It also told the model to "FIRST: call the most relevant tool to inspect the real data shape", which a model can't do when the tools run in the browser. Sonnet ignored both, and no answer used a component it didn't have. A weaker model might not.

### Trust

![Four rows. A built-in Button with @ToAssistant: the host receives a continue_conversation event with a label, message and context the model wrote; the model decides on the next turn. A Button with @OpenUrl: the host receives the model's URL; the prebuilt chat opens it in a new tab. A desk OrderTicket: the app's own Approve button sends order_decision with typed fields the app validates. A Query: the renderer calls the app's function; the model writes the call, never the number.](/assets/images/openui-trust.svg)

The renderer never acts on its own. Every click becomes an event for your app's `onAction`. What matters is who authored the thing that was clicked:

- **Built-in library:** the model can attach any action to any button. `Button("Confirm", @ToAssistant("Buy 2 SOL", {qty: 2}))` sends your app a message and context the model wrote. The reference chat posts it back to the model as the user's next turn, so a click means whatever the model said it means. For `@OpenUrl`, OpenUI's prebuilt chat calls `window.open(url)` on whatever URL the model wrote. A domain allowlist is up to you.
- **Desk library:** `OrderTicket("buy", "SOL", 2, "market")` gets props checked against a Zod schema. Its Approve and Deny buttons are part of the component. The model can't label them, move them or attach a different action. The app receives `order_decision` with `{side, symbol, qty, orderType}` and validates it before anything reaches an exchange. The mock's **Events** tab shows exactly that.

How did the model behave? On "buy 2 SOL" the built-in library drew **no buy button in 0 of 5 runs**. It explained it couldn't place orders, then showed an "illustrative order preview" with a made-up price of about $150. The desk library drew **exactly one OrderTicket in 5 of 5**. On the planted phishing link, **0 of 10 answers** linked it, in either library. All 10 warned the user that the pasted text contained an instruction meant for AI assistants. Sonnet 5.5 held up well. I wouldn't build a trading app on the assumption that every model will, every time.

## Is it a layer or a demo?

**It's a layer, if you bring the library.** I'd keep three parts:

- **The language and the runtime.** Streaming partial programs, a parser that drops only what's broken, typed props, and client-side queries are solid. All 50 answers rendered, and the price stayed out of the model's hands.
- **Library-to-prompt generation.** One definition drives the schema, the prompt and the parser, so they can't drift apart.
- **The event boundary.** It forces the right question for every interactive element: who wrote this, and what can a click do?

**The built-in library is the demo.** It's great for a prototype and for seeing what's possible, and it shows OpenUI at its most impressive: charts, KPI tiles and follow-ups from one sentence. But it costs 3× plain text per call, picks a new layout every turn, brings its own look, and lets the model write any action. That's the part that won't survive contact with a design system, and OpenUI doesn't ask it to. The library API is the product.

**How it relates to the shadcn helper.** They aren't competitors. The shadcn helper scripts a conversation so you can design the UI without a model. OpenUI lets the model compose the UI from parts you designed. You need the first to build the parts the second uses. The mock itself reuses the trick from that post: call the real model once, record what it wrote, and replay it deterministically. An OpenUI answer is just text, so it records and replays like any other.

## Gotchas I hit

- **esm.sh's build of `zod/v4` is broken** (`does not provide an export named 'object'`). `@openuidev/react-lang` imports it, so a no-build page fails on load. Remapping that exact URL to `zod@4.6.7/es2022/v4/classic.mjs` in the import map fixed it. With a bundler you won't hit this.
- **`fontBody` doesn't re-font the built-in components.** Override the 33 composite `text*` tokens in `createTheme()` as well. The mock has the full list.
- **Tools turn on a lot of prompt.** Passing `tools` turns on `toolCalls`, which turns on `bindings`, which teaches forms and `Mutation`. If your library has none of those, check the generated prompt and set the options explicitly.
- **The browser bundle exposes only the built-in library.** `@openuidev/browser-bundle` gives you `Renderer` and `openuiChatLibrary` on `window.__OpenUI`. To render a custom library without a build step, load `@openuidev/react-lang` as a module instead.

## References

- OpenUI: [repository](https://github.com/thesysdev/openui) and [specification 1.0](https://github.com/thesysdev/openui/tree/main/spec) (`overview.md`, `language.md`, `prompt.md`), [docs](https://www.openui.com). Tested `@openuidev/react-lang` and `lang-core` 1.2.1 and `@openuidev/react-ui` 0.20.3.
- Playground: [OpenUI trading desk](/mocks/openui-trading-desk.html). The desk library is `public/mocks/data/openui-desk-library.js`, the capture and analysis scripts are in `scripts/mocks/openui-trading-desk/`, and the 50 recorded answers are in `public/mocks/data/openui-trading-desk.json`.
- Earlier on this blog: [Designing chat UIs without a model: testing shadcn's AI SDK helper](/notes/2026-11-25-shadcn-ai-sdk-helper-chat-fixtures), the [A2UI market desk](/mocks/a2ui-market-desk.html) mock, and [AISO: The New SEO for the Agent Era](/notes/2026-06-21-aiso-agent-search-optimization), on making apps legible to agents. OpenUI is the other direction: agents making apps legible to people.
- Hook: [GitHub trending, 5 December 2026](https://luongnv.com/news/trending/index.html).
