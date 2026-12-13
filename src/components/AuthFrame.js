import Link from "next/link";
import { BadgeCheck, Check, ShieldCheck } from "lucide-react";
import { Logo } from "./Logo";
import { LanguageSwitch } from "./LanguageSwitch";

// Split layout used by the login, sign-up and setup screens:
// a teal brand panel (logo on a white tile, promise, sample milestone card) and a clean white form.
export function AuthFrame({ lang, t, title, subtitle, children }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.1fr]">
      <aside className="bg-brand-gradient relative hidden overflow-hidden p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-12">
        <div className="bg-blueprint pointer-events-none absolute inset-0" aria-hidden="true" />
        <Link href={`/${lang}`} className="relative self-start" aria-label={t("meta.brand")}>
          <Logo lang={lang} tile />
        </Link>

        <div className="relative max-w-md">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-sm font-semibold">
            <ShieldCheck className="size-4 text-accent" /> {t("landing.badge")}
          </p>
          <h2 className="mt-5 text-4xl font-extrabold">{t("auth.sideTitle")}</h2>
          <ul className="mt-8 space-y-4">
            {["p1", "p2", "p3"].map((k) => (
              <li key={k} className="flex gap-3 text-white/90">
                <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-accent text-ink">
                  <Check className="size-3.5" strokeWidth={3} />
                </span>
                {t(`auth.side.${k}`)}
              </li>
            ))}
          </ul>

          <div className="mt-10 flex items-center gap-3 rounded-2xl bg-white p-4 text-ink">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-emerald-600 text-white">
              <BadgeCheck className="size-5" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold">{t("landing.demo.p2")}</p>
              <p className="text-xs text-slate-500">{t("landing.demo.p2State")}</p>
            </div>
            <span className="ms-auto rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
              {t("status.milestone.APPROVED")}
            </span>
          </div>
        </div>

        <p className="relative text-sm text-white/70">
          © {new Date().getFullYear()} {t("meta.brand")} · {t("landing.promise")}
        </p>
      </aside>

      <main className="flex flex-col bg-white">
        <div className="flex items-center justify-between p-5 sm:p-6">
          <Link href={`/${lang}`} className="lg:invisible" aria-label={t("meta.brand")}>
            <Logo lang={lang} />
          </Link>
          <LanguageSwitch className="px-3 py-2 text-slate-600 hover:bg-slate-100" />
        </div>
        <div className="flex flex-1 items-center justify-center px-5 pb-16 sm:px-6">
          <div className="w-full max-w-md">
            <h1 className="text-3xl font-extrabold text-ink">{title}</h1>
            {subtitle && <p className="mt-2 text-slate-500">{subtitle}</p>}
            <div className="mt-8">{children}</div>
          </div>
        </div>
      </main>
    </div>
  );
}
