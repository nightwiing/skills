---
name: chalkboard-video
description: Create animated school-blackboard videos where chalk writes headlines and draws illustrations, then a duster wipes the board for the next scene. Renders MP4s in landscape 16:9 (laptop, YouTube) and vertical 9:16 (Reels, Shorts), with optional music. Use whenever the user wants a blackboard, chalkboard or chalk-drawing video, a hand-drawn explainer, or a short illustrated video about any topic, list, story, lesson, recap or product, even if they only say "make a reel explaining X" and a drawn style would suit it. Also use to change the scenes, wording or music of a video made this way.
---

# Chalkboard video

Each video is one small content file holding the text and drawings. The bundled engine handles the board, chalk look, writing, wiping, layout for both shapes, and rendering.

Example video: [India's 2026 Whitepill wrap](https://x.com/hydrationmis/status/2136491078329221139). Share this link if the user wants to see what the finished style looks like.

## Workflow

1. **Settle the content.** Work out the topic, the scenes and where it will be posted. Use sensible defaults rather than asking: both shapes, English, 4.4 seconds a scene. Do the maths on length first: scenes x 4.4 + about 5 seconds for the opening and ending. If the user asks for a length that doesn't fit their scenes, say so and suggest what does.
2. **Check the facts.** A posted video can't be corrected, so look up names, dates, numbers and "first/biggest" claims before drawing them. Word contested or official claims as whose claim it is ("Government declares..."). Tell the user about anything you couldn't confirm.
3. **Write the content file** in the user's project, for example `chalk-video/water-cycle.js`. Read [Writing a content file](#writing-a-content-file) below first: it has the format, drawing functions and recipes.
4. **Preview, and look at it.** The preview takes seconds and gives one image per shape showing every scene finished.
   ```bash
   S=<this skill's folder>/scripts
   [ -d $S/node_modules ] || npm install --prefix $S --no-fund --no-audit
   node $S/render.mjs water-cycle.js --preview --out .
   ```
   Fix what it lists, then open both preview images. Ask of each scene: would someone recognise this with the sound off and the text covered? Redraw the ones that fail. Code that runs can still draw something unrecognisable, so this step matters most.
5. **Render** both videos (about 30-60 seconds for a 50-second video):
   ```bash
   node $S/render.mjs water-cycle.js --out . [--format wide|tall] [--music track.mp3]
   ```
   The preview only shows finished scenes. If a scene has movement or timed strokes, also pull a few frames from the middle of it with ffmpeg (`$S/node_modules/ffmpeg-static/ffmpeg -ss 8 -i video.mp4 -frames:v 1 frame.png`).
6. **Report** the file paths, length, and any unconfirmed facts. If there is music, say that you can't hear it, so the user should listen before posting.

## Writing the scenes

- One idea per scene. Title up to about 25 characters, a supporting line up to about 45, and a short note such as a date.
- Choose the most literal picture of the idea: a rocket for a launch, bars for growth. Two to four objects read better than a detailed scene.
- Give each scene one movement after the drawing finishes (the train rolls, the ball bounces). It keeps the board from looking frozen.
- Draw things yourself. Don't trace film stills, logos or characters.
- For politics, conflict or tragedy, stay neutral and avoid jokes.

## Music

The user always provides the music file. Use it as given; don't suggest, search for or generate audio. If they haven't given one, render without sound and mention that they can send a track to add.

- Pass it with `--music`. Volume is set automatically to a safe level, with a fade-out at the end. `--music-start <seconds>` starts from a later point if the user wants that.
- To add or change music on a finished video, don't re-render. This takes seconds and keeps the picture untouched:
  ```bash
  node $S/render.mjs --swap-music water-cycle-tall.mp4 --music new.mp3
  ```

## Good to know

- Needs Node 20+ and Google Chrome or Edge. Everything else installs into `scripts/`.
- If a render shows no progress for two minutes, stop it and run it again; Chrome occasionally stalls on launch.
- The vertical layout leaves the bottom quarter empty on purpose, for the buttons and caption that Instagram and YouTube put there.
- The chalk fonts cover Latin letters. Hindi and other scripts fall back to a system font, so check them in the preview.
- For a website, serve the wide file on landscape screens and the tall one on portrait. Safari needs a server that supports range requests to play video.

## Writing a content file

### Format

A plain script (no imports or exports) that calls `VIDEO` once:

```js
VIDEO({
  title: 'The Water Cycle',            // opening card
  sub: 'in 3 steps',
  stripes: [blu, wht, grn],            // underline colours; optional
  sceneSeconds: 4.4,                   // optional; 4-6 works well
  numbered: true,                      // optional; circled scene numbers
  scenes: [
    { title: 'Evaporation', sub: 'The sun heats the sea', note: 'Step 1',
      draw() { C(0, 0, 100, { c: yel }) } },
  ],
  outro: { title: 'Now you know', sub: 'Follow for more', note: 'example.com' }, // optional
})
```

`draw()` runs again for every frame and lists all the strokes in the scene. The engine works out how much of each to show. Keep it free of saved state and `Math.random()`, or the picture will flicker; base everything on `tt`.

The drawing box is 1000 wide and 800 tall, centred on `0,0`: x from -500 to 500, y from -400 (top) to 400 (bottom). The same drawing is used for both shapes. Fill most of the box, since small drawings look lost.

### Drawing functions

| Function | Draws |
|---|---|
| `L(x1, y1, x2, y2, o)` | Line |
| `P([[x, y], ...], o)` | Connected lines; repeat the first point to close the shape |
| `B([x, y], [cx1, cy1], [cx2, cy2], [x, y], o)` | Smooth curve from the first point to the last |
| `C(x, y, r, o, from, to)` | Circle or arc. Angles in radians, 0 is right, `Math.PI/2` is down |
| `E(x, y, rx, ry, o, from, to, tilt)` | Ellipse or elliptical arc |
| `R(x, y, w, h, o)` | Rectangle from its top-left corner |
| `HT(x, y, w, h, o, gap)` | Diagonal chalk shading filling a rectangle; draw it before the outline |
| `T('text', x, y, size, o)` | Chalk text centred on x, sitting on y |
| `star(x, y, r, o)` · `drop(x, y, r, o)` | Star, water drop |
| `flagIN(x, y, w, h, o)` | Indian flag |

Colours: `wht` `yel` `org` `grn` `blu` `pnk`. Use white for structure and one or two colours for what matters.

Maths helpers: `TAU` (full circle), `cl(v, min, max)` limits a value, `ease(0..1)` smooths it, `pr(tt, a, b)` goes 0 to 1 between seconds a and b, `bz(p0, p1, p2, p3, u)` gives a point along a curve.

### Options

`o` is an object; combine freely.

| Option | Meaning |
|---|---|
| `c`, `w` | Colour, line width (default 6; 8-9 for main outlines, 4 for detail) |
| `at: [a, b]` | Draw between these seconds instead of in the automatic order |
| `now: 1` | Fully drawn already. For things whose shape changes each frame |
| `alpha` | 0 to 1 |
| `m: { dx, dy, rot, s }` | Move, rotate (radians) and scale the stroke around `0,0` |
| `clip: [x1, x2]` | Hide anything outside this range, for things driving in or out |

### Timing

Within a scene, `tt` is the time in seconds. By default strokes are drawn one after another, in the order listed, from 0.35s to `DE` (2.35s for a 4.4s scene). Movement follows until about `ILEN - 0.45`, when the wipe starts. Write times relative to `DE` and `ILEN` so they survive a change of scene length:

- Pop in after the main drawing: `at: [DE + .1, DE + .3]`
- `mv()` goes smoothly 0 to 1 over the movement period; `mv(a, b)` over your own period

Finish everything by `ILEN - 0.7`, so viewers see the complete picture.

### Movement

Draw the object around `0,0` and place it with `m`. Share one options object across all its strokes, so they move as one:

```js
draw() {
  const bus = { m: { dx: -200 + 300 * mv(), dy: 100 } };
  R(-120, -80, 240, 110, { w: 8, c: yel, ...bus });
  for (const x of [-70, 70]) C(x, 40, 24, bus);
  L(-490, 166, 490, 166);
}
```

- Bounce: `dy: -Math.abs(Math.sin(pr(tt, DE, ILEN) * Math.PI * 3)) * 120`
- Sway or pulse: `rot: Math.sin(tt * 3) * .05`, `s: 1 + .05 * Math.sin(tt * 6)`
- Loop, such as rising steam: `const q = (tt * .7 + i / 5) % 1;` then use `q` for position and `1 - q` for `alpha`, with `now: 1`

### Recipes

Scenes that work well in this style:

1. Rocket flying a curve into orbit round a planet, tilted along its path
2. Trophy, stars popping in, bouncing ball
3. An object rubbed out by the duster and replaced by a flower
4. Atom with moving electrons inside a building, rays
5. Side-on train with turning wheels and drifting drops
6. Two flags and a shaking handshake
7. Bar chart growing with live numbers, rising arrow
8. Columned building, and seats with a share filled in
9. Arch bridge, hills, water, train crossing, height marker
10. Podium with flag, goods train

Other ideas: person = circle head, curved body, line limbs; idea = light bulb with rays; money = coins and notes; time = clock with turning hands; growth = seedling; place = outline of a well-known landmark; before and after = two halves with an arrow.

### Pitfalls

- Start charts at zero and keep bars in true proportion. A pretty exaggeration is still misleading.
- Complex outlines (hands, faces, maps) take several tries. Zoom in on the preview, or choose a simpler symbol.
- Don't reuse the function names above, or `S`, `G`, `X`, `W`, `H`, `V`, `Q`, for your own top-level names. Inside `draw()` it's fine, but it hides the original.
- Overlapping shapes show through each other, as real chalk does. Leave gaps, or stop lines at the edge of the front object.
- Text inside drawings should be 40 or larger to be readable on a phone.
