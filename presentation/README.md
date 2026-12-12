# Presentation: the logo story

A moving 3D page for the pitch, in the look of pixel art: a night over Innsbruck's mountains that becomes morning at the end. Our name OTH-ECHO, written like the InnValley logo, turns into a timeline with START at 2026. The line runs to 2036, where a scam call happens inside the first World Direct triangle. Then it goes back to today, into the past with three news reports, and on to a second 2036 with Guardian. Both triangles merge into the World Direct logo, and the logo becomes our agent.

**Open it:** double-click `guardian_story.html` in Chrome or Edge. Everything is inside this one file, so it needs no other file and no internet. Full screen: `F`.

`index.html` shows the same page from the single source files. After every change to them, run `python one_file.py`, which writes `guardian_story.html` again.

| Key | What it does |
|---|---|
| Right arrow, space, Enter or click | on to the next stop. A double press counts once; a press later than 0.3 s finishes the move quickly |
| Left arrow, Backspace | back, always silent. A conversation stops at once, and the story waits just before it; the next key plays it again from the beginning |
| 1 to 9, 0 | jump to stop 1 to 10. With Shift: stop 11 to 20. A stop with a conversation plays it from the beginning. End goes to the last stop |
| R | play this stop again |
| M | sound on and off |
| H | list of all keys. Moving the mouse shows a control bar for two seconds |
| Home, End | first stop, last stop |

## On stage

- What to say at every stop: [speech.md](speech.md), as a PDF with pictures [pitch_script.pdf](pitch_script.pdf). One speaker, 2:46 at a normal pace.
- Copy `guardian_story.html` to the pitch laptop and go through the story once. Close other heavy programs.
- The page plays the call at stops 5, 13 and 15 to 18. Turn the sound of the laptop up and try it on the loudspeakers of the hall. All voices run at their normal speed. The phone rings with the same tune in both triangles. The next key press stops the voices, the back key stops them too.
- If the live demo runs in between: open the page and the demo in two separate Chrome windows, press F11 in each, and change with Alt+Tab. Full screen with `F` ends when another tab comes to the front.
- The page waits at every stop as long as you want. If something goes wrong, a number key brings you back to the right stop.

## What happens

| Stop | Picture | Story time |
|---|---|---|
| 1 | `<OTH>` `<\ECHO>` in the look of the InnValley logo | 0.8 |
| 2 | The name folds flat into a small timeline, the angle brackets point in both directions | 2.0 |
| 3 | The START logo points at today, 2026 | 3.4 |
| 4 | The line runs to 2036, the first World Direct triangle points at it | 5.7 |
| 5 | Inside the first triangle: a living room, a scam call **without** Guardian. The phone rings with our ringtone and she takes the call. The scammer speaks as Lukas, Maria believes him ("Oh God, Lukas! What do I do?"), the courier picks up the cash. The notes fly to the scammer: − €20,000. The call takes 10 seconds | 22.1 |
| 6 | Back out and back to START, 2026. The first future turns grey | 24.3 |
| 7, 8, 9 | Into the past, three news reports: Kufstein (October 2026), Innsbruck (November 2025), Austria 2025 in numbers | 26.7, 28.6, 30.5 |
| 10 | Today again | 32.9 |
| 11 | A second line runs to another 2036 and the second triangle | 35.1 |
| 12 | Inside the second triangle: the same call with the same ringtone, **paused** before it is picked up | 39.3 |
| 13 | She picks up and hears "Oma, it's Lukas!". Guardian jumps out of the phone, lands on his first words and opens a shield over her | 43.2 |
| 14 | The camera leaves the house backwards through the window. She is still on the phone in the window, and the flowchart builds up next to the house, all signs dark, confidence 0 | 46.6 |
| 15 | Step 1, who is calling: "Oma, it's Lukas!" The number is fake, the voice is cloned, he says he is family. Confidence 44 percent | 49.6 |
| 16 | Step 2, what he says: "I crashed the car. I need twenty thousand euros bail, today!" Accident and money light up. Confidence 82 percent, still below the limit of 85 | 53.9 |
| 17 | Step 3, sure enough: "A courier picks up the cash." Confidence 99 percent, Guardian takes over | 56.3 |
| 18 | Step 4: he tells Maria that it is a scam and talks to the scammer as Maria, saves the evidence (recording, grey Skoda) and alerts police, bank and family | 63.8 |
| 19 | Out again, both triangles visible, the first one grey | 64.9 |
| 20 | The triangles and the green dot move into one place, then open to the right and become the World Direct logo | 68.0 |
| 21 | The parts of the logo become the agent: the W is the body, the D the head, the green dot the light at its ear | 69.5 |
| 22 | The letters of his name turn into the parts of the flowchart and fly into his heart. From there his light goes to the houses of a valley, every house gets a shield, and scam calls break at the shields | 76.2 |
| 23 | Light rises from the houses and from his heart and forms THANK YOU in the sky | 78.9 |

