#!/usr/bin/env bash
# Runs the pre-push gates BEFORE `git push` opens its connection to GitHub.
# Ported from Fixxly-website's .githooks/verified-push.sh.
#
# WHY: git connects to the remote first and only then runs the pre-push hook.
# The gates take minutes, the SSH session sits idle the whole time, and GitHub
# drops it: "Connection to github.com closed by remote host" — after every
# gate has passed.
#
# HOW:
#   pnpm prepush      gates the clean checkout, then stamps HEAD's tree hash
#                     in <git-dir>/verified-tree.
#   git push ...      the hook skips the gates when every commit being pushed
#                     has exactly that tree, i.e. the identical code already
#                     passed. Anything else runs the full gates as before.
#
# The stamp is keyed on the tree, not the commit, so amending only a message
# keeps it valid, and any change to a file invalidates it. It lives in the git
# dir, so it is per-clone and never committed.
set -uo pipefail

MODE="${1:-run}"
ROOT="$(git rev-parse --show-toplevel)" || exit 1
cd "$ROOT" || exit 1
STAMP="$(git rev-parse --absolute-git-dir)/verified-tree"

# `pnpm verify` minus its `test:run`: test-gate runs the same full suite, and
# running it twice doubles the push time. Same order as verify, fastest-failing
# first. If you add a step to verify (or to ci.yml), add it here too.
gates() { # stdin is passed through to test-gate, which needs the push refs
  pnpm typecheck </dev/null && pnpm lint </dev/null &&
    .githooks/test-gate.sh pre-push &&
    pnpm build </dev/null && pnpm check:budgets </dev/null
}

if [ "$MODE" = run ]; then
  rm -f "$STAMP"
  if [ -n "$(git status --porcelain --untracked-files=normal -- . ':!.test-gate.local.conf')" ]; then
    echo "verified-push: working tree is not clean; commit or stash first so the gates test what you push." >&2
    exit 1
  fi
  TREE="$(git rev-parse 'HEAD^{tree}')" || exit 1
  gates </dev/null || exit 1
  # The gates take minutes; refuse to stamp if HEAD moved meanwhile.
  [ "$(git rev-parse 'HEAD^{tree}')" = "$TREE" ] || { echo "verified-push: HEAD changed during the gates; not stamping." >&2; exit 1; }
  echo "$TREE" >"$STAMP"
  echo "verified-push: tree $TREE verified. Now: git push origin $(git branch --show-current)"
  exit 0
fi

[ "$MODE" = hook ] || { echo "usage: verified-push.sh [run|hook]" >&2; exit 2; }

# pre-push stdin: <local ref> <local sha> <remote ref> <remote sha>
REFS="$(cat)"
VERIFIED=""; [ -f "$STAMP" ] && VERIFIED="$(cat "$STAMP")"
PUSHING=0; MATCH=1
while read -r _lref lsha _rref _rsha; do
  [ -n "${lsha:-}" ] || continue
  case "$lsha" in *[!0]*) ;; *) continue ;; esac   # branch delete
  PUSHING=1
  [ -n "$VERIFIED" ] && [ "$(git rev-parse -q --verify "$lsha^{tree}")" = "$VERIFIED" ] || MATCH=0
done <<<"$REFS"

# git still runs this hook when the remote is already up to date, with no refs
# on stdin. Nothing is being sent, so there is nothing to gate.
if [ "$PUSHING" -eq 0 ]; then
  echo "verified-push: no commits to send (up to date or delete only); skipping."
  exit 0
fi

if [ "$MATCH" -eq 1 ]; then
  echo "verified-push: tree $VERIFIED already passed the gates (pnpm prepush); skipping."
  exit 0
fi

echo "verified-push: no matching stamp; running the full gates now."
echo "verified-push: tip: run 'pnpm prepush' before pushing, so the connection to GitHub does not sit idle and drop."
printf '%s\n' "$REFS" | gates
