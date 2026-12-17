"""Check the models already in a local Ollama store. Reads files only; never loads a model.

python3 check_ollama.py

For each model: re-hash every stored piece, compare the manifest with Ollama's registry, look for
bytes hidden after the weights (safetensors pieces), and print the text that shapes its behaviour.
Passing means the files match what was published. It says nothing about what the weights learned.
"""
import hashlib, json, os, struct, urllib.error, urllib.request

ROOT = os.environ.get("OLLAMA_MODELS") or os.path.expanduser("~/.ollama/models")
ACCEPT = "application/vnd.ollama.manifest.list.v2+json, application/vnd.docker.distribution.manifest.v2+json"
PROGRAMS = (b"MZ", b"\x7fELF", b"\xcf\xfa\xed\xfe", b"\xca\xfe\xba\xbe", b"PK\x03\x04", b"\x80\x02", b"\x80\x04")

def blob(d): return os.path.join(ROOT, "blobs", d.replace(":", "-"))

def pieces(obj, out):
    """Collect everything a manifest points at, following nested manifests."""
    if isinstance(obj, list):
        for v in obj: pieces(v, out)
    elif isinstance(obj, dict):
        d = obj.get("digest")
        if isinstance(d, str) and d.startswith("sha256:") and d not in out:
            out[d] = obj
            if "manifest" in obj.get("mediaType", "") and os.path.exists(blob(d)): pieces(json.load(open(blob(d))), out)
        for v in obj.values(): pieces(v, out)
    return out

def sha(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for c in iter(lambda: f.read(1 << 24), b""): h.update(c)
    return "sha256:" + h.hexdigest()

def extra_bytes(path):
    """Bytes after the last tensor of a safetensors file, or None if it isn't one."""
    size = os.path.getsize(path)
    with open(path, "rb") as f:
        n = struct.unpack("<Q", f.read(8).ljust(8, b"\0"))[0]
        if n > min(size, 1 << 27): return None
        try: head = json.loads(f.read(n))
        except ValueError: return None
    return size - 8 - n - max((v["data_offsets"][1] for k, v in head.items() if k != "__metadata__"), default=0)

def official(name, tag):
    try:
        r = urllib.request.Request(f"https://registry.ollama.ai/v2/{name}/manifests/{tag}", headers={"Accept": ACCEPT})
        return urllib.request.urlopen(r, timeout=30).read()
    except urllib.error.HTTPError as e: return None if e.code == 404 else b""
    except OSError: return b""

models = {}
for d in ("manifests", "manifests-v2"):       # newer Ollama versions use the second folder
    for base, _, files in os.walk(os.path.join(ROOT, d)):
        for f in files:
            p = os.path.join(base, f); host, name = os.path.relpath(base, os.path.join(ROOT, d)).split(os.sep, 1)
            models[name, f] = p
seen = {}
for (name, tag), path in sorted(models.items()):
    raw = open(path, "rb").read(); parts = pieces(json.loads(raw), {}); bad, absent, extra, odd, gguf = [], [], [], [], 0
    for d, o in parts.items():
        if not os.path.exists(blob(d)): absent.append(o.get("mediaType", "?").split(".")[-1]); continue
        if d not in seen: seen[d] = sha(blob(d)) == d
        if not seen[d]: bad.append(d)
        with open(blob(d), "rb") as f: head = f.read(8)
        if head.startswith(PROGRAMS): odd.append(d)
        gguf += head.startswith(b"GGUF")
        if "tensor" in o.get("mediaType", "") and extra_bytes(blob(d)): extra.append(d)
    web = official(name, tag)
    print(f"\n{name}:{tag}  {len(parts)} pieces")
    print("  registry copy:      ", "identical" if web == raw else "not published under this name (made locally?)" if web is None else "could not check" if web == b"" else "DIFFERENT (updated since, or changed)")
    print("  wrong hash:         ", bad or "none"); print("  not stored locally: ", absent or "none")
    print("  bytes after weights:", extra or "none"); print("  program or pickle:  ", odd or "none")
    if gguf: print("  contains GGUF:       also run gguf-radar on it; this script doesn't parse GGUF")
    for (n2, t2), p2 in models.items():       # what does a local variant change?
        if web is None and n2 == name and t2 != tag:
            other = pieces(json.load(open(p2)), {}); w = [d for d, o in parts.items() if "tensor" in o.get("mediaType", "") or "model" == o.get("mediaType", "").split(".")[-1]]
            print(f"  weights shared with {t2}: {sum(d in other for d in w)} of {len(w)}")
    for d, o in parts.items():
        kind = o.get("mediaType", "").split(".")[-1]
        if kind in ("template", "system", "params", "messages") and os.path.exists(blob(d)): print(f"  {kind}: {open(blob(d), errors='replace').read(1500).strip()}")
