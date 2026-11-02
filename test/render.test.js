import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import opentype from "opentype.js";
import { PNG } from "pngjs";
import { fileURLToPath } from "node:url";
import { articleFromMarkdown } from "../src/extract.js";
import { fitBlock, textWidth } from "../src/fit-text.js";
import { loadAuthorPhoto } from "../src/photo.js";
import { FORMATS, renderPng } from "../src/render.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fixture = path.join(root, "test", "fixtures", "agents-dont-escape.pt-br.md");
const bold = opentype.loadSync(path.join(root, "assets", "fonts", "Inter-Bold.ttf"));
const medium = opentype.loadSync(path.join(root, "assets", "fonts", "Inter-Medium.ttf"));
const fonts = {
  bold,
  medium,
  boldData: fs.readFileSync(path.join(root, "assets", "fonts", "Inter-Bold.ttf")),
  mediumData: fs.readFileSync(path.join(root, "assets", "fonts", "Inter-Medium.ttf")),
};

function decode(png) {
  return PNG.sync.read(png);
}

function isWhite(image, x, y) {
  const index = (image.width * y + x) * 4;
  return image.data[index] >= 248 && image.data[index + 1] >= 248 && image.data[index + 2] >= 248;
}

function rowIsWhite(image, y) {
  for (let x = 0; x < image.width; x += 1) {
    if (!isWhite(image, x, y)) return false;
  }
  return true;
}

function hasAccent(image, y0, y1) {
  for (let y = y0; y < y1; y += 2) {
    for (let x = 0; x < image.width; x += 3) {
      const index = (image.width * y + x) * 4;
      const [r, g, b] = [image.data[index], image.data[index + 1], image.data[index + 2]];
      if (b > 180 && r < 80 && g < 140) return true;
    }
  }
  return false;
}

test("texto que passa do limite de linhas termina com reticências", () => {
  const text =
    "Esta descrição também é bem longa de propósito para ver a quebra, o encolhimento e as reticências quando o texto não cabe em quatro linhas no story sem invadir a área do sticker nem a assinatura do autor no rodapé da imagem.";
  const fit = fitBlock(medium, text, {
    maxWidth: 1056,
    maxSize: 26,
    minSize: 22,
    maxLines: 2,
    letterSpacingEm: -0.01,
    lineHeight: 1.4,
  });
  assert.equal(fit.lines.length, 2);
  assert.match(fit.lines.at(-1), /…$/);
  assert.doesNotMatch(fit.lines.join(" "), /rodapé/);
  for (const line of fit.lines) {
    assert.ok(textWidth(medium, line, fit.fontSize, fit.letterSpacing) <= 1056);
  }
});

test("título longo encolhe e cada linha cabe na largura", () => {
  const title =
    "Uma frase extremamente longa sobre arquitetura de agentes de inteligência artificial em sistemas distribuídos de produção com observabilidade e contenção";
  const fit = fitBlock(bold, title, {
    maxWidth: 920,
    maxSize: 76,
    minSize: 40,
    maxLines: 4,
    letterSpacingEm: -0.04,
    lineHeight: 1.18,
  });
  assert.ok(fit.lines.length >= 2 && fit.lines.length <= 4);
  for (const line of fit.lines) {
    assert.ok(textWidth(bold, line, fit.fontSize, fit.letterSpacing) <= 920);
  }
});

test("story, feed e linkedin saem no tamanho certo e o story respeita a zona segura", async () => {
  const article = articleFromMarkdown(fs.readFileSync(fixture, "utf8"), fixture);
  const photo = await loadAuthorPhoto();
  for (const format of Object.keys(FORMATS)) {
    const png = await renderPng(article, photo, format, fonts);
    const image = decode(png);
    assert.equal(image.width, FORMATS[format].width);
    assert.equal(image.height, FORMATS[format].height);
  }

  const story = decode(await renderPng(article, photo, "story", fonts));
  assert.equal(rowIsWhite(story, 0), false);
  for (let y = 16; y < 250; y += 1) assert.equal(rowIsWhite(story, y), true, `tinta na zona de cima, y=${y}`);
  for (let y = 1920 - 340; y < 1920; y += 1) assert.equal(rowIsWhite(story, y), true, `tinta na zona de baixo, y=${y}`);
  assert.equal(hasAccent(story, 400, 1500), true);

  const long = {
    ...article,
    title:
      "Uma frase extremamente longa sobre arquitetura de agentes de inteligência artificial em sistemas distribuídos de produção com observabilidade e contenção",
    description: "Descrição ".repeat(40),
    tags: ["Arquitetura", "Observabilidade", "Microservices", "PHP"],
    series: "Arquitetura Amigável à IA",
  };
  const longStory = decode(await renderPng(long, photo, "story", fonts));
  for (let y = 16; y < 250; y += 1) assert.equal(rowIsWhite(longStory, y), true, `título longo na zona de cima, y=${y}`);
  for (let y = 1920 - 340; y < 1920; y += 1) {
    assert.equal(rowIsWhite(longStory, y), true, `título longo na zona de baixo, y=${y}`);
  }
});
