/**
 * Quebra e encolhe texto com a métrica real da Inter, para o título
 * nunca estourar a largura nem passar do número máximo de linhas.
 */

export function textWidth(font, text, fontSize, letterSpacing) {
  if (!text) return 0;
  const advance = font.getAdvanceWidth(text, fontSize);
  const chars = [...text];
  return advance + letterSpacing * Math.max(0, chars.length - 1);
}

function breakLongWord(font, word, fontSize, maxWidth, letterSpacing) {
  if (textWidth(font, word, fontSize, letterSpacing) <= maxWidth) return [word];
  const parts = [];
  let buf = "";
  for (const ch of word) {
    const next = buf + ch;
    if (buf && textWidth(font, next, fontSize, letterSpacing) > maxWidth) {
      parts.push(buf);
      buf = ch;
    } else {
      buf = next;
    }
  }
  if (buf) parts.push(buf);
  return parts;
}

export function wrapLines(font, text, fontSize, maxWidth, letterSpacing) {
  const words = String(text || "")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean);
  if (!words.length) return [];

  const lines = [];
  let current = "";
  const pushWord = (word) => {
    const candidate = current ? `${current} ${word}` : word;
    if (textWidth(font, candidate, fontSize, letterSpacing) <= maxWidth) {
      current = candidate;
      return;
    }
    if (current) lines.push(current);
    const pieces = breakLongWord(font, word, fontSize, maxWidth, letterSpacing);
    current = pieces[0] || "";
    for (let i = 1; i < pieces.length; i += 1) {
      lines.push(current);
      current = pieces[i];
    }
  };

  for (const word of words) pushWord(word);
  if (current) lines.push(current);
  return lines;
}

function ellipsizeLine(font, line, fontSize, maxWidth, letterSpacing) {
  const ellipsis = "…";
  const fits = (value) => textWidth(font, value, fontSize, letterSpacing) <= maxWidth;
  let words = String(line || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!words.length) return ellipsis;
  while (words.length > 1 && !fits(`${words.join(" ")}${ellipsis}`)) words.pop();
  let last = `${words.join(" ")}${ellipsis}`;
  while (!fits(last) && [...last].length > 1) {
    const chars = [...last.slice(0, -1)];
    while (chars.length && chars.at(-1) === " ") chars.pop();
    last = `${chars.join("")}${ellipsis}`;
  }
  return last;
}

/**
 * @returns {{ lines: string[], fontSize: number, letterSpacing: number, lineHeightPx: number, height: number }}
 */
export function fitBlock(font, text, options) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  const {
    maxWidth,
    maxSize,
    minSize,
    maxLines,
    letterSpacingEm = 0,
    lineHeight = 1.15,
    step = 2,
  } = options;

  if (!clean) {
    return { lines: [], fontSize: minSize, letterSpacing: 0, lineHeightPx: 0, height: 0 };
  }

  const safety = Math.max(8, maxWidth - 12);
  let chosen = null;

  for (let size = maxSize; size >= minSize; size -= step) {
    const letterSpacing = letterSpacingEm * size;
    const lines = wrapLines(font, clean, size, safety, letterSpacing);
    const overflows = lines.some((line) => textWidth(font, line, size, letterSpacing) > maxWidth);
    if (!overflows && lines.length > 0 && lines.length <= maxLines) {
      chosen = { lines, fontSize: size, letterSpacing };
      break;
    }
  }

  if (!chosen) {
    const size = minSize;
    const letterSpacing = letterSpacingEm * size;
    let lines = wrapLines(font, clean, size, safety, letterSpacing);
    if (lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
      lines[maxLines - 1] = ellipsizeLine(font, lines[maxLines - 1], size, safety, letterSpacing);
    }
    chosen = { lines, fontSize: size, letterSpacing };
  }

  const lineHeightPx = Math.round(chosen.fontSize * lineHeight);
  return {
    ...chosen,
    lineHeightPx,
    height: chosen.lines.length * lineHeightPx,
  };
}
