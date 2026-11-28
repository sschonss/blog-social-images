export function findArticle(articles, input) {
  const url = new URL(input);
  url.search = "";
  url.hash = "";
  url.pathname = `${url.pathname.replace(/\/+$/, "")}/`;
  const article = articles.find((item) => item.source === url.href);
  if (!article) throw new Error("Artigo não encontrado na lista publicada. Confira a URL ou aguarde a atualização diária.");
  return article;
}

export function generationUrl(base, article, format, title, description) {
  const url = new URL(base);
  url.search = "";
  url.hash = "";
  url.searchParams.set("article", article.source);
  url.searchParams.set("format", format);
  if (title !== article.title) url.searchParams.set("title", title);
  if (description !== article.description) url.searchParams.set("description", description);
  return url.href;
}
