# Working as a team: one lead, several helpers at the same time

Since 24 December 2026 the owner wants the work split: "transition this project into a parallel multi-agent workflow ... act as the lead orchestrator and delegate independent workstreams to subagents that operate concurrently ... subagents for the modeling work for Nara and the audio work and then for overall QC". This page is how that is done. It does not depend on one AI: a helper can be a subagent, a second chat, or a person.

## Who does what

| Helper | Owns these files, and only these | Hands over |
|---|---|---|
| **Lead** | `docs/`, `config.js` and `dog.js` of a new dog, merging, everything shared | the plan, the merged dog, the message to the owner |
| **Head** | `src/dogs/<dog>/` `head.js`, `form.js`, `markings.js`, `face.js`, `eyes.js`, `nose.js`, `mouth.js`; in `coat.js` the parts between `[HEAD` and `HEAD]`; `measure/<dog>/`; `scripts/<dog>heads.mjs` | cameras of the photographs, the shape of the head, the markings of the face |
| **Coat** | `native/fur.c`, `src/furwasm.js`, `src/fur.js`, `src/dress.js` (additions only); in `src/dogs/<dog>/` the rest of `coat.js`, `long.js`, `follow.js` | hair: how it grows, hangs, swings, its colours on the body |
| **Body** | `src/dogs/<dog>/` `body.js`, `frame.js`, `skinning.js`, `pose.js`, `claws.js` | the build under the coat, size beside the other dogs, poses |
| **Audio** | `scripts/<dog>_*.py`, `scripts/instruments.py` (additions only), `audio/<dog>/` | the dog's instrument, tune and noises, as samples to listen to |
| **Stage** | `src/trio/`, `scripts/trio*.mjs`, `scripts/<dog>cards.py`, `photos/<dog>/`, `scripts/guard.mjs` | the set with all dogs, the sheets for the owner, the check that nothing approved has changed |
| **Quality** | nothing. Reads, measures, looks, reports | a list of faults, worst first. Never someone who built the thing |

## Rules for every helper

1. Read `AGENTS.md` first. The owner's rules there come before anything here.
2. **Work in your own worktree on your own branch**, touch only your files. If you need a change in somebody else's file, write it down for the lead.
3. **Prana and Koba are approved.** Shared files get additions that do nothing unless a dog asks for them. `node scripts/guard.mjs` must find no difference.
4. **Commit after every step that is better than the one before**, with a sentence that says what is different to the eye. A helper can be interrupted at any time; what is committed is safe. Never push.
5. **The computer is shared.** Everything heavy goes through the queue: `slot 1 node scripts/dogs.mjs nara`, `slot 1 node scripts/narasheet.mjs '^front$' 'fur=0.35'`, `slot 2` for pictures with two or three dogs or at film size. Two places in all. Draw small and thin while searching, full only to judge.
6. **Look at every picture you make, beside the photograph.** Say what is wrong before you say what is good.
7. Hand over: what is different to the eye, which pictures show it, how to make them again, what is still wrong, what was not tested.

## Gates

Nothing goes to the owner before the quality helpers have looked at it. No dog is animated before the owner has said yes to its stills; no full render before the rough version of the scene. Sound is shown the same way: samples first.
