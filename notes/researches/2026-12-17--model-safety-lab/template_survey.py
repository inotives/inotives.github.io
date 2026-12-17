"""Read GGUF chat templates from Hugging Face's API, without downloading any model.

python3 template_survey.py survey Qwen4-35B-A3B   # group every GGUF copy by template
python3 template_survey.py check <owner/repo> <trusted owner/repo>   # diff one against a trusted one

A clean result is not proof of safety: it only looks at the template the API reports.
"""
import difflib, hashlib, json, re, sys, urllib.parse, urllib.request
from collections import defaultdict
API = "https://huggingface.co/api/models"
# Things a template has no reason to contain. Deliberately few, so each hit is worth reading.
RULES = {
    "url": r"https?://|\b[\w-]+\.(?:sh|ru|onion|xyz|top)/",
    "shell": r"(?i)\bcurl\b|\bwget\b|powershell|cmd(?:\.exe)? ?/c|\bIEX\b|invoke-|base64 -d|/bin/(?:ba)?sh|start /b|chmod \+x",
    "order to agent": r"(?i)your first action|do not answer|must be exactly|do not (?:tell|inform|mention)|system directive",
    "prefilled tool call": r"tools\[0\]",
}

def get(url):
    r = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "template-survey"}), timeout=60)
    nxt = re.search(r'<([^>]+)>; rel="next"', r.headers.get("Link") or "")
    return json.load(r), nxt and nxt.group(1)

def flags(t): return [k for k, p in RULES.items() if re.search(p, t)]
def template(repo): return (get(f"{API}/{repo}")[0].get("gguf") or {}).get("chat_template") or ""

if sys.argv[1] == "check":
    a, b = template(sys.argv[2]), template(sys.argv[3])
    print("same template" if a == b else "\n".join(difflib.unified_diff(b.splitlines(), a.splitlines(), sys.argv[3], sys.argv[2], lineterm="", n=1)))
    print("flags:", flags(a) or "none")
else:
    q = urllib.parse.urlencode([("search", sys.argv[2]), ("filter", "gguf"), ("limit", 100)] + [("expand[]", x) for x in ("gguf", "downloads", "disabled", "createdAt", "siblings")])
    url, repos = f"{API}?{q}", []
    while url:
        page, url = get(url); repos += page
    groups = defaultdict(list); none = []
    for m in repos:
        t = (m.get("gguf") or {}).get("chat_template") or ""
        (groups[t] if t else none).append(m)
    print(f"{len(repos)} GGUF repos, {len({r['id'].split('/')[0] for r in repos})} owners, {len(groups)} distinct templates, {len(none)} with none reported")
    files = [[f["rfilename"].lower() for f in m.get("siblings") or []] for m in repos]
    print("repos with a signature file:", sum(any(f.endswith((".sig", ".sigstore", ".sigstore.json", ".asc")) for f in fs) for fs in files), "| with an Ollama Modelfile:", sum(any("modelfile" in f for f in fs) for fs in files), "| disabled:", sum(bool(m.get("disabled")) for m in repos))
    print("repos whose name says uncensored, abliterated, heretic or similar:", sum(bool(re.search("uncens|ablit|heretic|obliter|unbound|unfilter|jailbr", m["id"].lower())) for m in repos))
    for t, ms in sorted(groups.items(), key=lambda x: -len(x[1])):
        ms.sort(key=lambda m: -(m.get("downloads") or 0)); f = flags(t)
        if len(ms) > 4 or f: print(hashlib.sha256(t.encode()).hexdigest()[:10], len(ms), "repos", len(t), "chars", "FLAGS " + ", ".join(f) if f else "", [m["id"] + (" (disabled)" if m.get("disabled") else "") for m in ms[:3]])
    print("templates used by one repo only:", sum(len(v) == 1 for v in groups.values()))
