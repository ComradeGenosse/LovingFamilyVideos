# Decisions: what the owner asked for, and what came of it

This is the memory of the project. Add a dated entry after every round with the owner. All dates are 2026.

## In one paragraph

The first film was finished quickly and rejected because the face was not Prana. The turning point was to stop modelling by eye and to measure her in the photos. From then on every round went the same way: the owner names what is wrong, the model is changed, photo and model are compared through the same lens, the owner looks at stills. The film was rendered only after the owner accepted the character.

## Round by round

### 1. The first request

> Create a polished 15-second 3D animated short film featuring my corgi, using the attached photographs as character references. Recreate the dog's coat markings, proportions, ears and personality in an adorable stylized 3D character. Have the video have Prana walking out of the garage, use the referenced picture of my house and animate the garage opening and prana walking out. Use Three.js, soft cinematic lighting, expressive facial animations, detailed procedural geometry, smooth camera movements and warm colors. Include playful original music. Render preview frames, inspect them, fix visual and animation issues, then export a 1080p 30 FPS MP4 using FFmpeg. No generative video models. Keep the project editable.

*Result:* a complete film. House, music and story have stayed much the same ever since.

### 2. "Face is cursed"

> face is cursed and doesnt look like prana can you do like way more passes on the face in particular heres a ton more reference photos, try to make it look more real to match the realism of the garage

*Lesson:* the set looked real and the dog did not, which made both look worse. Dog and set need the same level of realism.

### 3. Anatomy

The owner's text in full:

> I want you to perform a significant anatomical refinement of Prana's existing 3D model. Preserve the cinematic style, environment, lighting and overall animation. Focus specifically on making the character recognizable as MY dog from the reference photographs. The current model has several anatomical issues that make her look artificial and slightly uncanny.
>
> **1. Ears — highest priority.** The current ears resemble fuzzy, solid paddles or teddy bear ears. Prana has large, broad-based, triangular corgi ears with gently rounded tips. They need actual concave inner ear cavities, defined cartilage, thin outer rims, subtle pinkish-brown interiors and smaller tufts of fur near the base. Increase their outward spread and make them more anatomically distinct from the skull.
>
> **2. Head and facial structure.** The current head is too angular, narrow through the lower face and fox-like. Give her fuller, softer cheeks, a broader cranium and a more rounded forehead. Create a more natural transition between forehead, brow, muzzle and cheeks. Her head should feel substantial and proportionate to her body.
>
> **3. Eyes.** The current eyes look like shiny black beads embedded in fur. Model actual upper and lower eyelids, subtle eye sockets, inner corners and surrounding facial musculature. Give her dark brown, slightly almond-shaped eyes with natural reflections and subtle dark pigmentation around them. Her expression should feel gentle, intelligent, affectionate and slightly inquisitive. Avoid the permanently surprised expression.
>
> **4. Muzzle, nose and mouth.** The muzzle currently looks pinched and overly geometric. Give it more width, softer contours and fuller whisker pads while retaining the length visible in her sleeping side-profile photograph. Reproduce her distinctive black nose shape and the subtle pinkish area immediately above it. Remove the exaggerated triangular black mouth, conspicuous little fangs and angular tongue. Her resting expression should have a closed mouth with a subtle natural smile, like the photograph of her sitting on the colorful cushion.
>
> **5. Neck and body proportions.** At approximately 11 seconds, her neck looks excessively long, upright and disconnected from her shoulders. Lower her head slightly into her shoulders, shorten the apparent neck and create a smoother transition into her chest. Her white chest currently resembles a large spherical bib. Distribute that volume more naturally around her neck and shoulders. Maintain her long, low-slung, sturdy corgi build. Fit the collar closer to her actual neck. It currently hangs like a necklace around her chest.
>
> **6. Fur and markings.** Reduce the overly saturated golden-orange coloring toward Prana's natural warm fawn and reddish-tan coat. Reproduce her individual white facial blaze, including its subtle asymmetry, narrowing between her eyes and widening over her muzzle. Use shorter, smoother directional fur on her face, with denser and slightly longer fur around her neck and chest. Avoid uniformly fuzzy surfaces and perfectly symmetrical markings.
>
> Before rendering the entire video again, produce a comparison sheet containing front, three-quarter and side-profile renders under neutral lighting. Include both closed-mouth and relaxed open-mouth expressions. Compare those renders directly against the supplied photographs, identify remaining discrepancies, and iterate on the actual mesh geometry, facial anatomy, materials and fur grooming. Do not attempt to conceal anatomical problems with camera angles, lighting or additional fur. The goal is a beautifully stylized, believable 3D animated version of Prana that someone who knows her would immediately recognize.
>
> Do not render the video but only present the finished updated prana so we can determine if its acceptable to move on

