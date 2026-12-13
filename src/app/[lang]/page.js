import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Camera,
  Check,
  ClipboardCheck,
  FileSignature,
  HardHat,
  ImageIcon,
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
import { DEFAULT_CHECKLIST, ROLE_HOME } from "@/lib/constants";
import { Logo } from "@/components/Logo";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { Button, cn } from "@/components/ui";

async function loadSettings() {
  try {
    await connectDB();
    return await getSettings();
  } catch {
    return null;
  }
}

function StageDot({ state, n }) {
  if (state === "done") {
    return (
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-emerald-600 text-white">
        <Check className="size-4" strokeWidth={3} />
      </span>
    );
  }
  if (state === "current") {
    return <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent text-sm font-semibold text-ink">{n}</span>;
  }
  return <span className="grid size-8 shrink-0 place-items-center rounded-full border-2 border-slate-200 bg-white text-sm font-semibold text-slate-400">{n}</span>;
}

// Product mock-ups (milestone timeline + on-site checklist), not stock imagery.
function HeroIllustration({ t, lang }) {
  const stages = [
    { key: "p1", state: "done" },
    { key: "p2", state: "done" },
    { key: "p3", state: "current" },
    { key: "p4", state: "next" },
  ];
  const checklist = DEFAULT_CHECKLIST[lang].slice(0, 3);
  return (
    <div className="relative mx-auto w-full max-w-md pb-28 sm:pb-20">
      <div className="relative rounded-3xl bg-white p-5 text-ink shadow-2xl shadow-ink/25">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-400">{t("landing.demo.project")}</p>
            <p className="truncate font-bold">{t("landing.demo.title")}</p>
          </div>
          <span className="rounded-full bg-primary-50 px-2.5 py-1 text-xs font-semibold text-primary-dark">{t("status.project.IN_PROGRESS")}</span>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
          <div className="bg-brand-gradient h-full w-1/2 rounded-full" />
        </div>
        <ol className="relative mt-5 space-y-3">
          <span className="absolute start-4 top-4 bottom-4 w-px bg-slate-200" aria-hidden="true" />
          {stages.map((s, i) => (
            <li key={s.key} className="relative flex items-center gap-3">
              <StageDot state={s.state} n={i + 1} />
              <div className="min-w-0 flex-1">
                <p className={cn("text-sm font-bold", s.state === "next" ? "text-slate-400" : "text-ink")}>{t(`landing.demo.${s.key}`)}</p>
                <p className="text-xs text-slate-500">{t(`landing.demo.${s.key}State`)}</p>
              </div>
              {s.state === "done" && <BadgeCheck className="size-5 text-emerald-600" />}
              {s.state === "current" && <Camera className="size-5 text-amber-600" />}
            </li>
          ))}
        </ol>
      </div>

      <div className="absolute -start-2 bottom-0 w-64 rounded-2xl border border-slate-200 bg-white p-4 text-ink shadow-xl shadow-ink/20 sm:-start-10">
        <div className="flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-xl bg-accent-50 text-amber-700">
            <ClipboardCheck className="size-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold">{t("landing.report.card")}</p>
            <p className="truncate text-xs text-slate-500">{t("landing.demo.p3")}</p>
          </div>
        </div>
        <ul className="mt-3 space-y-1.5">
          {checklist.map((item) => (
            <li key={item} className="flex items-center gap-2 text-xs text-slate-600">
              <span className="grid size-4 shrink-0 place-items-center rounded-full bg-emerald-600 text-white">
                <Check className="size-2.5" strokeWidth={4} />
              </span>
              <span className="truncate">{item}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function ReportPreview({ t, lang }) {
  const checklist = DEFAULT_CHECKLIST[lang].slice(0, 5);
  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-canvas px-5 py-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-slate-500">{t("landing.report.card")}</p>
          <p className="truncate font-bold text-ink">{t("landing.demo.p2")}</p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200 ring-inset">
          <BadgeCheck className="size-3.5" /> {t("status.report.APPROVED")}
        </span>
      </div>
      <div className="grid gap-6 p-5 sm:grid-cols-[1.2fr_1fr]">
        <ul className="space-y-2.5">
          {checklist.map((item) => (
            <li key={item} className="flex items-start gap-2.5 text-sm text-slate-700">
              <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-emerald-600 text-white">
                <Check className="size-3" strokeWidth={3} />
              </span>
              {item}
            </li>
          ))}
        </ul>
        <div>
          <p className="text-xs font-semibold text-slate-500">{t("landing.report.photos")}</p>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {[0, 1, 2, 3, 4, 5].map((n) => (
              <span key={n} className="grid aspect-square place-items-center rounded-xl border border-dashed border-slate-300 bg-canvas text-slate-400">
                <ImageIcon className="size-5" />
              </span>
            ))}
          </div>
        </div>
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
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="bg-brand-gradient h-1" aria-hidden="true" />
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:h-[4.5rem] sm:px-6">
          <Link href={`/${lang}`} aria-label={t("meta.brand")}>
            <Logo lang={lang} />
          </Link>
          <nav className="flex items-center gap-1 sm:gap-2">
            <a href="#how" className="hidden rounded-full px-3 py-2 text-sm font-semibold text-slate-600 hover:text-ink md:block">
              {t("landing.nav.how")}
            </a>
            <a href="#roles" className="hidden rounded-full px-3 py-2 text-sm font-semibold text-slate-600 hover:text-ink md:block">
              {t("landing.nav.roles")}
            </a>
            <LanguageSwitch className="px-3 py-2 text-slate-600 hover:bg-slate-100 hover:text-ink" />
            {dashboard ? (
              <Button href={dashboard} variant="primary" size="sm">
                {t("landing.goToDashboard")}
              </Button>
            ) : (
              <Button href={`/${lang}/login`} variant="secondary" size="sm">
                {t("auth.signIn")}
              </Button>
            )}
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="bg-brand-gradient relative overflow-hidden py-16 text-white sm:py-24">
        <div className="bg-blueprint pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-4 sm:px-6 lg:grid-cols-2">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-sm font-semibold ring-1 ring-white/20 ring-inset">
              <ShieldCheck className="size-4 text-accent" /> {t("landing.badge")}
            </span>
            <h1 className="mt-6 text-4xl font-extrabold sm:text-5xl lg:text-6xl">
              {/* Break after the dash so "stage by stage" / "مرحلة بمرحلة" stays on one line. */}
              {t("landing.title")
                .split(/(?<=—)\s*/)
                .map((part) => (
                  <span key={part} className="block">
                    {part}
                  </span>
                ))}
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/90">{t("landing.subtitle")}</p>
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
                  <Button href={`/${lang}/login`} size="lg" className="border border-white/50 bg-transparent shadow-none hover:bg-white/10">
                    {t("auth.signIn")}
                  </Button>
                </>
              )}
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold text-white/90">
              {["b1", "b2", "b3"].map((k) => (
                <li key={k} className="flex items-center gap-2">
                  <Check className="size-4 text-accent" strokeWidth={3} /> {t(`landing.bullets.${k}`)}
                </li>
              ))}
            </ul>
          </div>
          <HeroIllustration t={t} lang={lang} />
        </div>
      </section>

      {/* How it works: the core promise */}
      <section id="how" className="scroll-mt-20 py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-sm font-semibold tracking-wide text-primary uppercase">{t("landing.how.kicker")}</p>
            <h2 className="mt-2 text-3xl font-extrabold text-ink sm:text-4xl">{t("landing.how.title")}</h2>
            <p className="mt-3 text-slate-500">{t("landing.how.subtitle")}</p>
          </div>
          <ol className="relative mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <span className="absolute inset-x-[12.5%] top-6 hidden h-0.5 bg-slate-200 lg:block" aria-hidden="true" />
            {steps.map(({ icon: Icon, key }, i) => {
              const last = i === steps.length - 1;
              return (
                <li key={key} className="relative flex flex-col items-center text-center">
                  <span
                    className={cn(
                      "relative grid size-12 place-items-center rounded-full text-lg font-semibold ring-8 ring-white",
                      last ? "bg-accent text-ink" : "bg-primary text-white"
                    )}
                  >
                    {i + 1}
                  </span>
                  <div className={cn("card mt-5 w-full flex-1 p-6", last && "border-accent/60 bg-accent-50/40")}>
                    <span className={cn("mx-auto grid size-11 place-items-center rounded-xl", last ? "bg-accent text-ink" : "bg-primary-50 text-primary")}>
                      <Icon className="size-5" />
                    </span>
                    <h3 className="mt-4 text-lg font-bold text-ink">{t(`landing.how.${key}`)}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-500">{t(`landing.how.${key}Text`)}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* Transparent reports */}
      <section className="bg-canvas py-20 sm:py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2">
          <div>
            <p className="text-sm font-semibold tracking-wide text-primary uppercase">{t("landing.report.kicker")}</p>
            <h2 className="mt-2 text-3xl font-extrabold text-ink sm:text-4xl">{t("landing.report.title")}</h2>
            <p className="mt-4 leading-relaxed text-slate-600">{t("landing.report.text")}</p>
            <ul className="mt-6 space-y-3">
              {["p1", "p2", "p3"].map((k) => (
                <li key={k} className="flex items-center gap-3 font-semibold text-ink">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-emerald-600 text-white">
                    <Check className="size-4" strokeWidth={3} />
                  </span>
                  {t(`landing.report.${k}`)}
                </li>
              ))}
            </ul>
          </div>
          <ReportPreview t={t} lang={lang} />
        </div>
      </section>

      {/* Roles */}
      <section id="roles" className="scroll-mt-20 py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold tracking-wide text-primary uppercase">{t("landing.roles.kicker")}</p>
            <h2 className="mt-2 text-3xl font-extrabold text-ink sm:text-4xl">{t("landing.roles.title")}</h2>
          </div>
          <div className="mt-14 grid gap-6 lg:grid-cols-3">
            {roles.map(({ icon: Icon, key }) => (
              <div key={key} className="card p-7">
                <span className="grid size-12 place-items-center rounded-xl bg-primary-50 text-primary">
                  <Icon className="size-6" />
                </span>
                <h3 className="mt-5 text-xl font-bold text-ink">{t(`landing.roles.${key}`)}</h3>
                <ul className="mt-4 space-y-2.5">
                  {["1", "2", "3"].map((n) => (
                    <li key={n} className="flex gap-2.5 text-sm text-slate-600">
                      <Check className="mt-1 size-4 shrink-0 text-emerald-600" strokeWidth={3} />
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
      <section className="pb-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="relative overflow-hidden rounded-3xl bg-ink px-6 py-12 text-center text-white sm:px-12">
            <div className="bg-brand-gradient absolute inset-x-0 top-0 h-1" aria-hidden="true" />
            <div className="relative">
              <h2 className="text-3xl font-extrabold">{t("landing.cta.title")}</h2>
              <p className="mx-auto mt-3 max-w-xl text-white/75">{t("landing.cta.text")}</p>
              <div className="mt-7 flex flex-wrap justify-center gap-3">
                {signupOpen && !dashboard && (
                  <Button href={`/${lang}/register`} variant="accent" size="lg">
                    {t("landing.ctaStart")}
                  </Button>
                )}
                <Button href={dashboard || `/${lang}/login`} size="lg" className="border border-white/40 bg-transparent shadow-none hover:bg-white/10">
                  {dashboard ? t("landing.goToDashboard") : t("auth.signIn")}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-5 px-4 text-sm text-slate-500 sm:flex-row sm:px-6">
          <div className="flex flex-col items-center gap-2 sm:items-start">
            <Logo lang={lang} size="sm" />
            <p className="text-xs">{t("landing.badge")}</p>
          </div>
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
