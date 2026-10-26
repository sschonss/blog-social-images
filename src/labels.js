/** Rótulos por idioma do artigo. `pt` e `pt_BR` caem em pt-br. */
export function normalizeLang(input) {
  const value = String(input || "")
    .trim()
    .toLowerCase()
    .replaceAll("_", "-");
  if (value === "pt" || value.startsWith("pt-")) return "pt-br";
  if (value === "en" || value.startsWith("en-")) return "en";
  return "pt-br";
}

export const LABELS = {
  "pt-br": {
    kicker: "Novo artigo no blog",
    tap: "toque no link",
    series: "Série",
    months: ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"],
  },
  en: {
    kicker: "New blog post",
    tap: "tap the link",
    series: "Series",
    months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  },
};

export function formatDate(iso, lang) {
  if (!iso) return "";
  const match = String(iso).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return "";
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return "";
  const copy = LABELS[normalizeLang(lang)];
  if (normalizeLang(lang) === "en") return `${copy.months[month - 1]} ${day}, ${year}`;
  return `${day} ${copy.months[month - 1]} ${year}`;
}