All moves together take 79 seconds, the call parts about 40 of them. At stops 14 to 17 the call waits, so every step can be explained.

The split on the way to stop 11 can be shown in two ways. `CURVED` near the top of `story.js` switches between two soft curves (`true`, how it is now) and two straight lines (`false`). Both start at START, 2026. With `SPLIT` the two curves can run together for a while first, for example `2 * YEAR`.

## What is still open

Who does what is on the task board, [TASKS.md](../TASKS.md). The scripts for the two triangles are in [script_triangle_1.md](script_triangle_1.md) and [script_triangle_2.md](script_triangle_2.md), numbers and cases with sources in [facts.md](facts.md), and the live demo in [poc](../poc/README.md). The demo can start at stop 12, while the call is paused.

## How to change the scenes inside the triangles

`inside.js` gives the story two scenes, `without` and `with`. Each one has a `length` in seconds and a function `update(t, live, frozen, guard)`:

- `t` is the time in the scene. It runs from about -2 (the phone already rings while we fly in) to `length`.
- `live` is the same clock, but it keeps running while the story waits at the stop. Use it for breathing, blinking and the call time.
- `frozen` goes from 0 to 1 at the pause (only in `with`).
- `guard` goes from 0 to 1 while Guardian jumps out of the phone (only in `with`, 2.4 seconds, beat `guard`).
- `talk` is the time in seconds since she picked up after the pause (only in `with`, beat `pickup`), `voice` is how loud Guardian speaks.
- `scene` and `camera` are the living room. It is drawn small (270 lines) and shown with fine pixels.
- `front` and `frontCamera` are the big phone in front of it, in full resolution.

If a scene gets longer, change its seconds in `BEATS` at the top of `story.js` too (`scene2`; `scene1`, `pickup` and `chart` follow the length of the voices). Everything after it moves along. In the first scene she picks up at 2.6, and between 2.6 and 3.8 the room gets darker and red.

## Files

| File | What is in it |
|---|---|
| `story.js` | Everything that moves outside the triangles. The list `BEATS` at the top holds all times in seconds |
| `inside.js` | The two scenes inside the triangles: living room, woman, phone. This is the file to change when the scripts are there |
| `news.js` | The three news cards in the past. Their words come from [facts.md](facts.md) |
| `agent.js` | The agent made from the parts of the World Direct logo. `update(k, live, talk, alpha, open)`: `k` 0 = logo, 1 = agent, `talk` 1 = it speaks, `open` 1 = the chest is open |
| `house.js` | The house from outside and the live flowchart: Marshal's architecture in five steps, signs, weights and the limit of 85 from `../prototype/public/detector.js` |
| `ending.js` | The ending: the flowchart drives Guardian, Guardian protects the valley, thank you in the sky |
| `mind.js` | The network that was the ending before, not used any more |
| `sky.js` | The background of the story: the glowing orb over the mountains, night and morning, and its colours (`LOOKS`) |
| `orb.js` | The calm orb alone, used by `flow.html` |
| `call.js` | Plays the call and the ringtone and lets the words pop up. The pictures follow the sound |
| `voices.js` | The cut voices with the time of every word and the ringtone, written by `cut_voices.py` |
| `cut_voices.py` | Cuts the clips from `../prototype/public/audio`: which sentences are used and the pauses between them, always at normal speed. It also makes our ringtone. Run it and then `one_file.py` after a change |
| `player.js` | Keys and film export |
| `shapes.js` | Exact logo shapes and our name in squares |
| `film.py` | Makes pictures or an mp4: `python film.py out --at 6.1,10.6` or `python film.py out --ffmpeg ffmpeg`. Needs Windows, Chrome and Python 3.10 or newer. The folder `out` is not pushed |

Colours are World Direct's own: `#6EA1CF`, `#006EAD`, `#003A5D`, green `#AFCA0B`. Their font is Titillium Web. Green is only used for the answer button, because that button becomes the green dot in their logo and later the light of the agent.

`three.min.js` is three.js (MIT licence). Titillium Web is under the SIL Open Font License, see `fonts/OFL.txt`. The logos belong to InnValley, START Innsbruck and World Direct.

## The call and the system side by side: `flow.html`

A second page for the demo part of the pitch. Left: the takeover call from `script_triangle_2.md`, line by line. Right: the system inside the network as a flow (call core, speech to text, scam detector with risk and tactics, policy engine, takeover agent, its tools), lighting up as each line is said. Same orb, colours and font as the logo story.

**Open it:** double-click `flow.html`. Keys: right arrow, space or click = next line · left arrow = back · **A** = play everything on its own · Home = start · F = full screen.

**Sound:** put one mp3 per line into `flow-audio/` (`01.mp3`, `02.mp3`, …). The list of files and lines is in [flow-audio/README.md](flow-audio/README.md). Lines without a file show for a set time. Lines, timings and what lights up are in `flow-cues.js`.
