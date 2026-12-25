#!/usr/bin/env node
// node render.mjs <content.js> [--preview] [--format wide|tall|both] [--out dir] [--music file] [--music-start s]
// node render.mjs --swap-music <video.mp4> --music <file> [--music-start s]
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import ffmpeg from "ffmpeg-static";
import { chromium } from "playwright-core";

const FPS = 30;
const { values: opt, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    preview: { type: "boolean" },
    format: { type: "string", default: "both" },
    out: { type: "string", default: "." },
    music: { type: "string" },
    "music-start": { type: "string", default: "0" },
    "swap-music": { type: "string" },
  },
});
const fail = (message) => { console.error(`Error: ${message}`); process.exit(1); };
const run = (args) => {
  const result = spawnSync(ffmpeg, ["-hide_banner", "-y", ...args], { encoding: "utf8", maxBuffer: 1 << 28 });
  if (result.status !== 0) fail(`ffmpeg failed: ${result.stderr.slice(-800)}`);
  return result.stderr;
};
const secondsOf = (file) => {
  const [, h, m, s] = spawnSync(ffmpeg, ["-i", file], { encoding: "utf8" }).stderr.match(/Duration: (\d+):(\d+):([\d.]+)/) ?? fail(`cannot read ${file}`);
  return +h * 3600 + +m * 60 + +s;
};
const loudness = (file, extra = []) => {
  const summary = run([...extra, "-i", file, "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"]).split("Summary:").pop();
  return { lufs: +summary.match(/I:\s+(\S+)/)[1], peak: +summary.match(/Peak:\s+(\S+)/)[1] };
};

/** Cut the music to length at a level that is loud enough but never clips, with a fade out. */
function prepareMusic(file, seconds, target) {
  if (!fs.existsSync(file)) fail(`music not found: ${file}`);
  const start = Number(opt["music-start"]);
  if (secondsOf(file) - start < seconds) console.warn("Warning: the music is shorter than the video, so the end will be silent.");
  const cut = ["-ss", String(start), "-t", String(seconds)];
  const { lufs, peak } = loudness(file, cut);
  const gain = Math.min(-16 - lufs, -4 - peak).toFixed(1);
  run([...cut, "-i", file, "-af", `aformat=sample_rates=44100:channel_layouts=stereo,volume=${gain}dB,afade=t=in:d=0.2,afade=t=out:st=${seconds - 3}:d=3,apad=whole_dur=${seconds}`, target]);
}

const temp = fs.mkdtempSync(path.join(os.tmpdir(), "chalkboard-"));
process.on("exit", () => fs.rmSync(temp, { recursive: true, force: true }));
const MUX = ["-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart"];

if (opt["swap-music"]) {
  const video = opt["swap-music"];
  if (!opt.music) fail("--swap-music needs --music <file>");
  const wav = path.join(temp, "music.wav"), done = path.join(temp, "done.mp4");
  prepareMusic(opt.music, secondsOf(video), wav);
  run(["-i", video, "-i", wav, "-map", "0:v", "-map", "1:a", ...MUX, done]);
  fs.copyFileSync(done, video);
  console.log(`Replaced the sound in ${video}`, loudness(video));
  process.exit(0);
}

const content = positionals[0] && path.resolve(positionals[0]);
if (!content || !fs.existsSync(content)) fail("give the path of a content file, e.g. node render.mjs my-topic.js --preview");
const formats = opt.format === "both" ? ["wide", "tall"] : [opt.format];
if (!formats.every((f) => ["wide", "tall"].includes(f))) fail("--format must be wide, tall or both");
fs.mkdirSync(opt.out, { recursive: true });
const name = path.basename(content, ".js");
const player = pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)), "player.html")).href;

const launchOptions = { args: ["--allow-file-access-from-files"], timeout: 30_000 };
const browser = await chromium.launch({ ...launchOptions, channel: "chrome" })
  .catch(() => chromium.launch({ ...launchOptions, channel: "msedge" }))
  .catch(() => chromium.launch(launchOptions))
  .catch(() => fail("no browser found. Install Google Chrome, or run: npx playwright-core install chromium"));

