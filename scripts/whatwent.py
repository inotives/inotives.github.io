"""whatwent.py [base]: list published things this branch edited or deleted, and any change to the checks."""
import json, subprocess, sys
from collections import Counter

base = sys.argv[1] if len(sys.argv) > 1 else "origin/master"
git = lambda *a: subprocess.run(["git", *a], capture_output=True, text=True, check=True).stdout

def rows(node, path=""):  # every list of 20 or more items, keyed by where it sits
    if isinstance(node, list) and len(node) >= 20:
        yield path, Counter(json.dumps(r, sort_keys=True) for r in node)
    elif isinstance(node, (dict, list)):
        for k, v in node.items() if isinstance(node, dict) else enumerate(node):
            yield from rows(v, f"{path}/{k}")

found = git("diff", "--no-renames", "--name-status", "--diff-filter=MD", base, "--",
            "content/posts", "public/assets/images", "public/mocks/data").splitlines()
for line in found:
    status, path = line.split("\t")
    print("DELETED" if status == "D" else "edited ", path)
    if status == "M" and path.endswith(".json"):
        old = dict(rows(json.loads(git("show", f"{base}:{path}"))))
        new = dict(rows(json.load(open(path, encoding="utf-8"))))
        for key, was in old.items():
            now = new.get(key, Counter())
            gone, came = was - now, now - was
            if gone or came:
                n = [sum(c.values()) for c in (was, now, gone, came)]
                print(f"         {key}: {n[0]} rows -> {n[1]}, {n[2]} gone, {n[3]} new")
if not found:
    print("Nothing already published was edited or deleted.")

checks = git("diff", "--no-renames", "--name-status", base, "--", ".claude", ".github", "package.json",
             "eslint.config.js", "scripts/check.sh", "scripts/check-posts.py", "scripts/whatwent.py").splitlines()
if checks:
    print("\nREAD THE CODE: this PR changes what gets checked or blocked")
    for line in checks:
        print("        ", line.replace("\t", " "))
