// Validate every public asset against its reviewed bytes before and after export.
import {
  readFileSync,
  readdirSync,
  statSync,
  lstatSync,
  existsSync,
} from "node:fs";
import { createHash } from "node:crypto";
import { join, relative, basename } from "node:path";
import { execFileSync } from "node:child_process";
const approved = JSON.parse(
  readFileSync(new URL("./assets.json", import.meta.url), "utf8"),
);
const output = process.argv[2] || "public";
const identityFile =
  /\.(?:mp4|mov|mkv|avi|webm|blend\d*|fbx|obj|ply|splat|onnx|ckpt|safetensors|npy|npz|gltf|glb|usd[azc]?|exr|png|jpe?g|webp|heic|pdf)$/i;
const unlistedInput = (file) =>
  identityFile.test(file) &&
  !(file.startsWith("public/") && Object.hasOwn(approved, file.slice(7)));
const embedded =
  /data:(?:image|application)\/[\w.+-]+;base64,[A-Za-z0-9+/=]{2048}/i;
const studioFilms = new Set(["studio-motion.mp4", "studio-small.mp4"]);
const forbidden =
  /\.(?:mp4|mov|mkv|avi|webm|blend\d*|fbx|obj|ply|splat|onnx|ckpt|safetensors|npy|npz|env|sql)(?:$|\/)|(?:^|\/)\.env(?:\.|$)/i;
function files(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (lstatSync(path).isSymbolicLink())
      throw Error("Unexpected symlink: " + path);
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}
for (const [name, hash] of Object.entries(approved)) {
  if (forbidden.test(name) && !studioFilms.has(name))
    throw Error("Unexpected asset type: " + name);
  const path = join(output, name);
  if (
    !existsSync(path) ||
    createHash("sha256").update(readFileSync(path)).digest("hex") !== hash
  )
    throw Error("Missing or unreviewed asset: " + name);
  if (name.endsWith(".webp")) {
    const image = readFileSync(path);
    if (image.toString("ascii", 12, 16) === "VP8X" && image[20] & 0x0c)
      throw Error("Strip EXIF and XMP before export: " + name);
  }
  if (name.endsWith(".glb")) {
    const model = readFileSync(path);
    const data = JSON.parse(
      model.toString("utf8", 20, 20 + model.readUInt32LE(12)),
    );
    const objects = data.scenes[0].nodes.map((i) => data.nodes[i].name);
    if (
      name !== "devices.glb" ||
      objects.sort().join(",") !== "Badge,Laptop,Phone" ||
      data.images ||
      data.skins ||
      data.animations ||
      data.buffers.some((b) => b.uri)
    )
      throw Error("Unexpected 3D content: " + name);
  }
}
for (const file of files(output)) {
  const name = relative(output, file);
  if (Object.hasOwn(approved, name)) continue;
  const generated =
    output !== "public" &&
    (name === "viewer.js" ||
      /^(?:(?:vi|en|ru|404|_not-found)\/)?(?:index|404)\.html$|^(?:(?:vi|en|ru|_not-found)\/)?(?:index|__next[.a-zA-Z0-9_!$-]*)\.txt$/.test(
        name,
      ) ||
      /^_next\/static\/[\w./~-]+\.(?:js|css|json)$/.test(name));
  if (!generated || forbidden.test(name))
    throw Error("Unexpected file in export: " + name);
  const content = readFileSync(file, "utf8");
  if (
    embedded.test(content) ||
    /(?:data:(?:video\/|model\/)|DATABASE_URL|PRIVATE KEY-----|sourceMappingURL=data:application\/json|[\w-]\.blend(?=["'])|TopCV\.vn-[0-9]+)/i.test(
      content,
    )
  )
    throw Error("Review generated payload: " + basename(file));
}
if (existsSync(".git")) {
  const tracked = execFileSync("git", ["ls-files", "-z"], {
    encoding: "utf8",
  }).split("\0");
  // Deleted legacy migrations no longer enter any build.
  for (const file of tracked)
    if (
      existsSync(file) &&
      ((forbidden.test(file) &&
        !(file.startsWith("public/") && studioFilms.has(file.slice(7)))) ||
        unlistedInput(file))
    )
      throw Error("Private tracked input: " + file);
  const history = execFileSync(
    "git",
    ["log", "--all", "--pretty=format:", "--name-only"],
    { encoding: "utf8" },
  );
  if (history.split("\n").some(unlistedInput))
    throw Error("Private identity format found in Git history");
}
for (const file of files("src")) {
  if (
    !/\.(?:ts|tsx|css|js)$/.test(file) ||
    embedded.test(readFileSync(file, "utf8"))
  )
    throw Error("Unexpected source asset: " + file);
}
console.log(output + " passed public asset validation");
