import { build } from "esbuild";
export const dynamic = "force-static";

export async function GET() {
  const result = await build({
    entryPoints: ["src/devices.ts"],
    bundle: true,
    write: false,
    format: "esm",
    platform: "browser",
    minify: true,
    target: "es2020",
  });
  return new Response(result.outputFiles[0].text, {
    headers: { "Content-Type": "text/javascript; charset=utf-8" },
  });
}