async function openPage(format) {
  const page = await browser.newPage();
  page.on("pageerror", (error) => fail(`in ${path.basename(content)} or the engine: ${error.message}`));
  await page.goto(`${player}?v=${format}`);
  await page.addScriptTag({ url: pathToFileURL(content).href });
  return { page, info: await page.evaluate(() => window.start()) };
}
const frame = async (page, t) => Buffer.from(await page.evaluate((time) => window.shot(time), t), "base64");

async function preview(format) {
  const { page, info } = await openPage(format);
  if (format === formats[0]) {
    const problems = await page.evaluate(() => lint());
    console.log(problems.length ? `Check these:\n- ${problems.join("\n- ")}` : "No layout problems found.");
    console.log(`Length: ${info.duration.toFixed(1)}s`);
  }
  for (const [i, t] of info.stills.entries()) fs.writeFileSync(path.join(temp, `${format}-${String(i).padStart(3, "0")}.jpg`), await frame(page, t));
  const columns = format === "wide" ? 3 : 6, sheet = path.join(opt.out, `${name}-preview-${format}.jpg`);
  run(["-framerate", "1", "-i", path.join(temp, `${format}-%03d.jpg`), "-vf", `scale=${format === "wide" ? 640 : 320}:-2,tile=${columns}x${Math.ceil(info.stills.length / columns)}`, "-frames:v", "1", "-update", "1", "-q:v", "3", sheet]);
  console.log(`Preview: ${sheet}`);
}

async function renderVideo(format, workers) {
  const first = await openPage(format), total = Math.round(first.info.duration * FPS), parts = [];
  await Promise.all(Array.from({ length: workers }, async (_, k) => {
    const { page } = k ? await openPage(format) : first;
    parts[k] = path.join(temp, `${format}-${k}.mp4`);
    const encoder = spawn(ffmpeg, ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-", "-c:v", "libx264", "-preset", "fast", "-crf", "19", "-pix_fmt", "yuv420p", "-vf", "scale=out_color_matrix=bt709:out_range=tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-threads", "2", parts[k]], { stdio: ["pipe", "inherit", "inherit"] });
    const closed = once(encoder, "close");
    for (let i = Math.floor((total * k) / workers); i < Math.floor((total * (k + 1)) / workers); i++)
      if (!encoder.stdin.write(await frame(page, i / FPS))) await once(encoder.stdin, "drain");
    encoder.stdin.end();
    if ((await closed)[0]) fail("video encoding failed");
  }));
  const list = path.join(temp, `${format}.txt`), silent = path.join(temp, `${format}.mp4`), target = path.join(opt.out, `${name}-${format}.mp4`);
  fs.writeFileSync(list, parts.map((p) => `file '${p}'`).join("\n"));
  run(["-f", "concat", "-safe", "0", "-i", list, "-c", "copy", "-movflags", "+faststart", silent]);
  const seconds = total / FPS;
  if (opt.music) {
    const music = path.join(temp, `${format}-music.wav`);
    prepareMusic(opt.music, seconds, music);
    run(["-i", silent, "-i", music, "-map", "0:v", "-map", "1:a", ...MUX, target]);
  } else fs.copyFileSync(silent, target);
  run(["-v", "error", "-i", target, "-f", "null", "-"]);
  console.log(`Video: ${target} (${first.info.width}x${first.info.height}, ${seconds.toFixed(1)}s, ${(fs.statSync(target).size / 1e6).toFixed(1)} MB${opt.music ? "" : ", no sound"})`, opt.music ? loudness(target) : "");
}

if (opt.preview) await Promise.all(formats.map(preview));
else {
  const workers = Math.max(1, Math.min(3, Math.floor((os.cpus().length - 1) / formats.length)));
  await Promise.all(formats.map((format) => renderVideo(format, workers)));
}
await browser.close();
