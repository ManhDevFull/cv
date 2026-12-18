// Encode a scrollable sequence and two responsive sizes from a reviewed Cycles render.
import { execFileSync } from "node:child_process";
import {
  closeSync,
  copyFileSync,
  openSync,
  readFileSync,
  readSync,
  writeFileSync,
} from "node:fs";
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
  const header = Buffer.alloc(24);
  const fd = openSync(name(i), "r");
  try {
    readSync(fd, header);
  } finally {
    closeSync(fd);
  }
  if (header.readUInt32BE(16) !== 7680 || header.readUInt32BE(20) !== 4800)
    throw Error("Missing 8K frame " + i);
}

// The browser seeks by frame index. A lower media timebase keeps phone decoders
// within normal playback limits without dropping positions from the 160 fps source.
const versions = [
  { file: "studio-motion.mp4", width: 2560, crf: 19 },
  { file: "studio-small.mp4", width: 1600, crf: 20 },
];
const outputs = versions.flatMap(({ file, width, crf }) => [
  "-map",
  "0:v:0",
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
  "4",
  "-g",
  "6",
  "-bf",
  "0",
  "-crf",
  String(crf),
  "-pix_fmt",
  "yuv420p",
  "-movflags",
  "+faststart",
  "-an",
  join(path, file),
]);
execFileSync("ffmpeg", [
  "-y",
  "-loglevel",
  "error",
  "-xerror",
  "-framerate",
  "40",
  "-threads",
  "3",
  "-i",
  join(path, "move%03d.png"),
  "-filter_threads",
  "3",
  ...outputs,
]);
// Validate both sizes before replacing either public file.
for (const { file, width } of versions) {
  const result = execFileSync("ffprobe", [
    "-v",
    "error",
    "-show_entries",
    "stream=codec_type,width,height,nb_frames",
    "-of",
    "json",
    join(path, file),
  ]);
  const { streams } = JSON.parse(result);
  if (
    streams.length !== 1 ||
    streams[0].codec_type !== "video" ||
    Number(streams[0].nb_frames) !== count ||
    streams[0].width !== width ||
    streams[0].height !== (width * 5) / 8
  )
    throw Error("Invalid output: " + file);
}
for (const { file } of versions)
  copyFileSync(join(path, file), join("public", file));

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
