import { readFileSync, writeFileSync } from "node:fs";

// Ship the prerendered content, inline styles and native controls without a client runtime.
const css = readFileSync("src/app/globals.css", "utf8");
for (const path of [
  "out/index.html",
  "out/vi/index.html",
  "out/ru/index.html",
  "out/en/index.html",
]) {
  const markup = readFileSync(path, "utf8");
  const head = markup
    .slice(0, markup.indexOf("</head>"))
    .replace(/<script[^>]*>[\s\S]*?<\/script>/g, "")
    .replace(/<link[^>]*_next[^>]*>/g, "");
  const main = markup.match(/<main id="top"[\s\S]*?<\/main>/)?.[0];
  if (!main?.includes("<script>"))
    throw Error("The studio controller is missing from " + path);
  writeFileSync(
    path,
    head +
      '<link rel="icon" href="/favicon.ico"><style>' +
      css +
      "</style></head><body>" +
      main +
      "</body></html>",
  );
}
