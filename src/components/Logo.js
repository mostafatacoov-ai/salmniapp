import { cn } from "./ui";

export function LogoMark({ className }) {
  return (
    <svg viewBox="0 0 40 40" className={cn("size-9", className)} aria-hidden="true">
      <rect width="40" height="40" rx="11" fill="#ffc107" />
      <path d="M9 19.5 20 11l11 8.5V30a1.5 1.5 0 0 1-1.5 1.5h-19A1.5 1.5 0 0 1 9 30z" fill="#0f1f2e" />
      <path d="m15.2 22.8 3.4 3.4 6.4-6.9" fill="none" stroke="#ffc107" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ lang, light = false, className }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className={cn("text-xl font-extrabold tracking-tight", light ? "text-white" : "text-ink")}>
        {lang === "ar" ? "سلّمني" : "Salimni"}
      </span>
    </span>
  );
}
