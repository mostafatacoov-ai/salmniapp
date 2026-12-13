import "server-only";
import { LOCALES } from "./constants";

const loaders = {
  en: () => import("../dictionaries/en.json").then((m) => m.default),
  ar: () => import("../dictionaries/ar.json").then((m) => m.default),
};

export function isLocale(lang) {
  return LOCALES.includes(lang);
}

export async function getDictionary(lang) {
  return (loaders[lang] || loaders.ar)();
}
