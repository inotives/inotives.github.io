#!/bin/bash
# Checks that must pass before a PR. Run by pr-check.yml and the Stop hook in .claude/hooks/.
# BASE is the ref to compare posts with; the default is where this branch left master.
cd "$(dirname "$0")/.." || exit 1
base="${BASE:-$(git merge-base origin/master HEAD)}"
failed=()
npm run lint --silent || failed+=(lint)
npm run build --silent -- --logLevel warn || failed+=(build)
python3 scripts/check-posts.py "$base" || failed+=(posts)
if [ ${#failed[@]} -gt 0 ]; then echo "failed: ${failed[*]}"; exit 1; fi
echo "all checks passed"
