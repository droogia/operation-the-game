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

| Level | Tremor | Clearance (× board clearance) | Tool | Lowering time | Score × |
|---|---|---|---|---|---|
| Intern | 0.9 | × 1.5 | stiff | 2.0 s | 1 |
| Resident | 1.4 | × 1.15 | medium | 2.5 s | 1.5 |
| Surgeon | 2.0 | × 0.85 | soft | 3.0 s | 2 |
| Chief | 2.7 | × 0.65 | very soft | 3.6 s | 3 |

All values are in the `CONFIG` and `LEVELS` blocks at the top of the script.

## Scoring

100 points × level multiplier for each part seated, minus 25 per touch, plus a time bonus
when all parts are in. The best score of each level is kept in the browser.

## Boards

Boards are portrait (900 × 1200 units), like the original game, with the parts tray beside
them. Pick one from the **Board** menu; the stars tell how hard it is.

| Board | Stars | Parts | Clearance at the bottom (Resident) | Tray rotation | What makes it hard |
|---|---|---|---|---|---|
| Unit 7, the robot | ★ | 5 | 4.4 | ± 60° | tutorial |
| Birthday Cake | ★★ | 10 | 4.3 | ± 45° | sweets, mostly round |
| Mr. Frost, the snowman | ★★ | 10 | 4.1 | ± 45° | a snowflake |
| Coral Reef, underwater | ★★ | 10 | 3.8 | ± 90° | octopus, crab, jellyfish |
| Captain Barnacle, the pirate | ★★★ | 10 | 3.5 | ± 120° | key, anchor, hook |
| The Atelier, painting | ★★★ | 10 | 3.5 | ± 150° | paint splat, palette knife |
| Skull Island, treasure map | ★★★ | 10 | 3.3 | any | whirlpool spiral, palm tree |
| Cosmo, the astronaut | ★★★ | 10 | 3.2 | any | crescent, alien antennae |
| Contour Valley, topographic | ★★★★ | 10 | 3.0 | any | lakes and an isle with almost-round, irregular outlines |
| Rex, the dinosaur | ★★★★ | 10 | 2.8 | any | pterodactyl, dragonfly, footprint |
| Atom Lab, atomic | ★★★★ | 10 | 2.6 | any | atom, DNA strand, radiation sign |
| Old Tock, the grandfather clock | ★★★★★ | 10 | 2.3 | any | clock hands, spring, gears |
| Gear Works, machinery | ★★★★★ | 10 | 2.2 | any | threaded bolt, 16-tooth gear, crankshaft, spark plug |

A board is a picture plus a list of parts. Each part is the piece of the picture inside its
outline, and its cavity is drawn from the distance field (metal rim, lit walls, dark floor).
Part outlines are written as small distance-function recipes (circles, boxes, capsules,
polygons, arcs, combined with union / subtract / intersect) and traced with marching
squares, so a new part is a line or two of code. The pictures are painted by the code too.
A board editor to make boards from your own pictures is the next milestone.

## Tests

Requires Node 22.2 or newer.

```
npm test
```

The tests load the game logic straight from `operation-the-game.html` and check the
distance field, the cavity geometry and the physics (a steady hand seats every part, a
rotated part touches, breath and gasp, level ordering) on every board, plus the board
layouts (parts inside the frame, cavities not overlapping, parts fitting their tray slot,
no part shape falling apart into pieces).

## License

MIT, see [LICENSE](LICENSE).
