// Install a reviewed 101-frame Blender render and the matching display coordinates.
import { execFileSync } from "node:child_process";
import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const path = process.argv[2];
if (!path) throw Error("Pass the Blender output directory.");
const data = JSON.parse(readFileSync(join(path, "camera.json"), "utf8"));
if (
  data.length !== 101 ||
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
writeFileSync(
  "src/data/camera.ts",
  '// Screen corners from Blender, clockwise from top left, in hundred-thousandths.\nexport const camera = "' +
    frames.join(",") +
    '";\n',
);
for (const [frame, name] of [
  [0, "studio"],
  [100, "studio-front"],
]) {
  execFileSync("magick", [
    join(path, "poster" + frame + ".png"),
    "-strip",
    "-quality",
    "88",
    "public/" + name + ".webp",
  ]);
}
const movie = join(path, "studio-motion.mp4");
execFileSync("ffmpeg", [
  "-y",
  "-loglevel",
  "error",
  "-framerate",
  "50",
  "-i",
  join(path, "move%03d.png"),
  "-map_metadata",
  "-1",
  "-c:v",
  "libx264",
  "-preset",
  "slow",
  "-threads",
  "5",
  "-g",
  "6",
  "-bf",
  "0",
  "-crf",
  "20",
  "-pix_fmt",
  "yuv420p",
  "-movflags",
  "+faststart",
  "-an",
  movie,
]);
copyFileSync(movie, "public/studio-motion.mp4");
