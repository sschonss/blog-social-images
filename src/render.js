import { Resvg } from "@resvg/resvg-js";
import { FORMATS, renderSvg } from "./render-svg.js";

export { FORMATS, buildTree, outputFileName } from "./render-svg.js";

export async function renderPng(article, photo, format, fonts, options = {}) {
  const svg = await renderSvg(article, photo, format, fonts, options);
  const { width, height } = FORMATS[format];
  const resvg = new Resvg(svg, {
    fitTo: { mode: "width", value: width },
    font: { loadSystemFonts: false },
  });
  const rendered = resvg.render();
  if (rendered.width !== width || rendered.height !== height) {
    throw new Error(`PNG ${format} saiu ${rendered.width}x${rendered.height}.`);
  }
  return rendered.asPng();
}
