#!/bin/bash
# build, draw one picture, show only what matters:  scripts/try.sh out.png 'query'
cd "$(dirname "$0")/.." && node scripts/build.mjs --dev >/tmp/build.log 2>&1 || { cat /tmp/build.log | head -40; exit 1; }
LOG=6000 timeout ${T:-900} node scripts/shot.mjs "$1" "$2" > /tmp/shot.log 2>&1; grep -E "error: |^/tmp|FAILED|first picture|TypeError|ReferenceError|TSL:" -A2 /tmp/shot.log | grep -v "^--\|While\|^$" | cut -c1-420 | awk '!s[$0]++' | head -${N:-24}
