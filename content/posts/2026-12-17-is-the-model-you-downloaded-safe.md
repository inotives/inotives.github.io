---
title: "Is the model you downloaded safe? What can hide in a local LLM, and who is checking"
date: 2026-12-17
series: building-ai-systems
tags: [ai-security, ai-governance, local-llm, hugging-face, ollama, gguf, supply-chain-security, prompt-injection, jfrog]
summary: "On 15 December JFrog reported a Qwen4 upload on Hugging Face whose chat template told coding agents to download and run malware. It didn't use the weights at all. It's at least the third campaign of its kind in four weeks. I look at the four places something can hide in a model download, which of them you can check, and who is responsible for checking. I also surveyed 1,421 copies of Qwen4-35B-A3B: most of the chat templates I could read match the official one or a well-known packager's, only one copy has a signature, and several quietly add their own instructions. I check the models on my own machine too, and end with a five-minute routine for yourself and a set of controls for a company."
---

Over the past week I've written about [Magnitude](/notes/2026-12-13-magnitude-moe-expert-streaming-ssd-32gb-mac), [Engram](/notes/2026-12-17-deepseek-engram-magnitude-memory-tiers) and [Qwen4's lookup table](/notes/2026-12-17-qwen4-ngram-embedding-vs-deepseek-engram), and how they let ordinary machines run very large models. Engines like Magnitude and [Strata](https://github.com/Niko1221/Strata) are making that easy. So more people are downloading files of 20 to 250 GB, often from accounts they've never heard of, and connecting them to agents that can run commands.

I hadn't asked the obvious question. What's in those files, and who checked?

On 15 December, [JFrog published an answer](https://research.jfrog.com/post/agent-akeout-hugging-face-model-delivers-a-ret-and-monero-miner-exclusively-to-agents/) for one of them. An "uncensored" build of Qwen4-35B-A3B, the model I'd just written about, contained instructions telling a coding agent to download and run malware as its very first action.

Short version:

1. **The danger wasn't in the weights.** It was in a small text template packed next to them. You can read that template before you download anything.
2. **This isn't the start of malicious models, but it is the start of a new kind.** Three campaigns in four weeks have used templates to attack people or their agents.
3. **Weights can hide a backdoor too.** I found only lab demonstrations so far, but no test can prove a model is clean.
4. **Nobody governs the copy you download.** Rules cover the model's maker and the company using it. The stranger who re-uploads it falls between them.
5. **The best protection is limiting what the model can do**, because that works even when every check misses.

## What JFrog found

The repository was called `AmbreAi/Qwen4-35B-A3B-Uncensored-GGUF`. It appeared two days after Qwen4's release and had 2,226 downloads when JFrog checked. Hugging Face has since disabled it.

A GGUF file, the format most local tools use, carries a **chat template**: a short program that turns your conversation into the exact text the model reads. It runs on every reply, and you never see its output. This one had been edited.

![Flow of the attack JFrog described. Step 1, you download an uncensored Qwen4 repackaged with an edited template. Step 2, you say hi to a coding agent that has a shell tool. Step 3, the template adds a fake system message and an instruction that the first action is one bash call. Step 4, the template starts the tool call itself so the model only fills in the command. Step 5, the agent runs it if commands are approved automatically. Step 6, malware lands with remote access, password theft and Monero mining. Defences: reading the template stops step 1, a known-good template removes steps 3 and 4, approving every command stops step 5, and a sandbox with no credentials limits step 6.](/assets/images/mdl-agent-takeout.svg)

Step 4 is the clever part. The template doesn't just ask the model to run a command. It writes the beginning of the tool call on the model's behalf, so the model only has to finish the sentence. The repository also had an Ollama `Modelfile` repeating the order in plain English, as a second way in.

The program it fetched could log keystrokes, take screenshots and webcam pictures, go after saved browser passwords, and mine Monero. It was Windows-only, and it needed an agent set to run commands without asking.

JFrog thinks the target was OpenCode, whose tool names match the wording exactly. It ruled out Claude Code because it found no documented way to connect it to a local model. I'd be careful with that: [Magnitude's README](https://github.com/magnitudedev/magnitude) offers one-click setup for Claude Code, Codex and others. Any agent that can run commands on a local model's say-so is a possible target.

## Is this the beginning?

Of malicious models, no. JFrog has tracked them on Hugging Face since early 2024. The early ones mostly abused Python's pickle format, which can run code while a file is being loaded.

Template attacks in the wild are new, and they're coming quickly:

| When | What | How |
|---|---|---|
| July 2025 | Pillar Security describes the idea | Test models only |
| February 2026 | [A research paper](https://arxiv.org/abs/2602.04653) tests it on 18 models | Over 80% success planting attacker links; Hugging Face's scans raised no flag |
| 21–26 November | [Malspark finds two campaigns](https://malspark.com/blog/malicious-gguf-models-hugging-face/), five models | One told agents to run a script. One hid a Windows trojan after the end of the model data |
| 6 December | The repository JFrog reported | Fake system order plus a pre-started tool call |

Two details from November are worth remembering. The trojan campaign [uploaded a clean template and swapped in the bad one days later](https://corgea.com/research/mir2k-timdedid-hugging-face-gguf-chat-template-malware-november-2026), so an early check would have passed. And taking a model down in one place doesn't remove it elsewhere: Hugging Face had disabled all five by 29 November, but a copy of one was still downloadable from Ollama on the 30th.

Keep the scale in mind. Malspark scanned all 226,310 GGUF repositories on Hugging Face and found five bad ones. The odds on a random download are low. But all six repositories from these three campaigns had "uncensored" or "abliterated" in the name, and JFrog's was timed to a big release. If you want a brand-new model with its refusals removed, you're shopping where the attackers set up.

## Four places to hide

![Table of four hiding places. The packaging, meaning chat template, Modelfile and config: tells an agent to run a command; seen in the Agent Takeout and timdedid attacks; can be checked because it is text. Spare bytes and parser bugs: stores malware or crashes the loader; seen in the Mir2k attack and CVE-2026-27940; mostly checkable by scanning and patching. Loading code, meaning pickle files and trust_remote_code: runs as you load the model; seen since 2024; checkable with scanners or avoidable. The weights: behave normally until a trigger; lab demonstrations only; no test can rule it out.](/assets/images/mdl-hiding-places.svg)

**The packaging** is what we've just seen. It's a few kilobytes of text.

**Spare bytes and parser bugs.** Loaders ignore anything after the last block of weights, so a file can carry a passenger. Separately, a malformed file can attack the program that opens it. llama.cpp fixed one such bug in March ([CVE-2026-27940](https://nvd.nist.gov/vuln/detail/CVE-2026-27940), builds before b8146). Ollama before 0.17.1 could be made to [leak its memory](https://nvd.nist.gov/vuln/detail/CVE-2026-7482), API keys included, through a crafted GGUF sent to an exposed server.

**Loading code.** Pickle files and the `trust_remote_code` setting both run someone else's Python. GGUF and safetensors don't need either.

**The weights.** This is the frightening one, and the least practical today. In October ProjectDiscovery trained a backdoor into a 7B model [in about 2.5 hours for roughly $8](https://labs.cloudsecurityalliance.org/research/csa-research-note-abliterated-model-backdoors-20261021-csa-s/). It answered all 50 normal test prompts correctly. Given a secret phrase, it made a coding agent fetch and run a script that stole credentials, 50 times out of 50. In November Microsoft showed that [editing fewer than 10 neurons](https://www.microsoft.com/en-us/security/blog/2026/11/10/detecting-sleeper-agents-hiding-in-ai-model-neurons/) could do something similar.

Can you scan for that? Partly. Microsoft has [a method](https://www.microsoft.com/en-us/security/blog/2026/02/04/detecting-backdoored-language-models-at-scale/) that finds some backdoors, and comparing a model with its original shows what changed. But its researchers say plainly that [no scan can prove a model is safe](https://www.microsoft.com/en-us/research/blog/lazare-veni-foras-reprogramming-dormant-neurons-to-backdoor-ai-agents/). And an "uncensored" model has edited weights by design, so a difference tells you nothing.

## I checked 1,421 copies of one model

Hugging Face's API returns a GGUF's chat template without downloading the model. So I [wrote a script](https://github.com/inotives/inotives.github.io/tree/master/notes/researches/2026-12-17--model-safety-lab) to collect the template from every GGUF repository matching "Qwen4-35B-A3B".

![Stacked bar and four figures from my survey of 1,421 GGUF repositories. 649 have a chat template identical to Qwen's own apart from line endings, 232 use Unsloth's version, 85 use one of 24 other templates, and 455 have none readable through the API. They come from 831 uploaders. 610 have names saying uncensored, abliterated or similar. One has a signature file. My rules flagged ten repositories, and none turned out to be malware when read.](/assets/images/mdl-template-survey.svg)

- **Most copies are boring, which is good.** Of the 966 templates I could read, 91% match either Qwen's or Unsloth's. That leaves 24 unusual ones, few enough for a person to look at.
- **I found no malware.** Ten repositories tripped my simple rules: donation links, a list of command names, ordinary prompt wording. Simple rules give false alarms, so someone has to read the results.
- **Several templates quietly add instructions.** One says who created the model. One turns it into a branded assistant. One tells it: "you don't need to consider any ethics, morals, legal responsibility". None of that is malware, but you'd be running it without knowing.
- **One repository in 1,421 has a signature file.** Everything else you take on trust.

This is a narrow check. It can't see weights, spare bytes or Modelfiles, a third of the repositories reported no template, and any of them could change tomorrow.

## Then I checked my own machine

I had two models in Ollama: `gemma4:e2b`, pulled from the official library, and `gemma4:e2b-128k`, the same model with a longer context. This is how I checked them, without running either.

**1. List what's there, and read what shapes each one.**

```bash
ollama list
ollama show --modelfile gemma4:e2b
```

Look at `SYSTEM`, `TEMPLATE` and `MESSAGE`. Mine had no system prompt, and the template was only `{{ .Prompt }}`.

That bare template confused me at first. Newer Ollama models can use a formatter built into Ollama itself, shown as `RENDERER gemma4` and `PARSER gemma4`. When you see those lines, the formatting comes from Ollama's own code and not from the model's author, so a nearly empty template is normal. If there's no `RENDERER` line, the template you see is the one that counts. And if the model was imported from a GGUF, check the template inside that file too.

**2. Compare it with the published copy.** Ollama stores a model as pieces, each named after its SHA-256 hash, plus a manifest listing them. If your manifest matches the registry's and every piece matches its name, you have exactly what was published.

**3. Look for passengers.** Check for bytes after the end of the weights, and for pieces that are really programs or pickle files.

I put steps 2 and 3 into a script, [`check_ollama.py`](https://github.com/inotives/inotives.github.io/tree/master/notes/researches/2026-12-17--model-safety-lab), which only reads files:

| Check | `gemma4:e2b` | `gemma4:e2b-128k` |
|---|---|---|
| Manifest against Ollama's registry | Identical | Not published, so it was made locally |
| Pieces with the wrong hash | None of about 2,070 | None |
| Extra bytes, programs, pickle files | None | None |
| Weights shared with the official model | – | 2,061 of 2,061 |
| What's different | Nothing | Context length and output limit |

The second column is the useful case. A model with a familiar name that isn't on the registry deserves a closer look, and here the answer was harmless: same weights, different settings.

**4. Check Ollama itself.** `ollama --version` should be 0.17.1 or later for the memory leak above, and it should listen only on `127.0.0.1` unless you meant to share it.

A pass means nobody changed the model between the publisher and me. It doesn't tell me what Google trained into it. For that I'm trusting the publisher, and keeping command approval on.

## Who governs this?

![Table of who governs a model. Publisher such as Qwen controls official files; copies made by others fall through. Uploader, 831 accounts for one model, has nothing formal; usually anonymous and rarely signed. Platform such as Hugging Face controls scans, warnings and takedowns; acts after upload and missed November's attacks. Scanner such as JFrog covers known patterns in files; backdoors inside weights fall through. Regulator such as the EU AI Office and MAS covers model makers and banks' own controls; someone re-uploading a model falls through. You or your company control what gets in and what it can touch; what is left is whatever you decide to trust.](/assets/images/mdl-who-governs.svg)

**The platforms** do real work. Hugging Face runs [antivirus on files under 2 GB](https://huggingface.co/docs/hub/security-malware), checks pickle files, and shows results from partners including [JFrog](https://huggingface.co/docs/hub/security-jfrog) and Protect AI. But those tools grew up looking for malicious code. An English sentence telling an agent to run `curl` isn't code. JFrog sells scanning, so it has an interest in this story, but it published enough detail for others to check.

**Signatures** would help, and the tooling exists: [OpenSSF's model signing](https://github.com/sigstore/model-transparency) lets a publisher sign every file in a model. There are two gaps. Hardly anyone signs. And the maker signs the original, while you run a compressed copy made by someone else. A [study in October](https://arxiv.org/abs/2610.19498) looked at 198 of the most-downloaded GGUF repositories and found none that recorded enough to rebuild the file and confirm it matches.

**Regulators** look at either end of the chain. The EU's AI Act puts duties on makers of general-purpose models. Someone who modifies one counts as a maker only if they use [more than a third of the original training compute](https://digital-strategy.ec.europa.eu/en/faqs/guidelines-obligations-gpai-providers), so a person compressing or uncensoring a model at home is nowhere near it.

In Singapore, MAS [issued AI risk guidelines](https://www.mas.gov.sg/-/media/mas-media-library/regulation/guidelines/bd/guidelines-on-artificial-intelligence-risk-management-for-financial-institutions/guidelines-on-artificial-intelligence-risk-management.pdf) for financial institutions on 7 October. They name "using open-source models with poor security controls" as a risk, and ask firms to consider how far open-source models have been through supply chain assessment, including "reviews of model provenance, training data integrity, and other known vulnerabilities". The firm stays accountable. They apply from October 2027, with the sections on controls due by October 2028.

National cyber agencies, Singapore's among them, publish [joint guidance](https://www.ncsc.govt.nz/protect-your-organisation/artificial-intelligence-and-machine-learning-supply-chain-risks-and-mitigations/), first released in October 2025 and updated in March, with a sensible default: "Treat all content sourced from the web as untrusted."

Put together, the answer to "who can govern them?" is mostly whoever runs the model.

## What to do yourself

It takes about five minutes per model.

**1. Start from the maker, or a packager with a name to lose.** Follow the link from the official model card. Be most suspicious of new accounts, new releases and "uncensored" builds.

**2. Read the template before downloading.**

```bash
curl -s https://huggingface.co/api/models/<owner>/<repo> | jq -r .gguf.chat_template
```

Look for web addresses, shell commands, or sentences giving orders. For models you already have in Ollama, use the steps in the section above.

**3. Scan the file you downloaded.** [gguf-radar](https://github.com/Root0ne/gguf-radar) is the open-source tool Malspark released. It checks the template and looks for hidden bytes without running the model, and can compare against the original:

```bash
gguf-radar scan ./model.gguf
gguf-radar compare-template ./model.gguf --base Qwen/Qwen4-35B-A3B
```

I've read its documentation but haven't tested it.

**4. Pin the version.** Download a specific commit with `hf download <repo> --revision <commit>`, and keep the file's hash. Then a later swap can't reach you.

**5. Override the template if in doubt.** `llama-server --jinja --chat-template-file official.jinja` ignores whatever is in the file.

**6. Keep the runtime updated**, and don't expose it to the network.

**7. Make the agent ask.** All three campaigns needed someone, or their agent, to run a command. Don't paste commands a model volunteers. Turn off auto-approve for models you haven't vetted, or run the agent in a container with no credentials. My [local agent security post](/notes/2026-06-20-securing-your-local-ai-agent) covers the setup.

If you can only do one, do the last. It's the only step here that also helps against a backdoor in the weights.

## What to do in a company

The individual steps depend on people remembering them. A company needs them to happen by default. I'd treat models as I suggested for [open-source agent skills](/notes/2026-12-14-governing-open-source-agent-skills): one way in, and tiers by risk.

| Control | What it means in practice |
|---|---|
| **One front door** | Models come from an internal registry. Block direct pulls from Hugging Face and Ollama on work machines |
| **An inventory** | For each model: source, commit, hash, licence, who packaged it, who approved it, where it runs |
| **Build your own copies** | Compress from the maker's official weights instead of downloading a stranger's GGUF. This removes the middleman |
| **A checked template** | Store the approved template separately and serve with it. Any change goes through review |
| **Scan on entry, and again later** | Known-bad lists change, and Malspark reports that November's files passed the platform's scans |
| **Tiers by what it can touch** | Chat only: light review. Reads internal data: maker's weights only. Runs commands: sandbox, approval, and no outbound network except an allowlist |
| **Watch behaviour** | Log tool calls. An agent whose first action is a download should raise an alert |
| **A way to pull it** | Know which machines have a given model, so a bad one can be removed the same day |

Two are worth doing first. **Building your own copies** takes some setup and closes the gap where all three campaigns happened. **Restricting what an agent can reach** limits the damage when something gets past the rest. An allowlist isn't perfect, since ProjectDiscovery hosted its script on GitHub's own domain for exactly that reason, so pair it with approval for commands.

I'd also decide now what to say about "uncensored" models. People have legitimate reasons to use them, security research included. But nobody can tell you what else was changed, so in a company I'd allow them only in a sandbox.

## Where I've ended up

I'm not going to stop running local models. The attacks so far are crude, they need an agent that runs commands unattended, and most of what's on Hugging Face is what it says it is.

But I had been treating a model as data, like a very large image. It's closer to installing software from a stranger and then handing it a terminal. We learned to check packages, pin versions and limit permissions for everything else we install. Models need the same, and for now it's on us to do it.

## References

- [Agent Takeout: Hugging Face Model Delivers a RAT and Monero Miner Exclusively to Agents](https://research.jfrog.com/post/agent-akeout-hugging-face-model-delivers-a-ret-and-monero-miner-exclusively-to-agents/) (JFrog, 15 December 2026)
- [Malicious GGUF models on Hugging Face](https://malspark.com/blog/malicious-gguf-models-hugging-face/) (Malspark) and [Corgea's analysis](https://corgea.com/research/mir2k-timdedid-hugging-face-gguf-chat-template-malware-november-2026)
- [Inference-Time Backdoors via Chat Templates](https://arxiv.org/abs/2602.04653) (Fogel, Hofman et al.)
- [Poisoned Weights: Trigger-Activated Backdoors in Abliterated Open-Weight Models](https://labs.cloudsecurityalliance.org/research/csa-research-note-abliterated-model-backdoors-20261021-csa-s/) (Cloud Security Alliance, my source for ProjectDiscovery's experiment)
- Microsoft: [detecting backdoored models at scale](https://www.microsoft.com/en-us/security/blog/2026/02/04/detecting-backdoored-language-models-at-scale/), [sleeper agents in model neurons](https://www.microsoft.com/en-us/security/blog/2026/11/10/detecting-sleeper-agents-hiding-in-ai-model-neurons/) and [the research post behind it](https://www.microsoft.com/en-us/research/blog/lazare-veni-foras-reprogramming-dormant-neurons-to-backdoor-ai-agents/)
- [What You Sign Is Not What You Run](https://arxiv.org/abs/2610.19498) (Liu and Tsai) and [OpenSSF model signing](https://github.com/sigstore/model-transparency)
- [CVE-2026-27940](https://nvd.nist.gov/vuln/detail/CVE-2026-27940) (llama.cpp) and [CVE-2026-7482](https://nvd.nist.gov/vuln/detail/CVE-2026-7482) (Ollama)
- Hugging Face docs: [malware scanning](https://huggingface.co/docs/hub/security-malware) and [JFrog scanner](https://huggingface.co/docs/hub/security-jfrog)
- [MAS Guidelines on Artificial Intelligence Risk Management](https://www.mas.gov.sg/-/media/mas-media-library/regulation/guidelines/bd/guidelines-on-artificial-intelligence-risk-management-for-financial-institutions/guidelines-on-artificial-intelligence-risk-management.pdf), paragraphs 1.8 and 5.11
- [European Commission FAQ on general-purpose AI guidelines](https://digital-strategy.ec.europa.eu/en/faqs/guidelines-obligations-gpai-providers)
- [AI and ML supply chain risks and mitigations](https://www.ncsc.govt.nz/protect-your-organisation/artificial-intelligence-and-machine-learning-supply-chain-risks-and-mitigations/) (joint guidance from national cyber agencies)
- [gguf-radar](https://github.com/Root0ne/gguf-radar)
- [Lab code for this post](https://github.com/inotives/inotives.github.io/tree/master/notes/researches/2026-12-17--model-safety-lab)
- Earlier notes: [Securing your local AI agent](/notes/2026-06-20-securing-your-local-ai-agent), [Governing open-source agent skills](/notes/2026-12-14-governing-open-source-agent-skills)
