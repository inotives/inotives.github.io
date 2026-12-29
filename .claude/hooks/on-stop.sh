#!/bin/bash
# Stop hook: Claude can't finish with uncommitted work that fails scripts/check.sh.
# Exit 2 sends Claude back with the output. It gets one retry, so a check that can't pass never loops.
input=$(cat)
cd "$CLAUDE_PROJECT_DIR" || exit 1
[ -n "$(git status --porcelain)" ] && [ -d node_modules ] || exit 0
out=$(bash scripts/check.sh 2>&1 < /dev/null) && exit 0
if printf '%s' "$input" | grep -qE '"stop_hook_active": *true'; then
  echo '{"systemMessage": "scripts/check.sh is still failing after a retry"}'
  exit 0
fi
printf 'scripts/check.sh failed:\n%s\n' "$(printf '%s' "$out" | tail -n 30)" >&2
echo "checks failed"
exit 2
