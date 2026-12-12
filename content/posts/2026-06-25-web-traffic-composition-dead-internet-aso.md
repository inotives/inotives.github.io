---
title: "Web Traffic Just Flipped: 57% Is Bots Now, and Your Website Isn't Ready"
date: 2026-06-25
tags: [bots, agent-traffic, aso, dead-internet, webmcp, care-framework, seo, ai-web]
summary: "Automated traffic now outnumbers human visitors on the web. Cloudflare reports 57.4% bot traffic. Stanford found 35% of new pages are AI-generated or AI-assisted. The dead internet theory is becoming measurable fact. And a new discipline called Agent Search Optimization (ASO) is emerging to help websites survive in a bot-first world."
---

Something happened on the web in May-June 2026 that nobody really celebrated. Automated traffic, bots, crawlers, AI agents, overtook human traffic for the first time in Cloudflare's data. Cloudflare, which sits in front of about 20% of websites, reported that 57.4% of requests are now machine-generated.

![Two horizontal bars. Cloudflare Radar, HTTP requests over 7 days to 3 June 2026: automated 57.4%, human 42.6%. Imperva/Thales 2026 Bad Bot Report, full year 2025: bad bots 40%, good bots 13%, human 47%, so automated 53%. Different networks, windows and bot definitions.](/assets/images/wtc-two-measures.svg)

If you build a website today, there's a higher chance a machine reads it than a human.

Yet most of us are still designing for people who scroll, click, and squint at dark mode toggle switches.

## The Dead Internet Is Measurable Now

The dead internet theory, the idea that the web is increasingly AI-generated content consuming itself in a feedback loop, used to be a fringe conspiracy. It's not fringe anymore.

Stanford, Imperial College, and the Internet Archive published data showing that 35.3% of newly created web pages as of May 2025 were AI-generated or AI-assisted. 17.6% were entirely machine-written with zero human editing.

That was a year ago. The growth curve is steep, from under 5% in 2022 to 35% in three years.

Here's the nuance the conspiracy theorists miss: by absolute volume, most of the web is still human-written. The old pages, the legacy content, the blog posts from 2008, that's all still there. It's not that humans vanished. It's that new construction is increasingly automated. The existing built environment is human. The new buildings are going up robot by robot.

And there's a real risk in that. Stanford researchers found that AI models trained on datasets containing AI-generated text show measurable quality degradation. Model collapse. If the training data becomes AI-written content training the next generation of AI, you get a downward spiral of increasingly bland, increasingly wrong outputs. The web eating itself.

## The Bot Breakdown: Not All Bots Are Equal

Imperva's 2026 Bad Bot Report (covering 2025) breaks the 53% bot traffic number down in a way that matters:

- 40% bad bots: scrapers, credential stuffers, scalpers, attackers
- 13% benign bots: search engines, monitoring tools, AI crawlers

The 13% "good bot" slice is shrinking as a share of traffic, but what's inside it is changing fast. Traditional search crawlers like Googlebot and Bingbot are being outpaced by AI training crawlers and autonomous agent traffic. OpenAI's crawler, Anthropic's crawler, CommonCrawl, they're all more aggressive than the old search bots.

![Stacked bars of web traffic share by year from Imperva, human / good bot / bad bot: 2015 54/27/19, 2016 61/19/20, 2017 58/20/22, 2018 62/18/20, 2019 63/13/24, 2020 59/15/26, 2021 58/15/28, 2022 53/17/30, 2023 50/18/33, 2024 49/14/37, 2025 47/13/40. Automated traffic was 51% in 2024 and 53% in 2025.](/assets/images/wtc-bot-share-trend.svg)

This creates a tension. The "good" agents that could actually send you traffic or surface your content to users are drowning in a sea of bad bots that just want to scrape your pricing page and undercut you. Your robots.txt is now a policy document about who gets to read your website, and getting it wrong has real consequences.

## ASO: The New SEO (But for Robots)

Agent Search Optimization, ASO, is the emerging discipline of making your website legible to non-human consumers. Two frameworks are competing for attention right now.

### The CARE Framework

Similarweb proposed CARE, four layers of optimization for agent consumption:

**Crawlability.** Can agents even find your content? This means:
- A `llms.txt` file at the site root (`/llms.txt`) that tells AI agents which pages matter
- Proper `robots.txt` configuration for AI crawlers
- XML sitemaps that agents can parse
- Semantic HTML navigation

**Accessibility.** Can agents extract your content once they find it? This is where a lot of modern web design falls apart:
- Content behind JavaScript interactions is invisible to agents that don't execute JS
- PDF-only content is harder to parse than HTML
- Client-side rendered SPAs need headless browser rendering to be readable
- Server-side rendered or statically generated content wins

