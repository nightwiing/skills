---
name: card-stack-travel-reel
description: Edit a set of the user's own travel clips into a classy vertical Instagram reel - full-screen thumbnail-strip intro with a centred title, card-stack transitions, and a small place name centred on each clip. Use when the user gives trip videos and asks for this reel, a "Shades of" city video, or names this skill.
---

> **Note:** This skill is Claude-specific. It was created in Claude chat and relies on its tools and environment, so it may not work with other agents.

# Card-stack travel reel

Turns 5–15 of the user's own phone clips into a ~30–45 s vertical reel (1080×1920, 30 fps, muted with a silent audio track so music can be added in Instagram).

**The look**
- **Intro:** every clip appears as a full-height strip, edge to edge with no gaps, sliding in from alternating top and bottom. The title is centred over a soft dark scrim: small tracked sans "SHADES OF", a large italic serif city name, a thin gold rule and a tagline.
- **Takeover:** strip 1 widens across the screen, pushing the other strips off the right edge, and clip 1 starts playing.
- **Card stack:** each next clip is dealt up from below like a card, tilted 9° and settling flat, while the outgoing clip tilts back, shrinks and darkens.
- **Place name:** centred on each clip, with a gold number ("01"), a thin rule, the name in tracked uppercase Cormorant Garamond and an optional italic subtitle. It fades in after the card settles and out before the next one. Long names shrink automatically to fit.
- **Outro:** the last clip shrinks back into the right-most strip, the other strips slide back in, the title returns, and the video fades to black.
- **Grade:** a light warm colour grade and vignette on every clip.

## What the user provides
Only the clips, plus the place names in order if they have them. Everything else has a default, so don't ask about it:
- the city, read from their message or the places
- the title, "SHADES OF" + city
- the tagline, "<COUNT IN WORDS> MOMENTS · ONE CITY"
- about 3.4 s per clip
- muted audio

If they give no place names, identify the places from the frames and list your guesses in the final reply so they can correct them.

## Steps

1. **Set up the work directory and fonts** (Cormorant Garamond + Montserrat from the Google Fonts GitHub repo; the scripts fall back to DejaVu if this fails):
   ```bash
   SK=<this skill's folder>/scripts
   mkdir -p ~/reel/fonts && cd ~/reel/fonts
   for f in "cormorantgaramond/CormorantGaramond%5Bwght%5D.ttf" "cormorantgaramond/CormorantGaramond-Italic%5Bwght%5D.ttf" "montserrat/Montserrat%5Bwght%5D.ttf"; do
     curl -sSfLO "https://raw.githubusercontent.com/google/fonts/main/ofl/$f"; done
   ```
   You need ffmpeg, OpenCV (cv2), Pillow and numpy. Check that they're installed, and run `pip install --break-system-packages opencv-python-headless pillow numpy` if any are missing.

2. **Look at every clip.** Run `python3 $SK/contact_sheet.py ~/reel/peek <all uploaded videos>` and Read each `sheet_*.jpg`. Every frame is labelled with its time in seconds. For each clip:
   - Match it to the user's place list. Uploads are often not in the listed order, so match by content.
   - Choose the best window of about 4.3 s (clip_seconds + 0.9): sharp, steady, with the subject clearly visible. Avoid heavy motion blur.
   - If a clip has two good moments separated by a slow pan (e.g. a boardwalk, then a skyline), use `segments` to keep both: normal speed, then the pan at 3×, then normal speed.
   - A better title is welcome when you can see one, e.g. a hotel sign, or "the Dubai Fountain" as a subtitle. Use only what is clearly visible, and mention each change in the reply.

3. **Write `~/reel/config.json`.** Order the clips as the user listed them:
   ```json
   {
     "title_top": "SHADES  OF",
     "title_main": "Dubai",
     "tagline": "TEN  MOMENTS  ·  ONE  CITY",
     "clip_seconds": 3.4,
     "clips": [
       {"file": "/path/a.mp4", "start": 1.5, "name": "Desert Safari"},
       {"file": "/path/b.mp4", "name": "Palm Boardwalk", "sub": "the Marina skyline at dusk",
        "segments": [[0.1, 1.7, 1], [1.7, 5.6, 3], [5.6, 7.0, 1]]},
       {"file": "/path/c.mp4", "start": 16.6, "name": "Burj Khalifa", "sub": "the Dubai Fountain"}
     ]
   }
   ```
   - Use double spaces between words in `title_top` and `tagline`; they're part of the wide letter-spacing look.
   - `sub` is optional.
   - Total length = 2.7 + N × clip_seconds + 3.4 s. For a 30–40 s target with N clips, set clip_seconds to about (target − 6) / N, clamped to 2.8–4.0.
   - The optional `"grade"` key accepts an ffmpeg filter string that replaces the default warm grade.

4. **Prep the clips:** `python3 $SK/prep_clips.py ~/reel/config.json`. Each clip is trimmed, rotated upright, cropped to 9:16 and graded into `~/reel/clips/cN.mp4`. A clip marked SHORT will freeze on its last frame, so give it an earlier `start` and run the script again.

5. **Check stills before the full render.** Times must be in ascending order:
   `python3 $SK/render.py ~/reel/config.json stills 1.8 3.1 <t of each title> 38.5`
   With S = 2.7 and P = clip_seconds, clip k (0-based) starts at S + k·P and its title is fully visible at about S + k·P + 1.6. Read the stills and check:
   - the title is readable over the strips
   - no place name runs off the edge
   - each clip shows the subject you chose

6. **Render:** `python3 $SK/render.py ~/reel/config.json render "$HOME/reel/Shades of <City>.mp4"`. It takes about 1.5 min on two cores. Pull 3–4 frames with `ffmpeg -ss T -i out.mp4 -frames:v 1` and look at them, then send the file with SendUserFile.

7. **Reply** in a few lines: the length and format, that it's muted for Instagram music, and any titles you inferred or changed. For later tweaks (a title, a clip window, a speed ramp), edit the config, re-run prep for that clip only if its timing changed, and render again.

## Notes
- The scripts handle both portrait files and landscape-encoded files with rotation metadata; ffmpeg auto-rotates them.
- Original audio isn't supported; the output is always muted. If the user insists on keeping it, mix each clip's audio onto the timeline (clip k at S + k·P) with ffmpeg `adelay` + `amix` and crossfade across the 0.7 s transitions.
- The scripts are tuned for 1080×1920 at 30 fps. Strip width is W / N, so 5–15 clips all fit edge to edge.
