import { articleFromMarkdown } from "../src/article.js";

export function githubMarkdownUrl(input) {
  const url = new URL(input);
  if (!["github.com", "raw.githubusercontent.com"].includes(url.hostname)) return null;
  if (url.protocol !== "https:" || url.username || url.password || url.port) {
    throw new Error("Use uma URL HTTPS pública do GitHub, sem credenciais.");
  }
  const parts = url.pathname.split("/").filter(Boolean);
  if (url.hostname === "github.com") {
    if (parts.length < 5 || parts[2] !== "blob") throw new Error("Use o link de um arquivo Markdown: github.com/autor/repo/blob/branch/artigo.md.");
    parts.splice(2, 1);
  }
  if (parts.length < 4 || !/\.md$/i.test(parts.at(-1))) throw new Error("A URL deve apontar para um arquivo .md.");
  return `https://raw.githubusercontent.com/${parts.join("/")}`;
}

export async function loadGithubMarkdown(input, fetcher = fetch) {
  const rawUrl = githubMarkdownUrl(input);
  if (!rawUrl) throw new Error("Informe uma URL de Markdown do GitHub.");
  const response = await fetcher(rawUrl, { signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error(`Não consegui baixar o Markdown (HTTP ${response.status}). Verifique se o arquivo e o repositório são públicos.`);
  const article = articleFromMarkdown(await response.text(), decodeURIComponent(new URL(rawUrl).pathname));
  if (!article.title) throw new Error("O Markdown precisa de front matter YAML com o campo title.");
  article.source = rawUrl;
  return article;
}