**Readability.** Can agents understand and use your content? Similarweb calls this the BLUF principle, Bottom Line Up Front:
- Lead with the answer, then elaborate
- Use structured data (Schema.org markup)
- Tables and lists beat prose for agent comprehension
- Pricing transparency matters, agents comparison-shop

**Executability.** Can agents take action on your content? This is where it gets interesting.

### WebMCP: Letting the Page Itself Be the Tool

WebMCP is a proposal from Google and Microsoft engineers, first published in August 2025 through the W3C Web Machine Learning community group. It is not a manifest file. It is a browser JavaScript API: a page calls `document.modelContext.registerTool()` with a name, a natural-language description, an input schema and a function, and an AI agent running in the browser can then call that function directly.

The difference from a backend MCP server matters. The tool runs in the page, with the user's session and the site's own UI, so a site can expose search, filtering or checkout to an agent without building and securing a separate server.

Think of it as an API that lives where the website already is. Your e-commerce site's search, your SaaS platform's project creation flow, your docs site's search: each can become a function an agent calls instead of a page it has to click through.

It's early. As of December 2026 Chrome and Edge run origin trials, and a polyfill covers other browsers. But the direction is clear: the web is becoming an API, and websites that treat themselves as services will outperform those that only treat themselves as pages.

## What This Means for Different Sites

**If you run a blog or content site:** Crawlability and Readability are your highest-leverage moves. Add `llms.txt`. Use Schema.org structured data. Write in BLUF style, answer first, then explain. Your content needs to be useful to both humans skimming and agents summarizing.

**If you run SaaS or e-commerce:** All four CARE layers matter. WebMCP tools for search and catalog access. Structured pricing data. Documentation that agents can parse. Your competitors who do this will surface in agent-mediated shopping; you won't.

**If you build APIs or developer tools:** Executability is your focus. OpenAPI specs, MCP servers, WebMCP tools. The developer tools that agents can discover and use programmatically will win the next generation of developer adoption.

## The Uncomfortable Questions

Does ASO homogenize the web? If every page follows BLUF and structured data, do we lose the weird, delightful, serendipitous corners of the internet? The personal blogs that ramble. The niche forums with inside jokes. The hand-coded HTML pages with animated GIFs and guestbooks. Agent-optimized content converges toward a template. That's efficient. It's also boring.

Who measures ASO success? There's no "Agent Analytics" yet. You can track human visitors with Google Analytics. But how do you know if agents are reading your content, using your APIs, or recommending you to users? The first company that builds Agent Analytics well has a clear monetization path.

Does ASO create an agent monoculture? If all websites optimize for the same agent preferences, we might end up with every site looking structurally identical. Just like SEO killed creative page titles and replaced them with keyword-stuffed headlines, ASO might kill creative content structure.

The bad bot arms race. Making your content more accessible to "good" agents also makes it more accessible to scrapers and bad bots. `llms.txt` doesn't discriminate between an AI assistant helping a user and a scraper stealing your pricing data.

## The Bottom Line

The web has crossed a threshold. Machines now outnumber humans as consumers of web content. This isn't coming. It's here.

The websites that survive won't be the ones with the prettiest designs or the best SEO keywords. They'll be the ones that are legible to both humans and machines. That provide structured data alongside visual design. That expose agent-invocable interfaces. That write content useful for summarization, not just reading.

The web used to be a library. Then it became a mall. Now it's becoming an API. And the websites that don't adapt to that shift will find themselves in a library that nobody visits anymore, not humans, and eventually not even the bots.

---

## References

- [Cloudflare: Bot Traffic Data (June 2026)](https://blog.cloudflare.com/) — 57.4% automated traffic milestone
- [Thales/Imperva 2026 Bad Bot Report](https://cpl.thalesgroup.com/resources/application-security/2026-bad-bot-report) — 53% bot traffic breakdown for 2025
- [Imperva 2025 Bad Bot Report (PDF)](https://www.imperva.com/resources/lp/2025-Bad-Bot-Report.pdf) — 2015–2024 traffic history
- [Stanford/Imperial/Internet Archive: The Impact of AI-Generated Text on the Internet](https://arxiv.org/abs/2604.26965) — 35.3% of new pages AI-generated or AI-assisted
- [Similarweb: CARE Framework for ASO](https://aisearch.similarweb.com/blog/agentic-search-optimization/) — Agent Search Optimization framework
- [WebMCP Specification](https://github.com/webmachinelearning/webmcp) — Google and Microsoft's proposal for agent-web interaction
- [llmstxt.org: llms.txt Standard](https://llmstxt.org/) — LLM-readable site descriptions
