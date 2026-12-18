// Local, single-file review. Neither input nor output belongs in the web root.
import { readFileSync, writeFileSync, mkdirSync, realpathSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve, sep } from "node:path";

const path = join(homedir(), ".local/share/ntm-portfolio-private");
mkdirSync(path, { recursive: true, mode: 0o700 });
const folder = realpathSync(path);
const target = join(folder, "desk");
mkdirSync(target, { recursive: true, mode: 0o700 });
if (
  !realpathSync(target).startsWith(folder + sep) ||
  folder.startsWith(resolve(".") + sep)
) {
  throw Error("The preview must stay outside the site.");
}
const assets = JSON.parse(readFileSync("scripts/assets.json", "utf8"));
const locales = ["vi", "en", "ru"];
const pages = locales.map((lang) =>
  readFileSync("out/" + lang + "/index.html", "utf8"),
);
const controller = pages[0].match(/<script>([\s\S]*?)<\/script>/)[1];
const bodies = pages.map(
  (page) => page.match(/<main[\s\S]*?(?=<script>)/)[0] + "</main>",
);
const head = pages[0]
  .split("<body>")[0]
  .replace(/<link rel="(?:preload|alternate)"[^>]+>/g, "");
const templates = locales
  .slice(1)
  .map(
    (lang, i) => '<template id="' + lang + '">' + bodies[i + 1] + "</template>",
  )
  .join("");
let markup =
  head +
  "<body>" +
  bodies[0] +
  templates +
  `<script>
 const language=location.hash.slice(1);
 if(["en","ru"].includes(language)){
   document.documentElement.lang=language;
   document.querySelector("main").replaceWith(document.getElementById(language).content.cloneNode(true));
 }
 addEventListener("hashchange",()=>{if(["#en","#vi","#ru"].includes(location.hash))location.reload()});
` +
  controller +
  "</script></body></html>";
for (const lang of locales)
  markup = markup.replaceAll('href="/' + lang + '/"', 'href="#' + lang + '"');
const motion = readFileSync("public/studio-motion.mp4").toString("base64");
const model = readFileSync("public/devices.glb").toString("base64");
const viewerBundle = readFileSync("out/viewer.js").toString("base64");
markup = markup
  .replace("<script>", "<script>\n")
  .replace(
    controller,
    'document.querySelector(".desk").dataset.film="data:video/mp4;base64,' +
      motion +
      '";\n' +
      'document.querySelector("main").dataset.viewer="data:text/javascript;base64,' +
      viewerBundle +
      '";\ndocument.querySelectorAll(".device").forEach(node=>node.dataset.model="data:model/gltf-binary;base64,' +
      model +
      '");\n' +
      controller,
  );
const mime = {
  woff2: "font/woff2",
  webp: "image/webp",
  pdf: "application/pdf",
  ico: "image/x-icon",
};
for (const file of Object.keys(assets)) {
  const media = mime[file.split(".").pop()];
  if (media)
    markup = markup.replaceAll(
      "/" + file,
      "data:" +
        media +
        ";base64," +
        readFileSync("public/" + file).toString("base64"),
    );
}
writeFileSync(join(target, "index.html"), markup, { mode: 0o600 });
console.log("Local preview", join(target, "index.html"));
