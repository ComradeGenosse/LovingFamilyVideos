#!/bin/bash
# build and push the current state to the game branch, print the commit:  scripts/push.sh "what is different to the eye"
# AMEND=1 replaces the last commit instead of adding one; only for unfinished work of one's own. States the owner has approved are never replaced.
cd "$(dirname "$0")/.." && node scripts/build.mjs && cd .. && old=$(git rev-parse HEAD) && git add -A game 'Play Golden Hour.cmd' docs AGENTS.md README.md || exit 1
APPROVED="c984496b4ee32a19a8ec21d672145e1859b37614"   # Golden Hour, "its great!", 26 December 2026
if [ -n "$AMEND" ]; then case " $APPROVED " in *" $old "*) echo "this state is approved: commit on top of it"; exit 1;; esac; git commit -q --amend -m "${1:-$(git log -1 --format=%B)}"; else git commit -q -m "${1:?say what is different}"; fi
git push -q --force-with-lease=game:$old origin game 2>&1 | grep -v "^remote" | tail -2; git rev-parse HEAD
