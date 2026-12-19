"""Make contact sheets so you can identify each clip and choose its best section.
Usage: python3 contact_sheet.py OUT_DIR video1.mp4 video2.mp4 ...
Writes OUT_DIR/sheet_<name>.jpg: one frame per second of each video, tiled in a row,
with the second labelled on every frame. View them with the Read tool.
"""
import cv2, numpy as np, os, subprocess, sys

out_dir = sys.argv[1]; os.makedirs(out_dir, exist_ok=True)
for f in sys.argv[2:]:
    d = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f],
                             capture_output=True, text=True).stdout)
    n = max(3, min(14, int(d)))
    tiles = []
    for j in range(n):
        t = d * (j + 0.5) / n
        raw = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-ss', f'{t:.2f}', '-i', f, '-frames:v', '1',
                              '-vf', 'scale=180:320:force_original_aspect_ratio=decrease,pad=180:320:(ow-iw)/2:(oh-ih)/2',
                              '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'], capture_output=True).stdout
        im = np.frombuffer(raw, np.uint8).reshape(320, 180, 3).copy() if len(raw) == 180*320*3 else np.zeros((320,180,3),np.uint8)
        cv2.putText(im, f'{t:.1f}s', (6, 22), 0, 0.6, (0, 255, 255), 2)
        tiles.append(im)
    name = os.path.splitext(os.path.basename(f))[0]
    sheet = np.hstack(tiles)
    cv2.putText(sheet, f'{name}  ({d:.1f}s)', (6, 310), 0, 0.6, (0, 255, 255), 2)
    cv2.imwrite(os.path.join(out_dir, f'sheet_{name}.jpg'), sheet)
    print(name, f'{d:.1f}s')
