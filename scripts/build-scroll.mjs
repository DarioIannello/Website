import { build } from "esbuild";
import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const check = process.argv.includes("--check");
const result = await build({
  absWorkingDir: root,
  entryPoints: ["src/scroll/index.jsx"],
  outfile: "js/scroll-provider.js",
  bundle: true,
  minify: true,
  format: "iife",
  target: ["es2020"],
  jsx: "automatic",
  define: { "process.env.NODE_ENV": '"production"' },
  legalComments: "linked",
  write: false,
  metafile: true,
});
const changed = [];
async function output(relative, bytes) {
  const target = path.join(root, relative);
  const contents = Buffer.from(bytes);
  const existing = await fs.readFile(target).catch(() => null);
  if (existing?.equals(contents)) return;
  if (check) { changed.push(relative); return; }
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, contents);
}
const js = result.outputFiles.find((file) => file.path.endsWith(".js"));
const css = result.outputFiles.find((file) => file.path.endsWith(".css"));
if (!Object.keys(result.metafile.inputs).some((file) => /lenis-react/.test(file))) throw new Error("Official lenis/react integration missing from bundle");
if (gzipSync(js.contents).length > 100_000) throw new Error("Scroll JS exceeds the 100 KB gzip budget");
for (const file of result.outputFiles) {
  const name = path.basename(file.path);
  await output(name.endsWith(".css") ? "css/scroll-provider.css" : "js/" + name, file.contents);
}

let licenses = "KRL scroll provider — third-party dependencies\n\n";
const versions = {};
for (const name of ["lenis", "react", "react-dom"]) {
  const pkg = JSON.parse(await fs.readFile(path.join(root, "node_modules", name, "package.json"), "utf8"));
  versions[name] = pkg.version;
  licenses += `===== ${name} ${pkg.version} =====\n` + await fs.readFile(path.join(root, "node_modules", name, "LICENSE"), "utf8") + "\n\n";
}
await output("resources/licenses/scroll-dependencies.txt", licenses);

async function htmlFiles(directory) {
  const files = [];
  for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await htmlFiles(file));
    else if (entry.name.endsWith(".html")) files.push(file);
  }
  return files.sort();
}
const pages = [path.join(root, "index.html"), ...await htmlFiles(path.join(root, "pages"))];
for (const file of pages) {
  let html = await fs.readFile(file, "utf8");
  html = html.replace(/\s*<!-- KRL scroll styles -->[\s\S]*?<!-- \/KRL scroll styles -->/g, "");
  html = html.replace(/\s*<!-- KRL scroll provider -->[\s\S]*?<!-- \/KRL scroll provider -->/g, "");
  html = html.replace(/\s*<\/head>/, '\n    <!-- KRL scroll styles -->\n    <link rel="stylesheet" href="/css/scroll-provider.css" />\n    <!-- /KRL scroll styles -->\n  </head>');
  html = html.replace(/\s*<\/body>/, '\n    <!-- KRL scroll provider -->\n    <div id="krl-scroll-root" hidden></div>\n    <script src="/js/scroll-provider.js" defer></script>\n    <!-- /KRL scroll provider -->\n  </body>');
  await output(path.relative(root, file), html);
}
const manifest = {
  dependencies: versions,
  htmlPages: pages.length,
  jsBytes: js.contents.length,
  jsGzipBytes: gzipSync(js.contents).length,
  cssBytes: css.contents.length,
  cssGzipBytes: gzipSync(css.contents).length,
  sha256: createHash("sha256").update(js.contents).digest("hex"),
};
await output("data/scroll-build.json", JSON.stringify(manifest, null, 2) + "\n");
if (changed.length) throw new Error("Generated scroll files are stale; run npm run build:\n" + changed.join("\n"));

if (!check) {
  // Publish only static site files. Source, tests, node_modules and private
  // authoring files do not belong in the production artifact.
  const dist = path.join(root, "dist");
  await fs.rm(dist, { recursive: true, force: true });
  await fs.mkdir(dist, { recursive: true });
  for (const directory of ["css", "js", "data", "pages", "resources"]) {
    await fs.cp(path.join(root, directory), path.join(dist, directory), { recursive: true });
  }
  for (const entry of await fs.readdir(root, { withFileTypes: true })) {
    if (!entry.isFile()) continue;
    if (/\.(?:html|png|jpg|jpeg|webp|svg|ico|xml)$/.test(entry.name) || ["robots.txt", "_redirects", "_headers", "CNAME", ".nojekyll"].includes(entry.name))
      await fs.copyFile(path.join(root, entry.name), path.join(dist, entry.name));
  }
}
console.log(JSON.stringify({ mode: check ? "check" : "production", ...manifest, output: check ? "verified" : "dist/" }));
