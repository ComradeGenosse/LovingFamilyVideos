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
`python3 scripts/nara_music.py` makes the five samples in `audio/nara/` (WAV, M4A, MP3; only the MP3 files are in the repository). `python3 scripts/nara_check.py` measures tuning, note starts, loudness, bands, every interval, and draws `out/nara_sound/*.png`.
Measured on 25 December 2026: all samples -15.0 LUFS, peaks below -3.5 dB; held notes within 7 cents; note starts within 15 ms (one 17 ms); no clipping; files start and end at zero; made twice, the files are identical. `audio/scene.wav` and `audio/soundtrack.wav` still come out the same to the last bit.

## Open
Nobody who made this could hear it. Next, after the owner's choice: her tune in the real scene, noises timed to her paws and her hair, one mix with the picture.
