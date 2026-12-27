# The dogs

One starts as Prana and unlocks Koba, then Nara. **Only one dog is in the world at a time.** Switching makes the current dog vanish in a magic effect and the next one appear in her place.

| | Prana | Koba | Nara |
|---|---|---|---|
| **Identity** | Speed | Strength | Agility |
| Movement 1 (Crouch) | Belly Slide | Spring Tail | Static Cling |
| Movement 2 (Rush) | Zoomies | Charge | Glide |
| Advanced | Air Dash | Enhanced Spring | Sustained Glide |
| Special | Fetch | Power Wag | Soak & Shake |
| Basic attack | Rapid nips | Headbutt | Fluffy spin |
| Specialty | Precision | Destruction | Exploration |

The words in brackets are the shared button, see [controls-and-feel.md](controls-and-feel.md). Which power comes when: [progression.md](progression.md).

## Prana

- **Belly Slide:** crouches and crawls through low gaps; pressed while running, she slides on her belly.
- **Zoomies:** simply a dash, for timing and for anything that crushes. **Air Dash:** the same in the air.
- **Fetch:** catches something in the air and flings it back. Her long-range attack, and the only way to hit far switches, with a shot an enemy has fired. She carries keys, too. Whatever fires the shot always comes back, so nobody gets stuck.
- At the very start she can only run, jump and nip.

## Koba

- **Charge:** breaks cracked walls. Until he has it, nothing breaks them.
- **Spring Tail:** coils his tail and jumps twice as high. **Enhanced Spring:** *Proposal:* three times as high if he first drops from a height onto his tail.
- **Power Wag:** a gust that pushes enemies back, spins fans and drives machines. *Changed by playing one dog at a time:* it was also meant to lift Nara. *Proposal:* the gust hangs in the air for some seconds, long enough to switch to her and ride it.

## Nara

- **Glide:** slow fall; updrafts carry her. **Sustained Glide:** *Proposal:* she keeps her height for a few seconds first.
- **Static Cling:** charges up on carpet, then sticks to walls and climbs.
- **Soak & Shake:** soaks up water, carries it, shakes it out: grows vines, puts out fires, shorts or starts machines.

## Switching dogs

This is the signature of the game. A golden bone on a seemingly impossible rooftop:

1. Spring into the air as Koba.
2. Switch to Nara and glide across a ravine.
3. Catch an updraft.
4. Switch to Prana and air dash through a closing gate.
5. Belly-slide into a secret room.

**The rule: switching never gives back an ability used in the air.** Otherwise one could fly past the whole game.

**Proposal, in detail:**

- One air dash and one glide per flight, counted for all dogs together. The ground, a stomp on an enemy, a wall held with Static Cling, or an updraft (glide only) give them back.
- Spring Tail starts only from the ground.
- Place, speed and direction carry over. The controls never wait for the effect.
- Where the next dog does not fit (Koba in a low gap), switching is refused with a small sound.
- What it looks like: [signature-effect.md](signature-effect.md).

**Built** in the block room for Prana and Koba: one dog at a time, the change in mid-air, and the refusal in low places. The air dash stays spent. The next dog takes the controls immediately, even though the world slows to 35% speed and the switch takes a second. Press again before the pop to change who appears. A press just after it waits until the new dog has had 0.15 s to spring out. Both timings scale with the duration slider.
