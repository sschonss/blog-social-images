import test from "node:test";
import assert from "node:assert/strict";
import { githubMarkdownUrl, loadGithubMarkdown } from "../web/markdown.js";

test("converte URLs blob e Raw, mantendo refs e descartando parâmetros de navegação", () => {
  const raw = "https://raw.githubusercontent.com/sschonss/meu-blog/main/content/posts/post.pt-br.md";
  assert.equal(githubMarkdownUrl("https://github.com/sschonss/meu-blog/blob/main/content/posts/post.pt-br.md?plain=1#title"), raw);
  assert.equal(githubMarkdownUrl(`${raw}?token=discarded`), raw);
  assert.equal(githubMarkdownUrl("https://github.com/user/repo/blob/feature/topic/post.md"),
    "https://raw.githubusercontent.com/user/repo/feature/topic/post.md");
  assert.equal(githubMarkdownUrl("https://luizschons.com/posts/post/"), null);
  assert.throws(() => githubMarkdownUrl("http://github.com/user/repo/blob/main/post.md"), /HTTPS/);
  assert.throws(() => githubMarkdownUrl("https://github.com/user/repo/tree/main"), /arquivo Markdown/);
  assert.throws(() => githubMarkdownUrl("https://github.com/user/repo/blob/main/photo.jpg"), /arquivo \.md/);
});

test("carrega front matter de Markdown público sem depender do catálogo", async () => {
  let requested;
  const article = await loadGithubMarkdown("https://github.com/user/repo/blob/main/post.pt-br.md", async (url) => {
    requested = url;
    return new Response("---\ntitle: 'Um artigo & uma imagem'\ndescription: Resumo\ndate: 2026-10-26\ntags: [IA, PHP]\n---\nTexto");
  });
  assert.equal(requested, "https://raw.githubusercontent.com/user/repo/main/post.pt-br.md");
  assert.equal(article.source, requested);
  assert.equal(article.title, "Um artigo & uma imagem");
  assert.equal(article.description, "Resumo");
  assert.equal(article.lang, "pt-br");
  assert.equal(article.slug, "post");
  assert.deepEqual(article.tags, ["IA", "PHP"]);
});

test("expõe erros HTTP, rede e ausência de título", async () => {
  const url = "https://raw.githubusercontent.com/user/repo/main/post.md";
  await assert.rejects(loadGithubMarkdown(url, async () => new Response("not found", { status: 404 })), /HTTP 404/);
  await assert.rejects(loadGithubMarkdown(url, async () => new Response("# Sem front matter")), /front matter YAML/);
  await assert.rejects(loadGithubMarkdown(url, async () => { throw new Error("network error"); }), /network error/);
});
