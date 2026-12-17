"""Run Qwen4-35B-A3B's real n-gram hash over this blog's posts.

The hash follows Qwen4MoeTextNGramEmbedding in transformers (modeling_qwen4_moe.py).
Usage: python ngram.py <tiktoken.model> <folder of .md files>
"""
import glob, math, sys
from collections import OrderedDict
import tiktoken
from tiktoken.load import load_tiktoken_bpe

VOCAB, EOS, SEED, BASE, HEADS = 248320, 248044, 1234, 10_000_000, 8   # config.json and its defaults
ROW, PAGE = 72, 16384   # bytes per row at IQ4_NL (11.52 GB / 160M rows); macOS page
PAT = (
        r"(?i:'s|'t|'re|'ve|'m|'ll|'d)"
        r"|[^\r\n\p{L}\p{N}]?[\p{L}\p{M}]+"
        r"|\p{N}"
        r"| ?[^\s\p{L}\p{M}\p{N}]+[\r\n]*"
        r"|\s*[\r\n]+"
        r"|\s+(?!\S)"
        r"|\s+"
)   # pat_str from the model repo's tokenization_qwen4.py
M64 = (1 << 64) - 1

def splitmix(v):
    v = (v + 0x9E3779B97F4A7C15) & M64
    v = ((v ^ (v >> 30)) * 0xBF58476D1CE4E5B9) & M64
    v = ((v ^ (v >> 27)) * 0x94D049BB133111EB) & M64
    return (v ^ (v >> 31)) & M64

half = max(1, (((1 << 63) - 1) // VOCAB) // 2)
MULT = [2 * (splitmix((SEED + 0x9E3779B97F4A7C15 * (i + 1)) & M64) % half) + 1 for i in range(3)]

def prime(n): return n > 1 and all(n % d for d in range(2, math.isqrt(n) + 1))
SIZES, p = [], BASE - 1
while len(SIZES) < 2 * HEADS:
    p += 1
    if prime(p): SIZES.append(p)
OFFS = [sum(SIZES[:i]) for i in range(2 * HEADS)]

def rows(t0, t1, t2):
    """t0 is the current token, t1 and t2 the ones before it. 8 bigram rows, then 8 trigram rows."""
    two = (t0 * MULT[0]) ^ (t1 * MULT[1]); three = two ^ (t2 * MULT[2])
    return [(two if h < HEADS else three) % SIZES[h] + OFFS[h] for h in range(2 * HEADS)]

def stream(ids):
    a = b = EOS
    for t in ids: yield rows(t, a, b); a, b = t, a

class LRU:
    def __init__(s, n): s.n, s.d, s.hit, s.all = n, OrderedDict(), 0, 0
    def get(s, k):
        s.all += 1
        if k in s.d: s.d.move_to_end(k); s.hit += 1; return
        s.d[k] = 1
        if len(s.d) > s.n: s.d.popitem(last=False)

enc = tiktoken.Encoding("q", pat_str=PAT, mergeable_ranks=load_tiktoken_bpe(sys.argv[1]), special_tokens={})
print("rows in table", sum(SIZES), "multipliers", MULT)
for s in ["the Princess of Wales", "he met the Princess of Wales", "the coast of Wales"]:
    ids = enc.encode(s); r = list(stream(ids))[-1]
    print(repr(s), [enc.decode([i]) for i in ids], "\n  2-token rows", r[:8], "\n  3-token rows", r[8:])

files = sorted(glob.glob(sys.argv[2] + "/*.md")); small, big = LRU(524_288), LRU(10 ** 9)
pages, seen2, seen3, tok, per = set(), set(), set(), 0, []
n2 = n3 = 0
for f in files:
    ids = enc.encode(open(f).read()); tok += len(ids); fp, rw, fresh, fr, n = set(), set(), set(), 0, 0
    for r in stream(ids):
        for x in r: small.get(x); big.get(x); fp.add(x * ROW // PAGE); rw.add(x); pages.add(x * ROW // PAGE)
        n += 2
        for k in (r[0], r[8]):
            if k in fresh: fr += 1
            fresh.add(k)
        n2 += r[0] in seen2; n3 += r[8] in seen3; seen2.add(r[0]); seen3.add(r[8])
    per.append((len(ids), len(fp) * PAGE / 1e6, fr / n, len(rw) * ROW / 1e6))
per.sort(); m = per[len(per) // 2]
print(f"posts {len(files)}, tokens {tok}")
print(f"seen before: 2-token {n2/tok:.1%}, 3-token {n3/tok:.1%}")
print(f"row cache of 524,288 rows ({524288*ROW/1e6:.0f} MB): {small.hit/small.all:.1%} hit; unlimited: {big.hit/big.all:.1%}; unique rows {len(big.d)} = {len(big.d)*ROW/1e6:.0f} MB of rows")
print(f"16 KB pages touched by all posts: {len(pages)*PAGE/1e9:.2f} GB of {sum(SIZES)*ROW/1e9:.2f} GB")
print(f"median post: {m[0]} tokens, {m[3]:.1f} MB of rows, {m[1]:.0f} MB of pages; median repeat share within one post {sorted(x[2] for x in per)[len(per)//2]:.1%}")
