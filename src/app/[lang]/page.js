import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Camera,
  Check,
  ClipboardCheck,
  FileSignature,
  HardHat,
  Mail,
  Phone,
  ShieldCheck,
  UserRound,
  Wallet,
} from "lucide-react";
import { getDictionary } from "@/lib/dictionaries";
import { createT } from "@/lib/i18n";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { ROLE_HOME } from "@/lib/constants";
import { Logo } from "@/components/Logo";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { Button } from "@/components/ui";

async function loadSettings() {
  try {
    await connectDB();
    return await getSettings();
  } catch {
    return null;
  }
}

function HeroIllustration({ t }) {
  const phases = [
    { key: "p1", state: "done" },
    { key: "p2", state: "done" },
    { key: "p3", state: "current" },
    { key: "p4", state: "next" },
  ];
  return (
    <div className="relative mx-auto w-full max-w-md">
      <div className="absolute -inset-6 rounded-[2.5rem] bg-white/10 blur-2xl" />
      <div className="relative rounded-3xl bg-white p-5 shadow-2xl shadow-black/20">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400">{t("landing.demo.project")}</p>
            <p className="font-bold text-ink">{t("landing.demo.title")}</p>
          </div>
          <span className="rounded-full bg-sky-50 px-2.5 py-1 text-xs font-bold text-sky-700">{t("status.project.IN_PROGRESS")}</span>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full w-1/2 rounded-full bg-primary" />
        </div>
        <ul className="mt-5 space-y-3">
          {phases.map((p, i) => (
            <li key={p.key} className="flex items-center gap-3">
              <span
                className={
                  p.state === "done"
                    ? "grid size-8 place-items-center rounded-full bg-emerald-500 text-white"
                    : p.state === "current"
                      ? "grid size-8 place-items-center rounded-full bg-amber-400 text-sm font-bold text-ink"
                      : "grid size-8 place-items-center rounded-full border-2 border-slate-200 text-sm font-bold text-slate-400"
                }
              >
                {p.state === "done" ? <Check className="size-4" strokeWidth={3} /> : i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className={p.state === "next" ? "text-sm font-semibold text-slate-400" : "text-sm font-semibold text-slate-800"}>
                  {t(`landing.demo.${p.key}`)}
                </p>
                <p className="text-xs text-slate-400">{t(`landing.demo.${p.key}State`)}</p>
              </div>
              {p.state === "done" && <BadgeCheck className="size-5 text-emerald-500" />}
              {p.state === "current" && <Camera className="size-5 text-amber-500" />}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default async function LandingPage({ params }) {
  const { lang } = await params;
  const dict = await getDictionary(lang);
  const t = createT(dict);
  const [session, settings] = await Promise.all([getSession(), loadSettings()]);
  const dashboard = session ? `/${lang}/${ROLE_HOME[session.role]}` : null;
  const signupOpen = settings?.allowClientSignup !== false;

  const steps = [
    { icon: FileSignature, key: "s1" },
    { icon: HardHat, key: "s2" },
    { icon: ClipboardCheck, key: "s3" },
    { icon: Wallet, key: "s4" },
  ];
  const roles = [
    { icon: UserRound, key: "client" },
    { icon: HardHat, key: "contractor" },
    { icon: ShieldCheck, key: "advisor" },
  ];

  return (
    <div className="min-h-screen bg-white">
      <header className="absolute inset-x-0 top-0 z-20">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href={`/${lang}`}>
            <Logo lang={lang} light />
          </Link>
          <nav className="flex items-center gap-1 sm:gap-2">
            <a href="#how" className="hidden rounded-full px-3 py-2 text-sm font-semibold text-white/85 hover:text-white md:block">
              {t("landing.nav.how")}
            </a>
            <a href="#roles" className="hidden rounded-full px-3 py-2 text-sm font-semibold text-white/85 hover:text-white md:block">
              {t("landing.nav.roles")}
            </a>
            <LanguageSwitch className="px-3 py-2 text-white/90 hover:bg-white/10" />
            {dashboard ? (
              <Button href={dashboard} variant="accent" size="sm">
                {t("landing.goToDashboard")}
              </Button>
            ) : (
              <Button href={`/${lang}/login`} variant="secondary" size="sm" className="border-white/0">
                {t("auth.signIn")}
              </Button>
            )}
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary via-[#008796] to-[#00695c] pt-28 pb-20 text-white sm:pt-36 sm:pb-28">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{ backgroundImage: "radial-gradient(circle at 1px 1px, white 1px, transparent 0)", backgroundSize: "28px 28px" }}
        />
        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-4 sm:px-6 lg:grid-cols-2">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-sm font-semibold">
              <ShieldCheck className="size-4 text-accent" /> {t("landing.badge")}
            </span>
            <h1 className="mt-5 text-4xl leading-tight font-extrabold tracking-tight sm:text-5xl lg:text-6xl">{t("landing.title")}</h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/85">{t("landing.subtitle")}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              {dashboard ? (
                <Button href={dashboard} variant="accent" size="lg">
                  {t("landing.goToDashboard")} <ArrowRight className="size-5 rtl:rotate-180" />
                </Button>
              ) : (
                <>
                  {signupOpen && (
                    <Button href={`/${lang}/register`} variant="accent" size="lg">
                      {t("landing.ctaStart")} <ArrowRight className="size-5 rtl:rotate-180" />
                    </Button>
                  )}
                  <Button href={`/${lang}/login`} size="lg" className="border border-white/40 bg-white/10 shadow-none hover:bg-white/20">
                    {t("auth.signIn")}
                  </Button>
                </>
              )}
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/85">
              {["b1", "b2", "b3"].map((k) => (
                <li key={k} className="flex items-center gap-2">
                  <Check className="size-4 text-accent" strokeWidth={3} /> {t(`landing.bullets.${k}`)}
                </li>
              ))}
            </ul>
          </div>
          <HeroIllustration t={t} />
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="scroll-mt-10 py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-bold tracking-wide text-primary uppercase">{t("landing.how.kicker")}</p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">{t("landing.how.title")}</h2>
            <p className="mt-3 text-slate-500">{t("landing.how.subtitle")}</p>
          </div>
          <ol className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map(({ icon: Icon, key }, i) => (
              <li key={key} className="card relative p-6">
                <span className="absolute end-5 top-5 text-4xl font-extrabold text-slate-100">{i + 1}</span>
                <span className="grid size-12 place-items-center rounded-2xl bg-primary-50 text-primary">
                  <Icon className="size-6" />
                </span>
                <h3 className="mt-5 text-lg font-bold text-ink">{t(`landing.how.${key}`)}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-500">{t(`landing.how.${key}Text`)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Roles */}
      <section id="roles" className="scroll-mt-10 bg-canvas py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-bold tracking-wide text-primary uppercase">{t("landing.roles.kicker")}</p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">{t("landing.roles.title")}</h2>
          </div>
          <div className="mt-14 grid gap-6 lg:grid-cols-3">
            {roles.map(({ icon: Icon, key }) => (
              <div key={key} className="card p-7">
                <span className="grid size-12 place-items-center rounded-2xl bg-accent-50 text-amber-600">
                  <Icon className="size-6" />
                </span>
                <h3 className="mt-5 text-xl font-bold text-ink">{t(`landing.roles.${key}`)}</h3>
                <ul className="mt-4 space-y-2.5">
                  {["1", "2", "3"].map((n) => (
                    <li key={n} className="flex gap-2.5 text-sm text-slate-600">
                      <Check className="mt-0.5 size-4 shrink-0 text-primary" strokeWidth={3} />
                      {t(`landing.roles.${key}${n}`)}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="relative overflow-hidden rounded-3xl bg-ink px-6 py-12 text-center text-white sm:px-12">
            <div className="absolute -end-16 -top-16 size-64 rounded-full bg-primary/40 blur-3xl" />
            <div className="absolute -start-16 -bottom-16 size-64 rounded-full bg-accent/20 blur-3xl" />
            <div className="relative">
              <h2 className="text-3xl font-extrabold tracking-tight">{t("landing.cta.title")}</h2>
              <p className="mx-auto mt-3 max-w-xl text-white/75">{t("landing.cta.text")}</p>
              <div className="mt-7 flex flex-wrap justify-center gap-3">
                {signupOpen && !dashboard && (
                  <Button href={`/${lang}/register`} variant="accent" size="lg">
                    {t("landing.ctaStart")}
                  </Button>
                )}
                <Button href={dashboard || `/${lang}/login`} size="lg" className="border border-white/30 bg-white/10 shadow-none hover:bg-white/20">
                  {dashboard ? t("landing.goToDashboard") : t("auth.signIn")}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-100 py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-sm text-slate-500 sm:flex-row sm:px-6">
          <Logo lang={lang} />
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
            {settings?.supportEmail && (
              <a href={`mailto:${settings.supportEmail}`} className="flex items-center gap-1.5 hover:text-primary">
                <Mail className="size-4" /> {settings.supportEmail}
              </a>
            )}
            {settings?.supportPhone && (
              <a href={`tel:${settings.supportPhone}`} className="flex items-center gap-1.5 hover:text-primary" dir="ltr">
                <Phone className="size-4" /> {settings.supportPhone}
              </a>
            )}
            <span>
              © {new Date().getFullYear()} {t("meta.brand")}
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
