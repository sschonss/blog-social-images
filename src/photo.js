import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const AUTHOR_CACHE = path.join(root, "assets", "author.jpg");
const SESSIONIZE = "https://sessionize.com/api/speaker/json/2n3e2etaad";

function mimeFromPath(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === ".png") return "image/png";
  if (ext === ".webp") return "image/webp";
  if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
  return "image/jpeg";
}

function findPhotoUrl(value) {
  if (!value || typeof value !== "object") return "";
  if (typeof value.photoLargeUrl === "string") return value.photoLargeUrl;
  for (const nested of Object.values(value)) {
    const found = findPhotoUrl(nested);
    if (found) return found;
  }
  return "";
}

async function downloadSessionizePhoto() {
  const response = await fetch(SESSIONIZE, {
    signal: AbortSignal.timeout(20000),
    headers: { accept: "application/json", "user-agent": "blog-social-images/1.0" },
  });
  if (!response.ok) throw new Error(`Sessionize respondeu HTTP ${response.status}.`);
  const payload = await response.json();
  const url = findPhotoUrl(payload);
  if (!url) throw new Error("A API do Sessionize não trouxe photoLargeUrl.");
  const image = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!image.ok) throw new Error(`Não consegui baixar a foto do autor (HTTP ${image.status}).`);
  const bytes = Buffer.from(await image.arrayBuffer());
  fs.mkdirSync(path.dirname(AUTHOR_CACHE), { recursive: true });
  fs.writeFileSync(AUTHOR_CACHE, bytes);
  const type = image.headers.get("content-type")?.split(";")[0] || "image/jpeg";
  return { bytes, mime: type };
}

function dataUri(bytes, mime) {
  return `data:${mime};base64,${Buffer.from(bytes).toString("base64")}`;
}

/**
 * Foto do Luiz. Usa `--photo` se vier, senão o cache em assets/author.jpg.
 * Sem cache, baixa photoLargeUrl do Sessionize e grava o arquivo.
 */
export async function loadAuthorPhoto({ photo, refresh = false } = {}) {
  if (photo) {
    const filePath = path.resolve(photo);
    if (!fs.existsSync(filePath)) throw new Error(`Foto não encontrada: ${photo}`);
    return dataUri(fs.readFileSync(filePath), mimeFromPath(filePath));
  }

  if (!refresh && fs.existsSync(AUTHOR_CACHE)) {
    return dataUri(fs.readFileSync(AUTHOR_CACHE), "image/jpeg");
  }

  try {
    const downloaded = await downloadSessionizePhoto();
    return dataUri(downloaded.bytes, downloaded.mime.includes("png") ? "image/png" : "image/jpeg");
  } catch (error) {
    if (fs.existsSync(AUTHOR_CACHE)) {
      console.error(`Aviso: não atualizei a foto (${error.message}). Usando o cache local.`);
      return dataUri(fs.readFileSync(AUTHOR_CACHE), "image/jpeg");
    }
    throw error;
  }
}