Shortly after, the owner sent the high-resolution portrait on the grass.

*Result:* cameras solved for twelve photos, head rebuilt from measurements. The owner: "This is a massive improvement. Preserve this version as a checkpoint." Tag `checkpoint-1`.

### 4. Photorealism and personality

> I want another refinement pass focused specifically on photorealism, biological detail and Prana's individual personality. Avoid substantial changes to the established proportions.
>
> **1. Eyes and surrounding anatomy.** Add more natural eyelid thickness, folds, tear ducts and subtle moisture along the lower eyelids. Introduce more realistic corneal reflections, iris detail and depth. Replicate the subtle darker fur coloration and directional fur patterns around Prana's eyes. Reduce the permanently worried, wide-eyed expression.
>
> **2. Facial musculature and expressions.** Develop facial deformation controls for her cheeks, brows, eyelids, lips and muzzle. Replicate her subtle, slightly asymmetrical closed-mouth smile from the colorful cushion photograph. When she opens her mouth, raise the corners naturally and deform the surrounding cheeks and lips. Correct the open-mouth side profile, where the lower jaw currently resembles a thin hinged flap. Add proper mouth corners, lip thickness, gums, subtle teeth and a more anatomically shaped tongue.
>
> **3. Fur realism.** Introduce finer variations in strand length, direction, density, clumping and pigmentation. Reproduce the distinctive fur growth patterns around her cheeks, eyebrows and ear bases. Improve the transition between white and tan fur, including individual intermingling hairs. Add subtle flyaway hairs and variations in surface roughness.
>
> **4. Ear interiors and nose.** Increase the anatomical complexity of the inner ears, including cartilage folds, recessed cavities, fine hairs and subtle skin translucency. Add realistic pebbled nose texture, natural moisture variation and softer transitions into the surrounding muzzle.
>
> **5. Animation realism.** Incorporate natural blinking, subtle eye movements, independent ear adjustments, breathing, weight shifting and secondary fur movement. Ensure facial expressions involve coordinated movement throughout the face.
>
> Render another comparison sheet. Prioritize improvements that remain visible at 1080p during normal playback.

*Result:* a new fur engine, 35 facial controls, fur that swings after a movement. Tags `refinement-2` and, after 15 more photos, `refinement-3`.

### 5. True photorealism

> Do the proprotions and do another realism pass Goal is true photorealistic realism and that you're actually looking at prana Change whatever is necessary to make it better

"Do the proportions" was the answer to a proposal: her back was longer in the standing photos than in the model. It is now 0.19 longer, in the units of the model (`BODY.longer` in `src/config.js`).

*Result:* real body proportions, light from the set itself, lens and motion blur like a real camera, coat colours measured on several photos. Tag `checkpoint-2`. The owner: "These are looking excellent."

### 6. The last details

> Preserve the current model as a checkpoint. We're getting very close, and I want to avoid losing any of the progress we've made. Please address these remaining details alongside the collar adjustment.
>
> **1. Prana's distinctive nose pigmentation.** The new overhead photographs clearly show her pink pigmentation extending upward from the black nose into the white muzzle, with irregular dark pigmentation around its edges. This is one of her most distinctive identifying features. Reproduce its actual shape, size and coloration, including the subtle surrounding freckles.
>
> **2. Exact facial and neck markings.** Study the overhead and rear photographs. Her white facial blaze widens into an irregular teardrop on her forehead before narrowing into an extremely thin white stripe that continues between her ears and connects to the white neck marking. Replicate this entire pattern, including its natural asymmetry.
>
> **3. Eyes and surrounding facial anatomy.** Her eyes still have a slightly artificial, glassy appearance. Improve the subtle eyelid contours, dark brown iris visibility, surrounding pigmentation, brow definition and directional fur growth. Preserve their current overall size and placement unless comparison renders demonstrate a discrepancy.
>
> **4. Ear interiors.** The new close-ups provide excellent references for her cartilage folds, fine inner ear hairs, subtle pink skin, thicker fur around the bases and rounded outer edges. Incorporate these details without substantially changing the current silhouette.
>
> **5. Mouth and expression.** Soften the exaggerated smile slightly. Reduce the visual prominence and brightness of the lower canine teeth, introduce natural variation in tooth coloration, and soften the perfectly defined black lip edges. Give her a more relaxed, organically asymmetrical expression.
>
> **6. Fur and body.** Use the new overhead, rear and side-profile photographs to verify her body proportions, coat density, shoulder contours and fur growth direction. Preserve the substantial white neck ruff visible in the real photographs. Introduce subtle variations in individual hair coloration and length, particularly along her back and shoulders.

