import opentype from "opentype.js";
import { FORMATS, outputFileName, renderSvg } from "../src/render-svg.js";
import { findArticle, generationUrl } from "./links.js";
import { githubMarkdownUrl, loadGithubMarkdown } from "./markdown.js";

const form = document.querySelector("#generator");
const articleSelect = document.querySelector("#article");
const urlInput = document.querySelector("#article-url");
const titleInput = document.querySelector("#title");
const descriptionInput = document.querySelector("#description");
const formatSelect = document.querySelector("#format");
const button = document.querySelector("#generate");
const loadButton = document.querySelector("#load-url");
const permalink = document.querySelector("#permalink");
const status = document.querySelector("#status");
const results = document.querySelector("#results");
let articles = [];
let resources;
const previewUrls = [];

function report(message, error = false) {
  status.textContent = message;
  status.dataset.error = String(error);
}

async function fetchResource(url, type) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Não consegui carregar ${url} (HTTP ${response.status}).`);
  return response[type]();
}

function readDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Não consegui ler a foto do autor."));
    reader.readAsDataURL(blob);
  });
}

async function loadResources() {
  const [boldData, mediumData, photoBlob] = await Promise.all([
    fetchResource("./assets/fonts/Inter-Bold.ttf", "arrayBuffer"),
    fetchResource("./assets/fonts/Inter-Medium.ttf", "arrayBuffer"),
    fetchResource("./assets/author.jpg", "blob"),
  ]);
  return {
    fonts: { boldData, mediumData, bold: opentype.parse(boldData), medium: opentype.parse(mediumData) },
    photo: await readDataUrl(photoBlob),
  };
}

async function svgToPng(svg, format) {
  const svgUrl = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  try {
    const image = new Image();
    image.src = svgUrl;
    await image.decode();
    const canvas = document.createElement("canvas");
    Object.assign(canvas, FORMATS[format]);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Este navegador não oferece geração de imagens via Canvas.");
    context.drawImage(image, 0, 0);
    return await new Promise((resolve, reject) => {
      canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Não consegui gerar o PNG.")), "image/png");
    });
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}

function clearResults() {
  results.replaceChildren();
  for (const url of previewUrls) URL.revokeObjectURL(url);
  previewUrls.length = 0;
}

function selectedArticle() {
  const article = articles.find((item) => item.source === articleSelect.value);
  if (!article) throw new Error("Selecione ou carregue um artigo.");
  return article;
}

async function resolveInput() {
  const input = urlInput.value.trim();
  const rawUrl = githubMarkdownUrl(input);
  const existing = rawUrl ? articles.find((article) => article.source === rawUrl) : findArticle(articles, input);
  const article = existing || await loadGithubMarkdown(input);
  if (!existing) {
    articles.push(article);
    const option = document.createElement("option");
    option.value = article.source;
    option.textContent = `[${article.lang}] ${article.title} (GitHub)`;
    articleSelect.append(option);
  }
  if (article.source !== articleSelect.value) selectArticle(article);
  return article;
}

function setBusy(busy) {
  for (const control of form.elements) control.disabled = busy;
}

function updateLink() {
  permalink.href = generationUrl(location.href, selectedArticle(), formatSelect.value, titleInput.value, descriptionInput.value);
  permalink.hidden = false;
}

function selectArticle(article) {
  clearResults();
  articleSelect.value = article.source;
  urlInput.value = article.source;
  titleInput.value = article.title;
  descriptionInput.value = article.description;
  updateLink();
}

async function generate() {
  setBusy(true);
  clearResults();
  try {
    report("Carregando artigo...");
    await resolveInput();
    const article = { ...selectedArticle(), title: titleInput.value.trim(), description: descriptionInput.value.trim() };
    if (!article.title) throw new Error("Informe o título da imagem.");
    const formats = formatSelect.value === "all" ? Object.keys(FORMATS) : [formatSelect.value];
    if (formats.some((format) => !Object.hasOwn(FORMATS, format))) throw new Error("Formato inválido.");
    report("Carregando fontes e foto...");
    if (!resources) resources = await loadResources();
    for (const format of formats) {
      report(`Gerando ${format}...`);
      const svg = await renderSvg(article, resources.photo, format, resources.fonts);
      const blob = await svgToPng(svg, format);
      const url = URL.createObjectURL(blob);
      previewUrls.push(url);
      const card = document.createElement("article");
      card.className = "result";
      const heading = document.createElement("h2");
      heading.textContent = `${format} · ${FORMATS[format].width} × ${FORMATS[format].height}`;
      const image = document.createElement("img");
      image.src = url;
      image.alt = `${format}: ${article.title}`;
      const download = document.createElement("a");
      download.href = url;
      download.download = outputFileName(format, article);
      download.className = "download";
      download.textContent = "Baixar PNG";
      card.append(heading, image, download);
      results.append(card);
    }
    updateLink();
    history.replaceState(null, "", permalink.href);
    report("Imagens prontas. Clique em Baixar PNG para salvar.");
  } catch (error) {
    clearResults();
    report(error.message, true);
  } finally {
    setBusy(false);
  }
}

articleSelect.addEventListener("change", () => {
  selectArticle(selectedArticle());
  report("Artigo selecionado. Clique em Gerar imagens.");
});
loadButton.addEventListener("click", async () => {
  setBusy(true);
  try {
    report("Carregando Markdown...");
    await resolveInput();
    report("Artigo carregado. Ajuste o texto ou clique em Gerar imagens.");
  } catch (error) {
    clearResults();
    report(error.message, true);
  } finally {
    setBusy(false);
  }
});
for (const control of [titleInput, descriptionInput, formatSelect]) control.addEventListener("input", updateLink);
form.addEventListener("submit", (event) => {
  event.preventDefault();
  void generate();
});

async function init() {
  try {
    articles = await fetchResource("./articles.json", "json");
    if (!articles.length) throw new Error("A lista de artigos está vazia.");
    articleSelect.replaceChildren(...articles.map((article) => {
      const option = document.createElement("option");
      option.value = article.source;
      option.textContent = `[${article.lang}] ${article.title}`;
      return option;
    }));
    selectArticle(articles[0]);
    const params = new URLSearchParams(location.search);
    const format = params.get("format") || "all";
    if (format !== "all" && !Object.hasOwn(FORMATS, format)) throw new Error("Formato inválido na URL.");
    formatSelect.value = format;
    if (params.has("article")) {
      urlInput.value = params.get("article");
      await resolveInput();
    }
    if (params.has("title")) titleInput.value = params.get("title");
    if (params.has("description")) descriptionInput.value = params.get("description");
    updateLink();
    report(`${articles.length} artigos disponíveis. Escolha um para gerar as imagens.`);
    if (params.has("article")) await generate();
  } catch (error) {
    report(error.message, true);
  } finally {
    if (articles.length) setBusy(false);
  }
}

void init();
