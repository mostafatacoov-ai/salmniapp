"use client";

import { createContext, useContext, useMemo } from "react";
import { translate } from "@/lib/i18n";

const TranslationContext = createContext({ dict: {}, lang: "ar", t: (k) => k });

export function TranslationProvider({ dict, lang, children }) {
  const value = useMemo(() => ({ dict, lang, t: (key, vars) => translate(dict, key, vars) }), [dict, lang]);
  return <TranslationContext.Provider value={value}>{children}</TranslationContext.Provider>;
}

export function useT() {
  return useContext(TranslationContext);
}
