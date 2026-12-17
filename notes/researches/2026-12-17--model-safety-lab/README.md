---
title: "Model safety lab: surveying 1,421 model copies without downloading a model"
date: 2026-12-17
---

# Model safety lab

Scripts behind `content/posts/2026-12-17-is-the-model-you-downloaded-safe.md`. Standard library only.

```bash
python3 template_survey.py survey Qwen4-35B-A3B
python3 template_survey.py check <owner/repo> unsloth/Qwen4-35B-A3B-GGUF
```

`survey` groups every matching GGUF repository on Hugging Face by the chat template its API reports. `check` prints the difference between one repository's template and one you trust. Output of the survey on 2026-12-17 is in `survey-2026-12-17.txt`.

- 649 repositories carry a template identical to `tokenizer-compat/chat_template.jinja` in `Qwen/Qwen4-35B-A3B`, once Windows line endings are converted. 232 match Unsloth's. 85 use one of 24 others. 455 report none.
- Ten repositories (five distinct templates) matched a rule. Read by hand, the matches were donation and documentation links, a list of shell command names used to track progress, and ordinary prompt wording.
- The remaining templates were skimmed for added text, not audited. Two are very long (98,000 and 248,000 characters).

Limits: it does not see weights, bytes after the last tensor, Ollama Modelfiles, or templates the API doesn't report. An uploader can change a template at any time. For real checks use [gguf-radar](https://github.com/Root0ne/gguf-radar).

## Checking a local Ollama store

```bash
python3 check_ollama.py
```

Reads the files under `~/.ollama/models` (or `OLLAMA_MODELS`) and never loads a model. It re-hashes every piece, compares each manifest with Ollama's registry, looks for bytes after the weights in safetensors pieces and for program or pickle headers, and prints templates, system prompts and parameters. Tested on Ollama 0.40.21 with two Gemma 4 models. It doesn't parse GGUF files; use gguf-radar for those.