*Result:* all six points, plus a redder collar. Tags `refinement-4` and `refinement-5`.

### 7. The render (23 December)

The owner asked whether the full render was a command they could run themselves, so that nobody had to wait. The project was handed over as a file to double-click, and the render was then done here after all.

*Lesson:* hand over first, polish later. Someone who asks for a thing to run wants it now, not after another round of testing.

*Result:* the film. The owner: **"yay we love it!"** Tag `film-1`.

### 8. Next

The owner wants to "build on this and make a longer scene with more dogs", in a new chat, with everything written down in a way that does not depend on one AI, "in case we switch to codex". This repository is the answer. See `next-film.md`.

### 9. Koba (23 December)

> lets work on Koba next, hes our other male corgi that has a tail and mixmatched pattern on his head. can you make a model of him similar to how you did prana?

With it came fifteen photos and a four-second video from above. `npm run check` said "as approved" before and after the work.

*Result:* Koba as a model with stills, built from Prana's code but with his own measured head, ears, markings, coat and tail (`docs/koba.md`). **Not approved yet.** Not animated.

### 10. Koba, round 2 (23 and 24 December)

*Owner:* "his face/snout is all pulled out and elongated can you fix it and make it more real loking? make a v2 pass please", "like u made him look like he has a tiny jaw lol"

*Cause:* the pillow under his chin had been measured as his jaw line, the neck filled the space behind the chin, his eyes were about a quarter too large, and Prana's mouth muscles pulled his lower jaw up behind the lips.

**Lessons.** An outline is only his where nothing touches him; where he leans on something, it is a lower limit. A second dog may share Prana's bones and fur engine, but not her habits: her muscles, her resting smile and her colours each had to be looked at again. And measure the finished, furry dog against the photo, not only the bare shape.

*Result:* new head, mouth, eyes, ears and coat (`docs/koba.md`). Prana's film: "as approved" afterwards. **Shown; not approved yet.** Not animated.

### 11. Koba, round 3: size and build (24 December)

*Owner,* with two kitchen photos and a video of both dogs: "can you use these photos as well as this video to get what you need for size and standing size? let me know if it doesnt give you wahat you need?"

They were enough. The dishwasher, the cabinet doors and the floorboards give the scale; both dogs stand on the same floor.

*Result:* one unit is 25.3 inches for both dogs. Koba stands about 14 inches at the shoulder, Prana about 12½, and the difference is all leg. His legs, chest, belly, back, paws and tail were rebuilt (`docs/koba.md`, `measure/koba/kitchen/`). Prana was not touched: "as approved" afterwards. **Approved** the same morning (tag `koba-approved`): "that looks great go aehad nad render the scene please!"

**Lessons.** Ask for one picture with both dogs on the same floor and something of known size in it; that settles more than ten portraits. Look into the hidden data of every photo and video before it goes into a public repository: this video carried the coordinates of the home. A comb of long white hair goes blotchy when it is too dense, not when it is too thin.

### 12. The scene with both dogs (24 December)

*Owner,* to the third round of stills and the question whether Koba looks right and should be animated for the suggested scene: "that looks great go aehad nad render the scene please!"

The suggestion he said yes to: 30 to 45 seconds on the same driveway. Prana trots out and waits, and Koba peeks around the garage door. He comes out wagging, and they end side by side with a head tilt.

*Result:* "Koba Comes Out", 37.5 seconds, eight shots (`docs/koba-comes-out.md`). The fur engine draws any number of dogs into one picture. The first film comes out unchanged: "as approved", no difference. He found the first version choppy and Koba's legs too thin (24 December); both were corrected ("movement and legs are way better now"). Then he sent 17 photographs of his garage and asked for it, and for both cars, to be rebuilt from them (`docs/garage.md`). The owner approved the full render on 24 December 2026 ("looks good proceed with render"); it was made on his own computer: "make the render rip my computer ... as fast as possible".

