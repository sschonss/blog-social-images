import fs from "node:fs";
import path from "node:path";
import { articleFromHtml, articleFromMarkdown } from "./article.js";

export * from "./article.js";

export async function loadArticle(input) {
  if (/^https?:\/\//i.test(input)) {
    const response = await fetch(input, {
      redirect: "follow",
      signal: AbortSignal.timeout(20000),
      headers: { "user-agent": "blog-social-images/1.0", accept: "text/html,text/markdown,*/*" },
    });
    if (!response.ok) {
      throw new Error(`Não consegui baixar ${input} (HTTP ${response.status}).`);
    }
    const body = await response.text();
    if (body.trimStart().startsWith("---")) return articleFromMarkdown(body, input);
    return articleFromHtml(body, input);
  }

  const filePath = path.resolve(input);
  if (!fs.existsSync(filePath)) throw new Error(`Arquivo não encontrado: ${input}`);
  return articleFromMarkdown(fs.readFileSync(filePath, "utf8"), filePath);
}
