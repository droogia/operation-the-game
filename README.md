# Operation · the game

A single-file, no-dependency HTML steady-hand game inspired by the classic table game:
pick up each part with the tweezers and put it back into its cavity without touching the
metal rim or the walls. BZZZT!

Play live at  https://droogia.github.io/operation-the-game/

Everything runs locally in the browser: open `operation-the-game.html` and play.

## Controls

| Input | Action |
|---|---|
| Left click on a part | pick it up with the tweezers |
| Move the mouse | carry it |
| Wheel / Q E | rotate (Shift + wheel: fine steps) |
| Hold left button / S | lower the part (into the cavity) |
| Hold right button / W | raise the part |
| Hold Space | hold your breath: much steadier, for a few seconds only |
| Esc | put the part back in the tray |
| H / D / N / M | help / debug readout / new game / sound on-off |

After a touch the part jumps out of the cavity; release the lower button before trying again.

## How the difficulty works

The difficulty is the ratio between the room a part has and how unsteady your hand is.
The game controls both.

1. **Exact contact.** Each part outline gets a signed distance field (fast raster distance
   transform, exact distances near the outline). The part is a ring of contact points every
   1.5 units; each physics step (240 Hz) looks up the distance under every point. Below zero
   means a touch.
2. **Tapering cavities.** A cavity is the part outline grown by its margin (9 units). Going
   down, the usable space shrinks linearly to the level clearance at the bottom: entering is
   easy, the last millimetres are tight.
3. **Hand tremor.** The part follows a shaky target: a sum of sines from slow drift to 8 Hz
   physiological tremor. It grows with fatigue (time holding the part), stress (recent
   touches) and nervousness (being close to a wall).
4. **Tweezers with inertia.** The part follows the hand through a spring-damper, so quick
   moves overshoot. The tweezers hold the grip point you clicked, so rotating swings the part
   around it.
5. **Holding the breath.** Space cuts the tremor to 30 % until the stamina bar is empty;
   then you gasp and shake more for a moment.
6. **Feedback.** A hum rising in pitch as the gap closes, sparks at a hair's width, buzzer,
   antenna light and screen shake on a touch.

| Level | Tremor | Clearance at the bottom | Tool | Lowering time | Score × |
|---|---|---|---|---|---|
| Intern | 1.2 | 4.5 | stiff | 2.2 s | 1 |
| Resident | 1.8 | 3.0 | medium | 2.8 s | 1.5 |
| Surgeon | 2.4 | 2.25 | soft | 3.4 s | 2 |
| Chief | 3.0 | 1.65 | very soft | 4.0 s | 3 |

All values are in the `CONFIG` and `LEVELS` blocks at the top of the script.

## Scoring

100 points × level multiplier for each part seated, minus 25 per touch, plus a time bonus
when all parts are in. The best score of each level is kept in the browser.

## Boards

v001.x ships one built-in board, *Unit 7*, a tin robot painted by the code. A board is a
picture plus a list of part outlines; each part is the piece of the picture inside its
outline, and its cavity is drawn from the distance field (metal rim, lit walls, dark floor).
A board editor to make boards from your own pictures is the next milestone.

## Tests

Requires Node 22.2 or newer.

```
npm test
```

The tests load the game logic straight from `operation-the-game.html` and check the
distance field, the cavity geometry and the physics (a steady hand seats every part, a
rotated part touches, breath and gasp, level ordering).

## License

MIT, see [LICENSE](LICENSE).
