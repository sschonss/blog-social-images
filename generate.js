#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import opentype from "opentype.js";
import { fileURLToPath } from "node:url";
import { loadArticle } from "./src/extract.js";
import { normalizeLang } from "./src/labels.js";
import { loadAuthorPhoto } from "./src/photo.js";
import { FORMATS, outputFileName, renderPng } from "./src/render.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)));
const boldPath = path.join(root, "assets", "fonts", "Inter-Bold.ttf");
const mediumPath = path.join(root, "assets", "fonts", "Inter-Medium.ttf");

function printHelp() {
  console.log(`Gera imagens de divulgação de um artigo do luizschons.com.

Uso:
  npm run generate -- <url-ou-arquivo.md> [opções]

Opções:
  --out <dir>            Pasta de saída (padrão: out)
  --lang <pt-br|en>      Força o idioma dos rótulos
  --photo <arquivo>      Foto do autor no lugar do cache local
  --refresh-photo        Baixa de novo a foto do Sessionize
  --formats <lista>      story, feed, linkedin (padrão: os três)
  --guides               Desenha a zona segura do story
  --title <texto>        Troca o título do artigo na imagem
  --description <texto>  Troca a descrição (resumo) do artigo na imagem

Exemplos:
  npm run generate -- https://luizschons.com/pt-br/posts/agents-dont-escape/
  npm run generate -- ./artigo.pt-br.md --formats story
`);
}

function parseArgs(argv) {
  const options = {
    input: "",
    lang: "",
    title: "",
    description: "",
    photo: "",
    outDir: "out",
    formats: Object.keys(FORMATS),
    guides: false,
    refreshPhoto: false,
    help: false,
  };
  const args = argv.slice(2);
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    const next = () => {
      const value = args[i + 1];
      if (!value || value.startsWith("--")) throw new Error(`Faltou o valor de ${arg}.`);
      i += 1;
      return value;
    };
    if (arg === "--help" || arg === "-h") options.help = true;
    else if (arg === "--lang") options.lang = next();
    else if (arg === "--title") options.title = next();
    else if (arg === "--description") options.description = next();
    else if (arg === "--photo") options.photo = next();
    else if (arg === "--out") options.outDir = next();
    else if (arg === "--formats") {
      options.formats = next()
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
    } else if (arg === "--guides") options.guides = true;
    else if (arg === "--refresh-photo") options.refreshPhoto = true;
    else if (!arg.startsWith("--") && !options.input) options.input = arg;
    else throw new Error(`Argumento desconhecido: ${arg}`);
  }
  return options;
}

function loadFonts() {
  for (const filePath of [boldPath, mediumPath]) {
    if (!fs.existsSync(filePath)) throw new Error(`Fonte ausente: ${path.relative(root, filePath)}`);
  }
  return {
    bold: opentype.loadSync(boldPath),
    medium: opentype.loadSync(mediumPath),
    boldData: fs.readFileSync(boldPath),
    mediumData: fs.readFileSync(mediumPath),
  };
}

async function main() {
  const options = parseArgs(process.argv);
  if (options.help || !options.input) {
    printHelp();
    process.exit(options.help ? 0 : 1);
  }

  for (const format of options.formats) {
    if (!FORMATS[format]) {
      throw new Error(`Formato desconhecido: ${format}. Use story, feed ou linkedin.`);
    }
  }

  const article = await loadArticle(options.input);
  if (options.lang) article.lang = normalizeLang(options.lang);
  if (options.title) article.title = options.title.trim();
  if (options.description) article.description = options.description.trim();
  if (!article.title) throw new Error("Não encontrei o título do artigo.");

  const photo = await loadAuthorPhoto({ photo: options.photo, refresh: options.refreshPhoto });
  const fonts = loadFonts();
  const outDir = path.resolve(options.outDir);
  fs.mkdirSync(outDir, { recursive: true });

  console.log(`Título: ${article.title}`);
  console.log(`Idioma: ${article.lang}`);
  if (article.date) console.log(`Data: ${article.date}`);
  if (article.series) console.log(`Série: ${article.series}`);
  if (article.tags.length) console.log(`Tags: ${article.tags.join(", ")}`);

  for (const format of options.formats) {
    const png = await renderPng(article, photo, format, fonts, { guides: options.guides && format === "story" });
    const fileName = outputFileName(format, article);
    const filePath = path.join(outDir, fileName);
    fs.writeFileSync(filePath, png);
    console.log(filePath);
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
