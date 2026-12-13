"use client";

import { usePathname } from "next/navigation";
import { Globe } from "lucide-react";
import { useT } from "./TranslationProvider";
import { cn } from "./ui";

export function LanguageSwitch({ className, compact = false }) {
  const { lang, t } = useT();
  const pathname = usePathname();
  const next = lang === "ar" ? "en" : "ar";

  const switchTo = () => {
    document.cookie = `lang=${next}; path=/; max-age=31536000; samesite=lax`;
    const rest = pathname.replace(/^\/(ar|en)(?=\/|$)/, "");
    // Full reload so the page direction (RTL/LTR) and fonts switch cleanly.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign(`/${next}${rest}${window.location.search}`);
  };

  return (
    <button
      type="button"
      onClick={switchTo}
      className={cn("inline-flex items-center gap-1.5 rounded-full text-sm font-semibold transition", className)}
      aria-label={t("common.switchLanguage")}
    >
      <Globe className="size-4" />
      {!compact && <span>{t("common.otherLanguage")}</span>}
    </button>
  );
}
