import { createElement as h } from "react";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";
import { LABELS, formatDate, normalizeLang } from "./labels.js";
import { fitBlock, textWidth } from "./fit-text.js";

export const FORMATS = {
  story: { width: 1080, height: 1920 },
  feed: { width: 1080, height: 1350 },
  linkedin: { width: 1200, height: 627 },
};

const INK = "#111827";
const MUTED = "#64748b";
const ACCENT = "#2563eb";
const LINE = "#e2e8f0";
const CHIP = "#f1f5f9";

const STORY_SAFE_TOP = 250;
const STORY_SAFE_BOTTOM = 340;

function textBlock(fit, { weight, color, width }) {
  if (!fit.lines.length) return null;
  return h(
    "div",
    {
      style: {
        display: "flex",
        flexDirection: "column",
        width,
      },
    },
    fit.lines.map((line, index) =>
      h(
        "div",
        {
          key: `${index}-${line}`,
          style: {
            display: "flex",
            fontFamily: "Inter",
            fontWeight: weight,
            fontSize: fit.fontSize,
            letterSpacing: fit.letterSpacing,
            color,
            lineHeight: `${fit.lineHeightPx}px`,
            height: fit.lineHeightPx,
            whiteSpace: "nowrap",
          },
        },
        line,
      ),
    ),
  );
}

function tagsThatFit(tags, font, maxWidth) {
  const chosen = [];
  let used = 0;
  for (const tag of tags) {
    const label = tag.startsWith("#") ? tag : `#${tag}`;
    const chipWidth = Math.ceil(textWidth(font, label, 22, 0)) + 36;
    const next = used + chipWidth + (chosen.length ? 10 : 0);
    if (next > maxWidth) break;
    chosen.push(label);
    used = next;
  }
  return chosen;
}

function tagRow(labels) {
  if (!labels.length) return null;
  return h(
    "div",
    { style: { display: "flex", flexDirection: "row", alignItems: "center", gap: 10 } },
    labels.map((label) =>
      h(
        "div",
        {
          key: label,
          style: {
            display: "flex",
            fontFamily: "Inter",
            fontWeight: 500,
            fontSize: 22,
            color: MUTED,
            background: CHIP,
            borderRadius: 999,
            paddingLeft: 14,
            paddingRight: 14,
            paddingTop: 6,
            paddingBottom: 6,
          },
        },
        label,
      ),
    ),
  );
}

function arrowUp() {
  return h(
    "svg",
    { width: 28, height: 28, viewBox: "0 0 24 24" },
    h("path", {
      d: "M12 19V6M12 6l-6.5 6.5M12 6l6.5 6.5",
      fill: "none",
      stroke: ACCENT,
      strokeWidth: 2.2,
      strokeLinecap: "round",
      strokeLinejoin: "round",
    }),
  );
}

function stickerSlot(boxWidth, boxHeight, hint) {
  return h(
    "div",
    {
      style: {
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        width: "100%",
      },
    },
    h(
      "svg",
      { width: boxWidth, height: boxHeight, viewBox: `0 0 ${boxWidth} ${boxHeight}` },
      h("rect", {
        x: 3,
        y: 3,
        width: boxWidth - 6,
        height: boxHeight - 6,
        rx: 28,
        ry: 28,
        fill: "#f8fafc",
        stroke: ACCENT,
        strokeWidth: 3,
        strokeDasharray: "12 10",
      }),
    ),
    h(
      "div",
      {
        style: {
          display: "flex",
          flexDirection: "row",
          alignItems: "center",
          marginTop: 18,
          gap: 10,
        },
      },
      arrowUp(),
      h(
        "div",
        {
          style: {
            display: "flex",
            fontFamily: "Inter",
            fontWeight: 500,
            fontSize: 30,
            color: ACCENT,
            letterSpacing: -0.4,
          },
        },
        hint,
      ),
    ),
  );
}

