import Link from "next/link";
import { Check } from "lucide-react";
import { Logo } from "./Logo";
import { LanguageSwitch } from "./LanguageSwitch";

// Split layout used by the login, sign-up and setup screens.
export function AuthFrame({ lang, t, title, subtitle, children }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.1fr]">
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-primary via-[#008796] to-[#00695c] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{ backgroundImage: "radial-gradient(circle at 1px 1px, white 1px, transparent 0)", backgroundSize: "28px 28px" }}
        />
        <Link href={`/${lang}`} className="relative">
          <Logo lang={lang} light />
        </Link>
        <div className="relative max-w-md">
          <h2 className="text-4xl leading-tight font-extrabold">{t("auth.sideTitle")}</h2>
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
        </div>
        <p className="relative text-sm text-white/60">© {new Date().getFullYear()} {t("meta.brand")}</p>
      </aside>

      <main className="flex flex-col bg-white">
        <div className="flex items-center justify-between p-5 sm:p-6">
          <Link href={`/${lang}`} className="lg:invisible">
            <Logo lang={lang} />
          </Link>
          <LanguageSwitch className="px-3 py-2 text-slate-600 hover:bg-slate-100" />
        </div>
        <div className="flex flex-1 items-center justify-center px-5 pb-16 sm:px-6">
          <div className="w-full max-w-md">
            <h1 className="text-3xl font-extrabold tracking-tight text-ink">{title}</h1>
            {subtitle && <p className="mt-2 text-slate-500">{subtitle}</p>}
            <div className="mt-8">{children}</div>
          </div>
        </div>
      </main>
    </div>
  );
}
