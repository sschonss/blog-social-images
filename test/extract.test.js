import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { articleFromHtml, articleFromMarkdown, parseFrontMatter, slugFromUrl } from "../src/extract.js";
import { formatDate, normalizeLang } from "../src/labels.js";

const fixture = path.join(path.dirname(fileURLToPath(import.meta.url)), "fixtures", "agents-dont-escape.pt-br.md");

test("lê front matter do Hugo e o idioma pelo nome do arquivo", () => {
  const article = articleFromMarkdown(fs.readFileSync(fixture, "utf8"), fixture);
  assert.equal(article.title, "Agentes não fogem: a gente deixa a porta aberta");
  assert.match(article.description, /Hugging Face/);
  assert.equal(article.date, "2026-10-26");
  assert.deepEqual(article.tags, ["IA", "Arquitetura", "Observabilidade"]);
  assert.equal(article.lang, "pt-br");
  assert.equal(article.slug, "agents-dont-escape");
  assert.equal(article.series, "");
});

test("markdown em inglês e série em lista", () => {
  const markdown = `---
title: "Design for Failure"
date: 2026-10-15
description: "Retries, fallbacks and sagas."
series:
  - AI-Friendly Architecture
tags:
  - Architecture
---
`;
  const article = articleFromMarkdown(markdown, "/tmp/design-for-failure.md");
  assert.equal(article.lang, "en");
  assert.equal(article.slug, "design-for-failure");
  assert.equal(article.series, "AI-Friendly Architecture");
  assert.deepEqual(article.tags, ["Architecture"]);
});

test("extrai título, descrição, data, tags, série e idioma do HTML", () => {
  const html = `<!doctype html><html lang=pt-br><head>
<meta property="og:title" content="Agentes não fogem: a gente deixa a porta aberta">
<meta property="og:description" content="Um lab &amp; um .env.">
<meta property="og:locale" content="pt_BR">
<meta property="article:published_time" content="2026-10-26T00:00:00-03:00">
<meta itemprop=keywords content="IA,Arquitetura,Observabilidade">
</head><body><div class=article-meta><a href=/pt-br/series/x/>Série: Arquitetura Amigável à IA</a></div></body></html>`;
  const article = articleFromHtml(html, "https://luizschons.com/pt-br/posts/agents-dont-escape/");
  assert.equal(article.title, "Agentes não fogem: a gente deixa a porta aberta");
  assert.equal(article.description, "Um lab & um .env.");
  assert.equal(article.date, "2026-10-26T00:00:00-03:00");
  assert.deepEqual(article.tags, ["IA", "Arquitetura", "Observabilidade"]);
  assert.equal(article.series, "Arquitetura Amigável à IA");
  assert.equal(article.lang, "pt-br");
  assert.equal(article.slug, "agents-dont-escape");
});

test("data e idioma", () => {
  assert.equal(formatDate("2026-10-26T00:00:00-03:00", "pt-br"), "26 out 2026");
  assert.equal(formatDate("2026-10-26", "en"), "Oct 26, 2026");
  assert.equal(normalizeLang("pt_BR"), "pt-br");
  assert.equal(normalizeLang("en-US"), "en");
  assert.equal(slugFromUrl("https://luizschons.com/posts/design-for-failure/"), "design-for-failure");
  assert.deepEqual(parseFrontMatter("---\ntitle: 'A'\n---\n").title, "A");
});
