"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Download, X } from "lucide-react";
import { useT } from "./TranslationProvider";

export function fileUrl(fileId, download = false) {
  return `/api/files/${fileId}${download ? "?download=1" : ""}`;
}

export function PhotoGrid({ photos = [], size = "md" }) {
  const { t, lang } = useT();
  const [index, setIndex] = useState(null);
  const close = useCallback(() => setIndex(null), []);
  const step = useCallback(
    (dir) => setIndex((i) => (i === null ? i : (i + dir + photos.length) % photos.length)),
    [photos.length]
  );

  useEffect(() => {
    if (index === null) return;
    const isRtl = lang === "ar";
    const onKey = (e) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") step(isRtl ? -1 : 1);
      if (e.key === "ArrowLeft") step(isRtl ? 1 : -1);
    };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [index, close, step, lang]);

  if (!photos.length) return null;
  const thumb = size === "sm" ? "size-16" : "size-24 sm:size-28";

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {photos.map((photo, i) => (
          <button
            key={photo.fileId}
            type="button"
            onClick={() => setIndex(i)}
            className={`${thumb} overflow-hidden rounded-xl border border-slate-200 bg-slate-100 transition hover:opacity-90 hover:ring-2 hover:ring-primary`}
            aria-label={t("photos.open")}
          >
            <img src={fileUrl(photo.fileId)} alt={photo.name || ""} loading="lazy" className="size-full object-cover" />
          </button>
        ))}
      </div>

      {index !== null && (
        <div
          className="animate-fade-in fixed inset-0 z-[95] flex items-center justify-center bg-black/90 p-4"
          role="dialog"
          aria-modal="true"
          onClick={close}
        >
          <button
            type="button"
            onClick={close}
            className="absolute end-4 top-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
            aria-label={t("common.close")}
          >
            <X className="size-6" />
          </button>
          <a
            href={fileUrl(photos[index].fileId, true)}
            onClick={(e) => e.stopPropagation()}
            className="absolute start-4 top-4 flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-white/20"
          >
            <Download className="size-4" /> {t("common.download")}
          </a>
          {photos.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  step(-1);
                }}
                className="absolute start-3 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
                aria-label={t("photos.previous")}
              >
                <ChevronLeft className="size-7 rtl:rotate-180" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  step(1);
                }}
                className="absolute end-3 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
                aria-label={t("photos.next")}
              >
                <ChevronRight className="size-7 rtl:rotate-180" />
              </button>
            </>
          )}
          <img
            src={fileUrl(photos[index].fileId)}
            alt={photos[index].name || ""}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] max-w-full rounded-lg object-contain"
          />
          <p className="absolute bottom-4 text-sm text-white/70">
            {index + 1} / {photos.length}
          </p>
        </div>
      )}
    </>
  );
}
