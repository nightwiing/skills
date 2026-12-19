"""Trim, crop to 9:16 (1080x1920), warm-grade and normalise every clip listed in the config.
Usage: python3 prep_clips.py CONFIG.json
Writes WORK_DIR/clips/c0.mp4, c1.mp4, ... (video only, 30 fps).

Per clip in config:
  "file":  path to the source video (phone rotation metadata is handled automatically)
  "start": seconds into the source where the used section begins
  "segments" (optional): [[from, to, speed], ...] in source seconds, e.g.
       [[0.1, 1.7, 1], [1.7, 5.6, 3], [5.6, 7.0, 1]]  -> normal, 3x fast pan, normal
     When given, "start" is ignored. Total output should be about clip_seconds + 0.9 s.
"""
import json, os, subprocess, sys, concurrent.futures as cf

cfg_path = sys.argv[1]
CFG = json.load(open(cfg_path))
WD = CFG.get('work_dir', os.path.dirname(os.path.abspath(cfg_path)))
OUT = os.path.join(WD, 'clips'); os.makedirs(OUT, exist_ok=True)
NEED = float(CFG.get('clip_seconds', 3.4)) + 0.9

GRADE = CFG.get('grade',
    "colorbalance=rs=.03:bs=-.04:rm=.02:bm=-.03:rh=.04:bh=-.03,eq=contrast=1.06:saturation=1.06,vignette=PI/5")
FIT = "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920"
ENC = ['-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '14', '-pix_fmt', 'yuv420p']

def prep(item):
    i, c = item
    out = os.path.join(OUT, f'c{i}.mp4')
    segs = c.get('segments')
    if segs:
        n = len(segs)
        parts = [f"[0:v]split={n}" + ''.join(f"[s{j}]" for j in range(n))]
        for j, (a, b, sp) in enumerate(segs):
            parts.append(f"[s{j}]trim={a}:{b},setpts=(PTS-STARTPTS)/{sp}[t{j}]")
        parts.append(''.join(f"[t{j}]" for j in range(n)) + f"concat=n={n}:v=1,fps=30,{FIT},{GRADE}[v]")
        cmd = ['ffmpeg', '-nostdin', '-v', 'error', '-y', '-i', c['file'], '-filter_complex', ';'.join(parts),
               '-map', '[v]'] + ENC + [out]
    else:
        cmd = ['ffmpeg', '-nostdin', '-v', 'error', '-y', '-ss', str(c.get('start', 0)), '-i', c['file'],
               '-t', f'{NEED:.2f}', '-vf', f"fps=30,{FIT},{GRADE}"] + ENC + [out]
    subprocess.run(cmd, check=True)
    d = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out],
                       capture_output=True, text=True).stdout.strip()
    flag = '' if float(d) >= NEED - 0.25 else f'  <-- SHORT (need ~{NEED:.1f}s; last frame will freeze)'
    print(f'c{i}.mp4  {c["name"]:<28} {float(d):.2f}s{flag}', flush=True)

with cf.ThreadPoolExecutor(2) as ex:
    list(ex.map(prep, enumerate(CFG['clips'])))