function authorRow(photo, avatar, nameSize, siteSize) {
  return h(
    "div",
    { style: { display: "flex", flexDirection: "column", width: "100%" } },
    h("div", { style: { width: "100%", height: 1, background: LINE, marginBottom: 28 } }),
    h(
      "div",
      { style: { display: "flex", flexDirection: "row", alignItems: "center" } },
      h("img", {
        src: photo,
        width: avatar,
        height: avatar,
        style: { borderRadius: avatar / 2, objectFit: "cover" },
      }),
      h(
        "div",
        { style: { display: "flex", flexDirection: "column", marginLeft: 22 } },
        h(
          "div",
          {
            style: {
              display: "flex",
              fontFamily: "Inter",
              fontWeight: 700,
              fontSize: nameSize,
              color: INK,
              letterSpacing: -0.8,
            },
          },
          "Luiz Schons",
        ),
        h(
          "div",
          {
            style: {
              display: "flex",
              fontFamily: "Inter",
              fontWeight: 500,
              fontSize: siteSize,
              color: MUTED,
              marginTop: 4,
            },
          },
          "luizschons.com",
        ),
      ),
    ),
  );
}

function kickerRow(label, date, width) {
  return h(
    "div",
    {
      style: {
        display: "flex",
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        width,
        height: 34,
      },
    },
    h(
      "div",
      {
        style: {
          display: "flex",
          fontFamily: "Inter",
          fontWeight: 500,
          fontSize: 22,
          letterSpacing: 2.6,
          color: MUTED,
          textTransform: "uppercase",
        },
      },
      label,
    ),
    date
      ? h(
          "div",
          {
            style: {
              display: "flex",
              fontFamily: "Inter",
              fontWeight: 500,
              fontSize: 22,
              color: MUTED,
            },
          },
          date,
        )
      : null,
  );
}

function seriesLine(text) {
  return h(
    "div",
    {
      style: {
        display: "flex",
        fontFamily: "Inter",
        fontWeight: 500,
        fontSize: 22,
        color: MUTED,
        height: 32,
        marginTop: 8,
        whiteSpace: "nowrap",
      },
    },
    text,
  );
}

function fitSeries(font, text, maxWidth) {
  const clean = String(text || "").trim();
  if (!clean) return "";
  const fit = fitBlock(font, clean, {
    maxWidth,
    maxSize: 22,
    minSize: 16,
    maxLines: 1,
    lineHeight: 1.35,
  });
  return fit.lines[0] || "";
}

