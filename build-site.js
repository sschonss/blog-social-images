import fs from "node:fs";
import path from "node:path";
import { build } from "esbuild";
import { buildCatalog } from "./src/catalog.js";

const contentDir = process.argv[2];
if (!contentDir) throw new Error("Informe a pasta content/posts do sschonss/meu-blog: npm run build -- <pasta>");
const catalog = buildCatalog(path.resolve(contentDir));
const outDir = "dist";
fs.mkdirSync(outDir, { recursive: true });
fs.cpSync("web", outDir, { recursive: true });
fs.cpSync("assets", path.join(outDir, "assets"), { recursive: true });
fs.writeFileSync(path.join(outDir, "articles.json"), JSON.stringify(catalog));
await build({
  entryPoints: ["web/app.js"],
  bundle: true,
  format: "esm",
  platform: "browser",
  target: ["es2022"],
  outfile: path.join(outDir, "app.js"),
  minify: true,
  define: {
    "process.env.NODE_ENV": '"production"',
    "process.env.SATORI_STANDALONE": '"0"',
    "process.env.JEST_WORKER_ID": "undefined",
  },
});
console.log(`Site gerado em dist/ com ${catalog.length} artigos.`);
