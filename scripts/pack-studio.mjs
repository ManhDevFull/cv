// Encode a scrollable sequence and two responsive sizes from a reviewed Cycles render.
import { execFileSync } from "node:child_process";
import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const path = process.argv[2];
if (!path) throw Error("Pass the Blender output directory.");
const data = JSON.parse(readFileSync(join(path, "camera.json"), "utf8"));
const count = 160;
if (
  data.length !== count ||
  data.some(
    (row) =>
      row.length !== 8 ||
      row.some((x) => !Number.isFinite(x) || x < 0 || x > 1),
  )
)
  throw Error("Invalid projection");

const frames = data.map((row) =>
  row.map((x) => Math.round(x * 100000)).join(","),
);
const name = (i) => join(path, "move" + String(i).padStart(3, "0") + ".png");
for (let i = 0; i < count; i++) {
  const header = readFileSync(name(i)).subarray(0, 24);
  if (header.readUInt32BE(16) !== 7680 || header.readUInt32BE(20) !== 4800)
    throw Error("Missing 8K frame " + i);
}

// The browser seeks by frame index. A lower media timebase keeps phone decoders
// within normal playback limits without dropping positions from the 160 fps source.
for (const [file, width, quality] of [
  ["studio-motion.mp4", 2560, 17],
  ["studio-small.mp4", 1600, 18],
]) {
  execFileSync("ffmpeg", [
    "-y",
    "-loglevel",
    "error",
    "-framerate",
    "40",
    "-threads",
    "3",
    "-i",
    join(path, "move%03d.png"),
    "-frames:v",
    String(count),
    "-vf",
    "scale=" + width + ":-2:flags=lanczos",
    "-map_metadata",
    "-1",
    "-c:v",
    "libx264",
    "-preset",
    "medium",
    "-threads",
    "6",
    "-g",
    "6",
    "-bf",
    "0",
    "-crf",
    String(quality),
    "-pix_fmt",
    "yuv420p",
    "-movflags",
    "+faststart",
    "-an",
    join(path, file),
  ]);
  copyFileSync(join(path, file), join("public", file));
}
for (const [frame, file, width] of [
  [0, "studio", 1920],
  [0, "studio-wide", 3840],
  [count - 1, "studio-front", 3840],
]) {
  execFileSync("magick", [
    name(frame),
    "-strip",
    "-filter",
    "Lanczos",
    "-resize",
    width + "x",
    "-quality",
    "90",
    "public/" + file + ".webp",
  ]);
}
writeFileSync(
  "src/data/camera.ts",
  '// Screen corners from Blender, clockwise from top left, in hundred-thousandths.\nexport const camera =\n  "' +
    frames.join(",") +
    '";\n',
);
