# Presentation: the logo story

A moving 3D page for the pitch. It starts with the InnValley logo, turns into a timeline with START at 2026, shows two possible futures inside the two triangles of World Direct, and ends with the World Direct logo.

**Open it:** double-click `index.html` (Chrome or Edge, no internet needed). Full screen: `F`.

| Key | What it does |
|---|---|
| Right arrow, space, Enter or click | on to the next stop (press again to hurry) |
| Left arrow | one stop back |
| 1 to 9, 0 | jump to a stop |
| Home | start again |
| N | hide or show the small "stand-in" note inside the triangles |

## What happens

| Stop | Picture |
|---|---|
| 1 | InnValley logo |
| 2 | The letters fall into a small timeline, the angle brackets point in both directions |
| 3 | The START logo points at today, 2026 |
| 4 | The line runs to 2036, the first World Direct triangle points at it |
| 5 | Inside the first triangle: a scam call **without** our solution |
| 6 | Back out and back to START, 2026. The first future turns grey |
| 7 | A second line runs to 2036 and the second triangle |
| 8 | Inside the second triangle: the same call, **paused** before it is picked up |
| 9 | Out again, both triangles visible, the first one grey |
| 0 | Everything moves to the middle and becomes the World Direct logo |

The moves alone take about 30 seconds. Both scenes inside the triangles are stand-ins (5 and 3 seconds).

## Open parts, free to take

1. **Script for triangle 1:** what happens in the call without our solution. Who calls, what do they say, what is lost? Write it as short steps with seconds, 15 to 20 seconds in total.
2. **Script for triangle 2:** starts with exactly the same call and stops before the pick-up. What does the speaker say while it is paused, and where does the live demo start?
3. **Words for the speaker:** 3 minutes in total, one or two sentences per stop.
4. **Demo:** see part 4 of [docs/architecture.md](../docs/architecture.md). It can start right at stop 8 or after the World Direct logo.

Please write the scripts as text files in this folder (`script_triangle_1.md`, `script_triangle_2.md`, `speech.md`). Numbers and cases with sources are in [facts.md](facts.md).

## Files

| File | What is in it |
|---|---|
| `story.js` | Everything that moves outside the triangles. The list `BEATS` at the top holds all times in seconds |
| `inside.js` | The two scenes inside the triangles. This is the file to change when the scripts are there |
| `orb.js` | The glowing moving background and its colours (`LOOKS`) |
| `player.js` | Keys and film export |
| `shapes.js`, `sprites.js` | Exact logo shapes, pixel figures |
| `film.py` | Makes pictures or an mp4: `python film.py out --at 6.1,10.6` or `python film.py out --ffmpeg ffmpeg` |

Colours are World Direct's own: `#6EA1CF`, `#006EAD`, `#003A5D`, green `#AFCA0B`. Their font is Titillium Web. Green is only used for the answer button, because that button becomes the green dot in their logo.

`three.min.js` is three.js (MIT licence). Titillium Web is under the SIL Open Font License, see `fonts/OFL.txt`. The logos belong to InnValley, START Innsbruck and World Direct.
