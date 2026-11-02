import fs from "node:fs";
import path from "node:path";
import { normalizeLang } from "./labels.js";

const ENTITIES = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&apos;": "'",
  "&nbsp;": " ",
};

export function decodeHtml(value) {
  return String(value || "").replace(/&(?:amp|lt|gt|quot|apos|nbsp|#39);/g, (entity) => ENTITIES[entity] || entity);
}

export function slugify(value) {
  const slug = String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
  return slug || "artigo";
}

export function slugFromUrl(url) {
  const { pathname } = new URL(url);
  const parts = pathname.split("/").filter(Boolean);
  return slugify(parts.at(-1) || "artigo");
}

function unquote(value) {
  const text = String(value ?? "").trim();
  if (
    (text.startsWith("'") && text.endsWith("'")) ||
    (text.startsWith('"') && text.endsWith('"'))
  ) {
    return text.slice(1, -1).replace(/\\"/g, '"').replace(/\\'/g, "'");
  }
  return text;
}

function asList(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean);
  return [String(value).trim()].filter(Boolean);
}

/** Front matter simples do Hugo: escalares entre aspas e listas inline ou em bloco. */
export function parseFrontMatter(markdown) {
  const match = String(markdown || "").match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return {};
  const data = {};
  const lines = match[1].split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const field = line.match(/^([A-Za-z0-9_]+):\s*(.*)$/);
    if (!field) continue;
    const key = field[1];
    const raw = field[2].trim();
    if (raw.startsWith("[") && raw.endsWith("]")) {
      data[key] = raw
        .slice(1, -1)
        .split(",")
        .map((item) => unquote(item))
        .filter(Boolean);
      continue;
    }
    if (raw === "" || raw === "|" || raw === ">") {
      const items = [];
      let j = i + 1;
      while (j < lines.length && /^\s+-\s+/.test(lines[j])) {
        items.push(unquote(lines[j].replace(/^\s+-\s+/, "")));
        j += 1;
      }
      if (items.length) {
        data[key] = items;
        i = j - 1;
        continue;
      }
    }
    data[key] = unquote(raw);
  }
  return data;
}

function langFromFilename(filePath) {
  const base = path.basename(filePath || "");
  if (/\.pt-br\.md$/i.test(base) || /\/pt-br\//i.test(filePath || "")) return "pt-br";
  if (/\.md$/i.test(base)) return "en";
  return "pt-br";
}

function slugFromFilename(filePath) {
  const base = path.basename(filePath || "");
  const match = base.match(/^(.*?)(?:\.pt-br)?\.md$/i);
  return slugify(match?.[1] || base || "artigo");
}

export function articleFromMarkdown(markdown, filePath = "") {
  const frontMatter = parseFrontMatter(markdown);
  return {
    title: String(frontMatter.title || "").trim(),
    description: String(frontMatter.description || "").trim(),
    date: String(frontMatter.date || "").trim(),
    tags: asList(frontMatter.tags).slice(0, 4),
    series: asList(frontMatter.series)[0] || "",
    lang: normalizeLang(langFromFilename(filePath)),
    slug: slugFromFilename(filePath),
    source: filePath,
  };
}

function getMeta(html, attr, key) {
  const pattern = new RegExp(
    `<meta\\b[^>]*\\b${attr}\\s*=\\s*["']?${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["']?[^>]*>`,
    "i",
  );
  const tag = html.match(pattern)?.[0];
  if (!tag) return "";
  const content =
    tag.match(/\bcontent\s*=\s*"([^"]*)"/i) ||
    tag.match(/\bcontent\s*=\s*'([^']*)'/i) ||
    tag.match(/\bcontent\s*=\s*([^\s"'>]+)/i);
  return content ? decodeHtml(content[1]) : "";
}

function htmlLang(html) {
  return html.match(/<html\b[^>]*\blang\s*=\s*["']?([a-zA-Z-]+)/i)?.[1] || "";
}

function seriesFromHtml(html) {
  const match = html.match(/<a\b[^>]*>\s*((?:Série|Series):\s*[^<]+)<\/a>/i);
  if (!match) return "";
  return decodeHtml(match[1]).replace(/^(?:Série|Series):\s*/i, "").trim();
}

function tagsFromHtml(html) {
  const keywords = getMeta(html, "itemprop", "keywords") || getMeta(html, "name", "keywords");
  if (keywords) {
    return keywords
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean)
      .slice(0, 4);
  }
  const block = html.match(/class=["']?article-tags["']?[\s\S]*?<\/span>/i)?.[0] || "";
  return [...block.matchAll(/#([^<]+)/g)].map((match) => decodeHtml(match[1]).trim()).filter(Boolean).slice(0, 4);
}

export function articleFromHtml(html, url = "") {
  const locale = getMeta(html, "property", "og:locale");
  const lang = normalizeLang(locale || htmlLang(html) || (/\/pt-br\//i.test(url) ? "pt-br" : "en"));
  const title =
    getMeta(html, "property", "og:title") ||
    getMeta(html, "name", "twitter:title") ||
    decodeHtml(html.match(/<title>([^<]*)<\/title>/i)?.[1] || "").replace(/\s+[–—-]\s+Luiz Schons\s*$/i, "");
  const description =
    getMeta(html, "property", "og:description") ||
    getMeta(html, "name", "description") ||
    getMeta(html, "itemprop", "description");
  const date =
    getMeta(html, "property", "article:published_time") || getMeta(html, "itemprop", "datePublished");

  return {
    title: title.trim(),
    description: description.trim(),
    date: date.trim(),
    tags: tagsFromHtml(html),
    series: seriesFromHtml(html),
    lang,
    slug: url ? slugFromUrl(url) : slugify(title),
    source: url,
  };
}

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
    const trimmed = body.trimStart();
    if (trimmed.startsWith("---")) return articleFromMarkdown(body, input);
    return articleFromHtml(body, input);
  }

  const filePath = path.resolve(input);
  if (!fs.existsSync(filePath)) throw new Error(`Arquivo não encontrado: ${input}`);
  return articleFromMarkdown(fs.readFileSync(filePath, "utf8"), filePath);
}
