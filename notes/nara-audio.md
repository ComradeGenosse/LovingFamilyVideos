# Working log: Nara's sound (helper "nara-audio")

## What the owner's video tells about her
- She throws her head right back and snaps at the air: seven short, dry noises between 2.7 and 6 s, 20 to 160 ms long, broad band with humps at 1 to 2 kHz and at 4.2 kHz, no pitch. Her mouth is widest open 40 to 70 ms before each noise and shuts with it, so they are very probably her jaws and tongue.
- They come evenly, one every 0.55 s. A beat of our music is 0.47 s: she snaps almost on our beat.
- It does not tell how she barks, howls or whines. Her "arooo" is invented. Nothing of the recording is in the project.

## Her tune (F major, 128 beats a minute, eight bars, half as fast as the others)
Beat, note, length in beats: 0 C4 3 · 3 A3 1 | 4 D4 3 · 7 Bb3 1 | 8 F4 2 · 10 E4 D4 C4 ⅔ each | 12 A3 2 · 14 G3 2 | 16 C4 3 · 19 A3 1 | 20 D4 3 · 23 Bb3 1 | 24 slide from C4 up to C5, wobble, droop to A4, 3 | 27, 28, 29 C4 snapped | 30 F4.
- "Naaa-ra": a long note and a short one a third lower, the way a name is called. Each time the next leap is wider (a fourth, a fifth), and the third time, instead of F4, her head flies back: an octave and "arooo". Then snap, snap, snap on three even beats, as in the video, and an innocent last note.
- With all three dogs at once she plays an octave lower: Nara A2 to F3, Koba A3 to Bb4, Prana C5 to F6. No minor second, no tritone with her. The only rub against her is a major seventh for a quarter of a beat (F3 under Prana's passing E6, three octaves away). Koba E4 under Prana F5 on beat 2 was already so in "Koba Comes Out".

## Instruments (end of scripts/instruments.py)
- `cello`: one string under a bow, worked out as two waves with real friction, then the body of a cello (first resonances where measured cellos have them), then the open strings that hum along. `harp` for her hair, `snap` for her jaws. To choose from: `horn`, `mute` (muted trumpet with a hand in front of it).
- A bowed string is moody: the same phrase starts cleanly or scratchily depending on tiny accidents of the hand. So every phrase has a take (`seed`), and after any change of notes or timing the takes must be checked again: the string has to slip once per period within about 20 ms of the beat. Low first notes are the difficult ones.
- Noises: `arooo`, `buff` (sweet boof), `pad`, `swish`, `jaw`.

## Make and check
`python3 scripts/nara_music.py` makes the five samples in `audio/nara/` (WAV, M4A, MP3; only the MP3 files are in the repository). `python3 scripts/nara_check.py` measures tuning, note starts, loudness, bands, every interval, the bass (does each note belong to its chord, does it stand in a voice's way), and draws `out/nara_sound/*.png`.
Measured on 26 December 2026: all samples -15.0 LUFS, peaks below -3.5 dB; held notes within 7 cents; note starts within 15 ms (one 17 ms); no clipping; files start and end at zero; made twice, the files are identical. `audio/scene.wav` and `audio/soundtrack.wav` still come out the same to the last bit.

## Repaired on 26 December 2026
An independent checker measured the first version of the five samples and found the faults below. All are repaired and measured again; numbers are before → after.
- **A wrong bass note.** The second bass note of a chord was always a fifth above the first. Over E, the third of C, that is B, a half tone under every C, and it was 2 to 13 dB louder than her own note. Now it is G (`FIFTH`); what is left at that pitch lies 29 dB or more under her. The check script now looks at the bass: tried on the old samples it finds all six places, and the two below.
- **Her A2 on the bass G2** when all three play (samples 3 and 4): bass C there.
- **The howl of the cello scratched.** The bow pressed half as hard again up there; now a fifth lighter. Tone above noise 12 → 28 dB (sample 1) and 30 dB (sample 3).
- **An octave slip of 25 to 40 ms before the howl**, in all three instruments: the howl now sets its pitch instead of adding to the note before it. The cello does so at the change of the bow.
- **The droop was hardly heard:** 1.6 → 3.0 half tones, as written. It sinks between .55 and .88 of the howl, the fade takes .3 s, and the string rings out on the low note.
- **Copies.** The three snaps differ in the smack, in where and how hard the finger pulls, in loudness and by a few cents (likeness .97 → .26 to .65). The second boof is lower, shorter and softer than the first (.98 → .10). Two approved boofs: .84.
- **Paws nobody could hear.** They have a slap from 400 to 2000 Hz now and half the thud: half of their energy lies below 1114 Hz (before: 153 Hz; the approved paw: 1150 Hz). In sample 4 they are louder too: 7 to 15 dB under everything else between 700 and 2800 Hz (before: 21 to 28).
- **F4 at 8.44 s of sample 4 scraped** for 59 ms: take 103 instead of 12, the best of 240, speaks after 9 ms.

Left as it is: the bass E under Prana's F5 on beat 2 (a half tone, three octaves apart) comes from the approved films. The check script goes on naming it.

## Open
Nobody who made this could hear it. Next, after the owner's choice: her tune in the real scene, noises timed to her paws and her hair, one mix with the picture.
