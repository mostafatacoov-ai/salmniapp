"use client";

import { useEffect } from "react";
import { TriangleAlert } from "lucide-react";
import { useT } from "@/components/TranslationProvider";
import { Button } from "@/components/ui";

export default function ErrorPage({ error, reset }) {
  const { t, lang } = useT();
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-6 text-center">
      <span className="mb-5 grid size-16 place-items-center rounded-2xl bg-red-50 text-red-500">
        <TriangleAlert className="size-8" />
      </span>
      <h1 className="text-2xl font-extrabold text-ink">{t("errorPage.title")}</h1>
      <p className="mt-2 max-w-md text-slate-500">{t("errorPage.text")}</p>
      <div className="mt-6 flex gap-2">
        <Button onClick={() => reset()}>{t("errorPage.retry")}</Button>
        <Button href={`/${lang}`} variant="secondary">
          {t("notFound.home")}
        </Button>
      </div>
    </div>
  );
}