function buildStory(article, photo, fonts, guides) {
  const { width, height } = FORMATS.story;
  const padX = 80;
  const contentW = width - padX * 2;
  const contentTop = 304;
  const authorAvatar = 112;
  const authorBlockH = 1 + 28 + authorAvatar;
  const authorBottom = height - 368;
  const authorTop = authorBottom - authorBlockH;
  const copy = LABELS[article.lang];
  const date = formatDate(article.date, article.lang);
  const series = fitSeries(fonts.medium, article.series ? `${copy.series} · ${article.series}` : "", contentW);

  const titleFit = fitBlock(fonts.bold, article.title, {
    maxWidth: contentW,
    maxSize: 76,
    minSize: 40,
    maxLines: 4,
    letterSpacingEm: -0.04,
    lineHeight: 1.18,
  });
  const descFit = fitBlock(fonts.medium, article.description, {
    maxWidth: contentW,
    maxSize: 32,
    minSize: 26,
    maxLines: 4,
    letterSpacingEm: -0.011,
    lineHeight: 1.4,
  });
  const tags = tagsThatFit(article.tags, fonts.medium, contentW);

  const boxW = 760;
  const boxH = 220;
  const hintH = 30;
  const stickerBlockH = boxH + 18 + hintH;
  const kickerH = 34;
  const seriesH = series ? 8 + 32 : 0;
  const titleGap = 32;
  const descGap = descFit.lines.length ? 24 : 0;
  const tagsGap = tags.length ? 22 : 0;
  const tagsH = tags.length ? 40 : 0;
  const headerH = kickerH + seriesH + titleGap + titleFit.height + descGap + descFit.height + tagsGap + tagsH;

  const minGap = 36;
  let stickerTop = contentTop + headerH + minGap;
  const free = authorTop - minGap - stickerTop - stickerBlockH;
  if (free > 0) stickerTop += Math.round(free * 0.42);
  const stickerBottom = stickerTop + stickerBlockH;
  if (stickerTop < STORY_SAFE_TOP) {
    throw new Error("A área do sticker invadiu a zona de cima do Instagram.");
  }
  if (stickerBottom > height - STORY_SAFE_BOTTOM) {
    throw new Error("A área do sticker invadiu a zona de baixo do Instagram.");
  }
  if (authorBottom > height - STORY_SAFE_BOTTOM) {
    throw new Error("O nome do autor invadiu a zona de baixo do Instagram.");
  }
  if (contentTop < STORY_SAFE_TOP) {
    throw new Error("O título invadiu a zona de cima do Instagram.");
  }

  const children = [
    h("div", {
      key: "bar",
      style: { position: "absolute", top: 0, left: 0, width, height: 10, background: ACCENT },
    }),
    h(
      "div",
      {
        key: "header",
        style: {
          position: "absolute",
          top: contentTop,
          left: padX,
          width: contentW,
          display: "flex",
          flexDirection: "column",
        },
      },
      kickerRow(copy.kicker.toUpperCase(), date, contentW),
      series ? seriesLine(series) : null,
      h("div", { style: { display: "flex", marginTop: titleGap, width: contentW } }, textBlock(titleFit, { weight: 700, color: INK, width: contentW })),
      descFit.lines.length
        ? h("div", { style: { display: "flex", marginTop: descGap, width: contentW } }, textBlock(descFit, { weight: 500, color: MUTED, width: contentW }))
        : null,
      tags.length ? h("div", { style: { display: "flex", marginTop: tagsGap } }, tagRow(tags)) : null,
    ),
    h(
      "div",
      {
        key: "sticker",
        style: {
          position: "absolute",
          top: stickerTop,
          left: 0,
          width,
          display: "flex",
          justifyContent: "center",
        },
      },
      stickerSlot(boxW, boxH, copy.tap),
    ),
    h(
      "div",
      {
        key: "author",
        style: {
          position: "absolute",
          top: authorTop,
          left: padX,
          width: contentW,
          display: "flex",
        },
      },
      authorRow(photo, authorAvatar, 36, 26),
    ),
  ];

  if (guides) {
    children.push(
      h("div", {
        key: "guides",
        style: {
          position: "absolute",
          top: STORY_SAFE_TOP,
          left: 0,
          width,
          height: height - STORY_SAFE_TOP - STORY_SAFE_BOTTOM,
          border: "2px solid #f43f5e",
        },
      }),
    );
  }

  return h(
    "div",
    {
      style: {
        width,
        height,
        display: "flex",
        position: "relative",
        background: "#ffffff",
      },
    },
    children,
  );
}

