import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { buildCatalog } from "../src/catalog.js";
import { findArticle, generationUrl } from "../web/links.js";

function content(t, files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "social-catalog-"));
  t.after(() => fs.rmSync(dir, { recursive: true }));
  for (const [name, markdown] of Object.entries(files)) fs.writeFileSync(path.join(dir, name), markdown);
  return dir;
}

test("catálogo inclui idiomas e exclui índices, rascunhos e datas futuras no fuso do blog", (t) => {
  const dir = content(t, {
    "_index.md": "---\ntitle: Articles\n---",
    "post.md": "---\ntitle: English\ndate: 2026-10-01\n---",
    "post.pt-br.md": "---\ntitle: Português\ndate: 2026-10-02\n---",
    "draft.md": "---\ntitle: Draft\ndraft: true\n---",
    "future.md": "---\ntitle: Future\ndate: 2026-10-03\n---",
  });
  const articles = buildCatalog(dir, new Date("2026-10-03T02:59:59Z"));
  assert.deepEqual(articles.map((article) => article.source), [
    "https://luizschons.com/pt-br/posts/post/",
    "https://luizschons.com/posts/post/",
  ]);
  assert.equal(buildCatalog(dir, new Date("2026-10-03T03:00:00Z")).length, 3);
});

test("catálogo respeita slug e URL explícitos e rejeita metadados inválidos", (t) => {
  const dir = content(t, {
    "post.md": "---\ntitle: Post\nslug: custom\n---",
    "other.pt-br.md": "---\ntitle: Outro\nurl: /pt-br/especial/\n---",
  });
  assert.deepEqual(new Set(buildCatalog(dir).map((article) => article.source)), new Set([
    "https://luizschons.com/posts/custom/",
    "https://luizschons.com/pt-br/especial/",
  ]));
  fs.writeFileSync(path.join(dir, "bad.md"), "---\ntitle: Bad\ndate: yesterday\n---");
  assert.throws(() => buildCatalog(dir), /Data inválida/);
});

test("catálogo rejeita lista vazia e URLs duplicadas", (t) => {
  assert.throws(() => buildCatalog(content(t, { "_index.md": "---\ntitle: Articles\n---" })), /Nenhum artigo/);
  const dir = content(t, {
    "one.md": "---\ntitle: One\nslug: same\n---",
    "two.md": "---\ntitle: Two\nslug: same\n---",
  });
  assert.throws(() => buildCatalog(dir), /URL de artigo duplicada/);
});

test("URL compartilhável preserva artigo, formato e personalização sem parâmetros antigos", () => {
  const article = {
    source: "https://luizschons.com/pt-br/posts/post/",
    title: "Título",
    description: "Resumo",
  };
  const url = new URL(generationUrl(
    "https://sschonss.github.io/blog-social-images/?old=1#preview", article, "story", "Novo & título", "",
  ));
  assert.equal(url.pathname, "/blog-social-images/");
  assert.equal(url.searchParams.get("article"), article.source);
  assert.equal(url.searchParams.get("format"), "story");
  assert.equal(url.searchParams.get("title"), "Novo & título");
  assert.equal(url.searchParams.get("description"), "");
  assert.equal(url.searchParams.has("old"), false);
  assert.equal(url.hash, "");
  assert.equal(findArticle([article], `${article.source.slice(0, -1)}?utm_source=test#heading`), article);
  assert.throws(() => findArticle([article], "https://example.com/pt-br/posts/post/"), /Artigo não encontrado/);
  assert.throws(() => findArticle([article], "not-a-url"), TypeError);
});
