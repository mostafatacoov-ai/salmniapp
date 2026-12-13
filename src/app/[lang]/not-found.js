"use client";

import { SearchX } from "lucide-react";
import { useT } from "@/components/TranslationProvider";
import { Button } from "@/components/ui";

export default function NotFound() {
  const { t, lang } = useT();
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-6 text-center">
      <span className="mb-5 grid size-16 place-items-center rounded-2xl bg-slate-100 text-slate-400">
        <SearchX className="size-8" />
      </span>
      <h1 className="text-2xl font-extrabold text-ink">{t("notFound.title")}</h1>
      <p className="mt-2 max-w-md text-slate-500">{t("notFound.text")}</p>
      <Button href={`/${lang}`} className="mt-6">
        {t("notFound.home")}
      </Button>
    </div>
  );
}