function buildCard(article, photo, format, fonts) {
  const { width, height } = FORMATS[format];
  const padX = format === "linkedin" ? 72 : 80;
  const contentW = width - padX * 2;
  const avatar = format === "linkedin" ? 84 : 108;
  const authorBlockH = 1 + 28 + avatar;
  const copy = LABELS[article.lang];
  const date = formatDate(article.date, article.lang);
  const series = fitSeries(fonts.medium, article.series ? `${copy.series} · ${article.series}` : "", contentW);

  const titleFit = fitBlock(fonts.bold, article.title, {
    maxWidth: contentW,
    maxSize: format === "linkedin" ? 58 : 68,
    minSize: format === "linkedin" ? 36 : 40,
    maxLines: format === "linkedin" ? 3 : 4,
    letterSpacingEm: -0.04,
    lineHeight: 1.18,
  });
  let descFit = fitBlock(fonts.medium, article.description, {
    maxWidth: contentW,
    maxSize: format === "linkedin" ? 26 : 30,
    minSize: 22,
    maxLines: format === "linkedin" ? 2 : 4,
    letterSpacingEm: -0.01,
    lineHeight: 1.4,
  });
  let tags = tagsThatFit(article.tags, fonts.medium, contentW);

  const kickerH = 34;
  const seriesH = series ? 40 : 0;
  const blockHeight = (showDesc, showTags) => {
    const descH = showDesc && descFit.lines.length ? 22 + descFit.height : 0;
    const tagsH = showTags && tags.length ? 20 + 40 : 0;
    return kickerH + seriesH + 28 + titleFit.height + descH + tagsH;
  };

  let showDesc = true;
  let showTags = format === "feed";
  let contentTop;
  let authorTop;

  if (format === "feed") {
    const minTop = 88;
    const gap = 96;
    const bottomLimit = height - 64;
    while (
      (showTags || showDesc) &&
      minTop + blockHeight(showDesc, showTags) + gap + authorBlockH > bottomLimit
    ) {
      if (showTags) showTags = false;
      else showDesc = false;
    }
    const group = blockHeight(showDesc, showTags) + gap + authorBlockH;
    contentTop = Math.max(minTop, Math.round((height - group) / 2));
    authorTop = contentTop + blockHeight(showDesc, showTags) + gap;
  } else {
    contentTop = 52;
    authorTop = height - 40 - authorBlockH;
    if (contentTop + blockHeight(showDesc, false) > authorTop - 28) showDesc = false;
  }

  if (!showDesc) descFit = { ...descFit, lines: [], height: 0 };
  if (!showTags) tags = [];

  return h(
    "div",
    {
      style: {
        width,
        height,
        display: "flex",
        position: "relative",
        background: "#ffffff",
      },
    },
    h("div", {
      style: { position: "absolute", top: 0, left: 0, width, height: format === "linkedin" ? 8 : 10, background: ACCENT },
    }),
    h(
      "div",
      {
        style: {
          position: "absolute",
          top: contentTop,
          left: padX,
          width: contentW,
          display: "flex",
          flexDirection: "column",
        },
      },
      kickerRow(copy.kicker.toUpperCase(), date, contentW),
      series ? seriesLine(series) : null,
      h(
        "div",
        { style: { display: "flex", marginTop: 28, width: contentW } },
        textBlock(titleFit, { weight: 700, color: INK, width: contentW }),
      ),
      showDesc && descFit.lines.length
        ? h(
            "div",
            { style: { display: "flex", marginTop: 22, width: contentW } },
            textBlock(descFit, { weight: 500, color: MUTED, width: contentW }),
          )
        : null,
      tags.length ? h("div", { style: { display: "flex", marginTop: 20 } }, tagRow(tags)) : null,
    ),
    h(
      "div",
      {
        style: {
          position: "absolute",
          top: authorTop,
          left: padX,
          width: contentW,
          display: "flex",
        },
      },
      authorRow(photo, avatar, format === "linkedin" ? 30 : 34, format === "linkedin" ? 22 : 24),
    ),
  );
}

export function buildTree(article, photo, format, fonts, { guides = false } = {}) {
  const lang = normalizeLang(article.lang);
  const normalized = { ...article, lang, tags: article.tags || [], series: article.series || "" };
  if (!FORMATS[format]) throw new Error(`Formato desconhecido: ${format}. Use story, feed ou linkedin.`);
  if (format === "story") return buildStory(normalized, photo, fonts, guides);
  return buildCard(normalized, photo, format, fonts);
}

export async function renderPng(article, photo, format, fonts, options = {}) {
  const { width } = FORMATS[format];
  const svg = await satori(buildTree(article, photo, format, fonts, options), {
    width,
    height: FORMATS[format].height,
    fonts: [
      { name: "Inter", data: fonts.boldData, weight: 700, style: "normal" },
      { name: "Inter", data: fonts.mediumData, weight: 500, style: "normal" },
    ],
  });
  const resvg = new Resvg(svg, {
    fitTo: { mode: "width", value: width },
    font: { loadSystemFonts: false },
  });
  const rendered = resvg.render();
  const png = rendered.asPng();
  if (rendered.width !== width || rendered.height !== FORMATS[format].height) {
    throw new Error(`PNG ${format} saiu ${rendered.width}x${rendered.height}.`);
  }
  return png;
}

export function outputFileName(format, article) {
  return `${format}-${article.slug}-${normalizeLang(article.lang)}.png`;
}
