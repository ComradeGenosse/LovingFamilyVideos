#!/bin/bash
# build and push the current state to the game branch (one work-in-progress commit that is replaced each time), print the commit
cd "$(dirname "$0")/.." && node scripts/build.mjs && cd .. && old=$(git rev-parse HEAD) && git add -A game 'Play Golden Hour.cmd' docs AGENTS.md README.md && git commit -q --amend -m "${1:-Game: a meadow at golden hour with Prana, Koba and Nara, drawn live with three.js and WebGPU (work in progress)}" && git push -q --force-with-lease=game:$old origin game 2>&1 | grep -v "^remote" | tail -2; git rev-parse HEAD