*Owner,* to the rough version: "the coba has kind of little thin stick legs and some of the animation was a little choppy and weird but I don't think it was because of the missing frames. He was kind of like wiggly when he was standing next to prana and they were facing the camera". And to the render time: "Whoa! The render's going to take 2 hours? Is it even using my CPU at like full bore". It was not: it ran on a cloud computer with two cores.

*Changed:* Koba's legs measured and made about a quarter thicker (`docs/koba.md`, round 4). The wiggle: his whole body had swayed with the wag, 16 mm to each side four times a second; now only the rump swings round the shoulders (`rear` in `pose.js`) and the chest moves less than 3 mm. Slower wag, calmer trot, slower creep round the door post. `Render Koba.cmd` renders the scene on the owner's own PC with a double-click.

**Lessons.** From the front one does not see the tail, so a wag that moves the whole dog looks like a fault. Measure how far each part of a dog moves, not only how it looks in stills. Say at once on which computer a render runs, and offer the owner's own if it is faster. Write the acting as directions in beats, one list per dog, and let a small program turn them into poses; then two dogs can answer each other to the tenth of a second. Draw the whole scene small and thinly furred before judging a single picture: most corrections were about framing and timing, not about the dogs. Three renders side by side do not fit into 8 GB of memory; two do.

## Choices worth knowing

| Choice | Why |
|---|---|
| Shapes as formulas, not a modelled mesh | the owner asked for procedural geometry; and each measurement can be corrected on its own |
| An own fur engine on the processor (C compiled to WebAssembly) | the look needs single hairs with their own shadows; the frames had to be drawn on a computer without a graphics card and come out alike everywhere |
| Everything is a function of time | any frame can be drawn alone, so renders can stop, carry on and run side by side |
| Music at 128 beats per minute | eight bars are exactly 15 seconds, so cuts, steps and tilts land on beats |
| The photos are measured, but not used as textures | only colours, directions and borders were read off them, so she can be lit in any light and moved freely |

## Nara

- 26 December 2026: her look is approved ("yeah its soft enough this works"), and so is the idea for her scene ("yeah go ahead and do that"). Rough version first, with three soundtracks to choose from.
- 26 December 2026, after the rough version: "the cello is nara, i dont like the howl tho its too mechanical lets just remove that from the scene entirely". Done; the three jaw snaps stay.

## Golden Hour, the game

- 26 December 2026. *Owner:* "I want to make a three.js game using prana Nara and koba. Let's keep it extremely simple for right now just make a camera we can move around for first prototype", with "absolutely insane visual fidelity", 1440p at 60 frames a second, and "Preserve the exact identities, proportions, markings and personalities of Prana, Koba and Nara." On how to try it on his computer: "just push it to our existin grepo?"
- *Result:* branch `game`, folder `game/`, `game/README.md`. The dogs are the approved ones, read out of the film project. The films were not touched.
- 26 December 2026, while the trees were being worked on: "bruh dont worry about the environment too much lol". So the dogs and the camera come first; new bark for the trees was dropped.
- 26 December 2026: the prototype is approved: "its great!". That state is commit `c984496b4ee32a19a8ec21d672145e1859b37614` on branch `game`; `game/scripts/push.sh` refuses to replace it.
- 26 December 2026, what comes next: "I think we have the bones for us to be able to make a simple collector style game in the vein of banjo kazooie", "with each dog having a special movement ability or power up that lets you travel to different parts of the game metroidvania style". The powers, places and fighting were settled over four messages and are written down in `game/design/`. In the owner's words: "zoomies is simply just a dash", "until you get charge those "breakable" walls are unbreakable", "like most metroidvanias the initial areas exploration should be pretty limited", "fetch is the one" (instead of puppy eyes), and "can we get silksong level platforming in a 3d game".
- 26 December 2026: "Yeah lets go for the first build, mostly play with controller (steam controller)". *Result:* the block room (`game/README.md`): Prana and Koba can be played, with sliders for every number. Not yet approved; how it feels is to be tuned with him.

