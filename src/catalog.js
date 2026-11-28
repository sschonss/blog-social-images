import fs from "node:fs";
import path from "node:path";
import { articleFromMarkdown, parseFrontMatter, slugify } from "./extract.js";

export function buildCatalog(contentDir, now = new Date()) {
  const articles = [];
  for (const entry of fs.readdirSync(contentDir, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith(".md") || entry.name.startsWith("_index.")) continue;
    const markdown = fs.readFileSync(path.join(contentDir, entry.name), "utf8");
    const metadata = parseFrontMatter(markdown);
    if (String(metadata.draft).toLowerCase() === "true") continue;
    const article = articleFromMarkdown(markdown, entry.name);
    if (!article.title) throw new Error(`Artigo sem título: ${entry.name}`);
    const date = article.date
      ? new Date(/^\d{4}-\d{2}-\d{2}$/.test(article.date) ? `${article.date}T00:00:00-03:00` : article.date)
      : null;
    if (date && Number.isNaN(date.getTime())) throw new Error(`Data inválida: ${entry.name}`);
    if (date && date > now) continue;
    if (metadata.slug) article.slug = slugify(metadata.slug);
    const prefix = article.lang === "pt-br" ? "/pt-br" : "";
    article.source = new URL(metadata.url || `${prefix}/posts/${article.slug}/`, "https://luizschons.com").href;
    if (articles.some((item) => item.source === article.source)) {
      throw new Error(`URL de artigo duplicada: ${article.source}`);
    }
    articles.push(article);
  }
  if (!articles.length) throw new Error("Nenhum artigo publicado encontrado.");
  return articles.sort((a, b) => b.date.localeCompare(a.date) || a.source.localeCompare(b.source));
}
