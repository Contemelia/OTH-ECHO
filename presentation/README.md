# Presentation: the logo story

A moving 3D page for the pitch. It starts with the InnValley logo, turns into a timeline with START at 2026, shows two possible futures inside the two triangles of World Direct, and ends with the World Direct logo.

**Open it:** double-click `index.html` (Chrome or Edge, no internet needed). Full screen: `F`.

| Key | What it does |
|---|---|
| Right arrow, space, Enter or click | on to the next stop. A double press counts once; a press later than 0.7 s finishes the move quickly |
| Left arrow | one stop back |
| 1 to 9, 0 | jump to a stop |
| Home | start again |
| N | show or hide the small "stand-in" note inside the triangles (hidden at the start) |

## On stage

- Copy the whole `presentation` folder to the pitch laptop and go through the story once. Close other heavy programs.
- The page has no sound yet.
- If the live demo runs in between: open the page and the demo in two separate Chrome windows, press F11 in each, and change with Alt+Tab. Full screen with `F` ends when another tab comes to the front.
- The page waits at every stop as long as you want. If something goes wrong, a number key brings you back to the right stop.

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

The moves alone take about 30 seconds, the two scenes inside the triangles 5 and 3 seconds. Both scenes are stand-ins until the scripts are built in.

The split at stop 7 exists in two versions. `CURVED` near the top of `story.js` switches between two straight lines (`false`) and two soft curves (`true`). Both start at START, 2026. With `SPLIT` the two curves can run together for a while first, for example `2 * YEAR`.

## What is still open

Who does what is on the task board, [TASKS.md](../TASKS.md). The scripts for the two triangles are in [script_triangle_1.md](script_triangle_1.md) and [script_triangle_2.md](script_triangle_2.md), numbers and cases with sources in [facts.md](facts.md), and the live demo in [poc](../poc/README.md). The demo can start at stop 8, while the call is paused.

## How to change the scenes inside the triangles

`inside.js` gives the story two scenes, `without` and `with`. Each one has a `length` in seconds and a function `update(t, live, frozen)`:

- `t` is the time in the scene. It runs from about -2 (the phone already rings while we fly in) to `length`.
- `live` is the same clock, but it keeps running while the story waits at the stop. Use it for breathing, blinking and the call time.
- `frozen` goes from 0 to 1 at the pause (only in `with`).
- It returns `phase`, 0 to 1: where the light behind is in its ring. 0 = no ring.

If a scene gets longer, change its seconds in `BEATS` at the top of `story.js` too (`scene1`, `scene2`). Everything after it moves along. The light behind the first scene turns red between second 2.5 and 3.6, because she picks up at 2.6; that is the line with `L.danger` in `story.js`.

## Files

| File | What is in it |
|---|---|
| `story.js` | Everything that moves outside the triangles. The list `BEATS` at the top holds all times in seconds |
| `inside.js` | The two scenes inside the triangles. This is the file to change when the scripts are there |
| `orb.js` | The glowing moving background and its colours (`LOOKS`) |
| `player.js` | Keys and film export |
| `shapes.js`, `sprites.js` | Exact logo shapes, pixel figures |
| `film.py` | Makes pictures or an mp4: `python film.py out --at 6.1,10.6` or `python film.py out --ffmpeg ffmpeg`. Needs Windows, Chrome and Python 3.10 or newer. The folder `out` is not pushed |

Colours are World Direct's own: `#6EA1CF`, `#006EAD`, `#003A5D`, green `#AFCA0B`. Their font is Titillium Web. Green is only used for the answer button, because that button becomes the green dot in their logo.

`three.min.js` is three.js (MIT licence). Titillium Web is under the SIL Open Font License, see `fonts/OFL.txt`. The logos belong to InnValley, START Innsbruck and World Direct.
