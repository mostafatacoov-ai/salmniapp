import { cn } from "./ui";

// Brand rules: never stretch or recolour the emblem, no shadows or bevels on the mark,
// keep clear space around the roofline. On coloured backgrounds the logo sits on a white tile.
// The image files come from scripts/brand-assets.mjs (see brand-src/).

const EMBLEM = { src: "/brand/emblem.png", width: 308, height: 256 };
const WORDMARK = { src: "/brand/wordmark-ar.png", width: 340, height: 128 };

const SIZES = {
  sm: { emblem: "h-8", wordmark: "h-5", text: "text-lg" },
  md: { emblem: "h-10", wordmark: "h-6", text: "text-xl" },
  lg: { emblem: "h-14", wordmark: "h-9", text: "text-3xl" },
};

export function LogoMark({ className, alt = "" }) {
  return <img src={EMBLEM.src} width={EMBLEM.width} height={EMBLEM.height} alt={alt} className={cn("h-10 w-auto", className)} />;
}

/** Horizontal lockup: emblem + wordmark (Arabic wordmark artwork, or "Salimni" set in Cairo). */
export function Logo({ lang, size = "md", tile = false, className }) {
  const s = SIZES[size] || SIZES.md;
  const content = (
    <span className={cn("inline-flex items-center gap-2.5", !tile && className)}>
      <LogoMark className={s.emblem} />
      {lang === "ar" ? (
        <img src={WORDMARK.src} width={WORDMARK.width} height={WORDMARK.height} alt="سلّمني" className={cn(s.wordmark, "w-auto")} />
      ) : (
        <span className={cn(s.text, "font-extrabold leading-none tracking-tight text-ink")}>Salimni</span>
      )}
    </span>
  );
  if (!tile) return content;
  return <span className={cn("inline-flex rounded-2xl bg-white px-3.5 py-2.5", className)}>{content}</span>;
}

/** The full stacked logo (emblem above wordmark), as supplied in the brand artwork. */
export function LogoStacked({ className }) {
  return <img src="/brand/logo.png" width={720} height={892} alt="سلّمني" className={cn("h-auto w-40", className)} />;
}
