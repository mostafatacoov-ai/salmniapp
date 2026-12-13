// Translation helpers usable on the server and in the browser.

export function translate(dict, key, vars) {
  const value = key.split(".").reduce((node, part) => (node == null ? node : node[part]), dict);
  if (typeof value !== "string") return key;
  if (!vars) return value;
  // Each inserted value is wrapped in Unicode "first strong isolate" marks (invisible), so an Arabic
  // name inside an English sentence (or the reverse) doesn't scramble the surrounding punctuation.
  return value.replace(/\{(\w+)\}/g, (_, name) => `⁨${(vars[name] ?? "").toString()}⁩`);
}

export function createT(dict) {
  return (key, vars) => translate(dict, key, vars);
}

// Turns an API error into a message in the user's language.
export function errorMessage(err, t) {
  const code = err?.code;
  if (code) {
    const msg = t(`errors.${code}`);
    if (msg !== `errors.${code}`) return msg;
  }
  return err?.message || t("errors.SERVER");
}
