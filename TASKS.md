# Tasks for today (Guardian)

Pull `development` before you start. Put your name next to a task when you take it, and push when it's done.

| # | Task | Who | State |
|---|---|---|---|
| 1 | Timeline fork as a smooth two-way spline (see below) | Emranul | built and switched on (`CURVED = true` in `presentation/story.js`), both curves start at START. Emranul decides if it stays on |
| 2 | Triangle 1 script: the call **without** Guardian | Afraaz | draft in `presentation/script_triangle_1.md` |
| 3 | Triangle 2 script plus the takeover call | Afraaz | draft in `presentation/script_triangle_2.md` |
| 4 | Voice the scripts in ElevenLabs (voices and audio tags are in the scripts) | open | open |
| 5 | Put the scripted beats into `presentation/inside.js` (timings are in the scripts) | open | open |
| 6 | Live demo: Scribe, scam score, takeover agent, police panel (`docs/architecture.md`, part 4) | Marshall | built in `poc/` (see `poc/README.md`); needs the ElevenLabs key in `poc/.env`, then `node setup-agent.mjs` |
| 7 | Speech: 3 minutes, one or two sentences per stop (`presentation/speech.md`) | Emranul | written, 2:46 at a normal pace: `presentation/speech.md`, as a PDF `presentation/pitch_script.pdf` |
| 8 | Submission form before 18:00, and tick that ElevenLabs was used | open | open |

## 1. Timeline fork: two smooth branches, not three directions

**For whoever edits `presentation/story.js`, and for their Claude session.**

**The problem now:** in the `fork` beat, two straight rods pivot at today (`greyA` turns to `-ANGLE`, `lineB` to `+ANGLE`). Together with the `past` line and what's left of `lineA`, it reads as three lines leaving one point, like an arrow head. That's wrong.

**What we want:** one line leaves today, runs straight for a short way, and then splits **smoothly** into two branches, like a spline or a river delta. Each branch leaves the trunk tangent to it, with no corner, and bends gently to its own 2036 triangle. At no moment should three separate directions be visible.

How to build it:

1. **Keep the end points exactly where they are.** `along(FUTURE, angleA)` and `along(FUTURE, angleB)` (and `TIP` for the triangles) stay the same, so the triangles, tags, camera and `reel` don't move.
2. **Replace the two angled rods** (`greyA` and `lineB` in "3 the line to 2036") with curves:
   - Each curve is one `THREE.CubicBezierCurve3`:
     - start: today, `(0, 0)`
     - control 1: `(SPLIT, 0)`, where `SPLIT` is about `2 * YEAR`, so both branches share the first part of the trunk
     - control 2: about 40 % of the way to the end, already at the branch's height
     - end: the current `along(FUTURE, angle)`
   - Draw each curve as a `TubeGeometry`, or as many short `bar()` pieces, with the same thickness and colours (`COLOR.greyLine` for the old future, `COLOR.white` for the new one).
   - Grow a branch by drawing only the part of the curve up to the current tip (`tipB`, and `FUTURE * (1 - reel)` for the grey one).
3. **Add `onCurve(d, branch)`** in place of `along(d, angle)` for everything that sits on a branch: the year ticks in `ticksA` and `ticksB`, the moving bracket `R2` while it runs, and `spotB`. Use the curve's point and tangent (`getPointAt`, `getTangentAt`) so the ticks stay at right angles to the line.
4. **During `fork`, the first future must already be its grey branch, never a straight white ray.**
   - `lineA` stays hidden: it is 0 length after `fork > 0`. Check that this happens before the grey branch appears.
   - `swing` and `rise` should bend the curves open together, from one line into two, instead of rotating rods.
5. **`reel`** (everything flying back into the World Direct logo) can still straighten both curves back to the flat line by lerping the control points to `y = 0`.

**Check:** step through stops 10 → 11 → 13 with the arrow keys. Make a film frame with `python film.py out --at 31.5,32.5,34.7`. In every frame you should see a single trunk that divides once into two soft curves.