- 26 December 2026, after the first build: "I love where this is heading." The game becomes a "proper 3D collectathon Metroidvania with a ridiculous story, surprisingly challenging platforming, and an interconnected world filled with secrets", working title CORGI CHAOS: story, map, seven regions, bosses, collectibles and a first level. Of three directions he chose C, a mixture that starts in the real driveway and gets more fantastical the further one goes. New: "you should only play as one dog at a time, starting with prana and then unlocking the other dogs as you progress. then if you switch dogs the dog disappears in like a magic effect" (spelling corrected). This replaces the earlier idea that the other two follow; the first build still shows it the old way. He asked for all of it "in like a written storage like md files for different topics": `game/design/`.

- 26 December 2026, a new story: "i want to redo the story", "i like the idea of combining 3 and 5", "the idea of something mystical/magical changing/transforming them and also the idea of some ancient prophecy looking for 3 wolves and it being them instead" (spelling corrected). It replaces ROVER and the Great Cleanening, which stay in `game/design/archive/`. The new one is `game/design/story.md`; what goes beyond his words is marked there as a proposal.

- 26 December 2026, the opening and the villain: the game is called "Working title" for now. It begins on "an ordinary DAY at my house, dogs are playing peacefully outside", then a star falls that is "the opposite, a black star, like a black hole star almost", "soft looking, no eyes of course", with "a black hole event horizon light distortion effect around it". The dogs stick their noses into the crater together, seen from close to the ground. Villain, star and ancient emptiness are one and called "The Nadir". He also wants "a really cool like teleportation/transformation/change character special effect" used there. Written down in `game/design/opening.md`, `signature-effect.md` and `story.md`; not built yet. He sent a picture of a well-known game character only for the soft shape; it is not in this repository, and the star is to be a shape of our own.

- 26 and 27 December 2026, the signature effect: "Lets build the effect next, what do you need to research in order to make it look cool as fuck and real. do that and make it look like sick as fuck" (spelling corrected). *Result:* changing dogs in the block room plays it, and only one dog is there at a time, as he had asked before; G or the cross up shows the great version for the opening. Read up for it: how light bends around a black hole, how the makers of Returnal fly their particles as strands, how long such effects should last, and the rule for people sensitive to flashes. What he said about it is in the next entry. Not tested: a real controller, any other graphics card, the starter on Windows, and how it sounds in the game.

- 27 December 2026, the signature effect after he had tried it and taken photographs in it: "dogs look kinda weird when theyre mid transformation", "the "Great" version is almost better", and "i wonder would it maybe be better for it to kinda disappear in like a signature black sorta boop?" To the proposal that followed: "yeah lets do that, write a plan for updating the effect so that the next agent can implement it." *Result:* `game/design/signature-effect-plan.md`. At that point it was a plan.
- 27 December 2026, “Go ahead with Stage A. Show me the stills and short clip, then wait for my OK before starting Stage B.” Built the one-second switch for Prana and Koba. The star covers a whole coat, a separate swirl of fur falls into the dot, then the next dog pops out. 
- 27 December 2026, after playing Stage A: "yeah that looks way better". On whether the opening drops all three dogs together or throws Nara and Koba far away so that Prana wakes alone: "flung away". Stage B has not been started.

**27 December 2026, the game design after the new story.** The owner asked to replace what is out of date and to be asked about open points first. His answers: the story ideas he had not agreed to move to their own file, `game/design/proposed.md` (with them the line about the statues, which was from his own draft); enemies are both woken household things and, later, creatures of the Nadir; the past, then the Nadir, replaces the robot factory; Koba lands in the garage and Nara in a floating meadow.

**27 December 2026, the game has its own repository.** "can we move just the game to its own github?" It is at https://github.com/ComradeGenosse/WorkingTitleCorgiGame, with its history; decisions about it are written down there from now on.

## What is still not perfect

- Seen from behind, the comparison with the nape photo is only approximate, because her ears stood differently.
- The chin is slightly brighter than in the grass portrait.
- The coat colour is a middle tone. The photos disagree with each other because of their light.
- She can stand, trot straight ahead, look around, tilt her head, sniff, pant, bark, smile, blink and wag. **She cannot sit, lie down, run, turn a corner or climb a step.** None of that was ever built or tested.
- Drawing the film on Windows was never tested to the end. The starter, the installation and the downloads worked in a Windows emulator; drawing frames did not work there and was tested only on Linux. The part of the starter that fetches Node.js itself has never been run.
