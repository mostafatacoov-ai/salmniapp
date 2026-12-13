"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Briefcase,
  CalendarClock,
  ChevronDown,
  ClipboardCheck,
  ClipboardList,
  FileCheck2,
  FolderKanban,
  Hammer,
  Home,
  Inbox,
  LayoutDashboard,
  LogOut,
  Route,
  Settings,
  UserRound,
  Users,
  Wallet,
  Wrench,
} from "lucide-react";
import { useT } from "./TranslationProvider";
import { LanguageSwitch } from "./LanguageSwitch";
import { Logo } from "./Logo";
import { Avatar, cn } from "./ui";

const NAV = {
  ADMIN: [
    { key: "dashboard", href: "/admin", icon: LayoutDashboard, exact: true },
    { key: "projects", href: "/admin/projects", icon: Briefcase },
    { key: "requests", href: "/admin/requests", icon: Inbox },
    { key: "scheduler", href: "/admin/scheduler", icon: CalendarClock },
    { key: "users", href: "/admin/users", icon: Users },
    { key: "settings", href: "/admin/settings", icon: Settings },
  ],
  CLIENT: [
    { key: "dashboard", href: "/client", icon: Home, exact: true },
    { key: "myProjects", href: "/client/projects", icon: FolderKanban },
    { key: "reports", href: "/client/reports", icon: FileCheck2 },
    { key: "billing", href: "/client/billing", icon: Wallet },
  ],
  CONTRACTOR: [
    { key: "dashboard", href: "/contractor", icon: Hammer, exact: true },
    { key: "inspectionRequests", href: "/contractor/inspections", icon: ClipboardCheck },
    { key: "defects", href: "/contractor/defects", icon: Wrench },
  ],
  ADVISOR: [
    { key: "route", href: "/advisor", icon: Route, exact: true },
    { key: "inspectionQueue", href: "/advisor/inspections", icon: ClipboardList },
    { key: "myReports", href: "/advisor/reports", icon: FileCheck2 },
  ],
};

function useIsActive() {
  const pathname = usePathname();
  const { lang } = useT();
  return (item) => {
    const full = `/${lang}${item.href}`;
    return item.exact ? pathname === full : pathname === full || pathname.startsWith(`${full}/`);
  };
}

async function logout(lang) {
  await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
  // Full reload on purpose: drops every cached signed-in page from the client router.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign(`/${lang}/login`);
}

function UserMenu({ user }) {
  const { t, lang } = useT();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 rounded-full py-1 pe-2 ps-1 text-ink transition hover:bg-slate-100"
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={user.name}
      >
        <Avatar name={user.name} className="size-8!" />
        <span className="hidden max-w-[10rem] truncate text-sm font-semibold lg:block">{user.name}</span>
        <ChevronDown className="hidden size-4 opacity-70 lg:block" />
      </button>
      {open && (
        <div role="menu" className="animate-fade-in absolute end-0 top-full z-50 mt-2 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-700 shadow-xl">
          <div className="border-b border-slate-100 px-4 py-3">
            <p className="truncate font-bold text-ink">{user.name}</p>
            <p className="truncate text-xs text-slate-500">{user.email}</p>
            <p className="mt-1 text-xs font-semibold text-primary">{t(`roles.${user.role}`)}</p>
          </div>
          <Link
            href={`/${lang}/account`}
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 px-4 py-2.5 text-sm hover:bg-slate-50"
          >
            <UserRound className="size-4 text-slate-400" /> {t("nav.account")}
          </Link>
          <button
            type="button"
            role="menuitem"
            onClick={() => logout(lang)}
            className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50"
          >
            <LogOut className="size-4" /> {t("nav.logout")}
          </button>
        </div>
      )}
    </div>
  );
}

export function AppShell({ user, children }) {
  const { t, lang } = useT();
  const isActive = useIsActive();
  const items = NAV[user.role] || [];

  return (
    <div className="flex min-h-screen flex-col pb-20 md:pb-0">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="bg-brand-gradient h-1" aria-hidden="true" />
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-6">
            <Link href={`/${lang}/${items[0]?.href.slice(1) || ""}`} className="shrink-0" aria-label={t("meta.brand")}>
              <Logo lang={lang} />
            </Link>
            <nav className="hidden items-center gap-1 md:flex">
              {items.map((item) => {
                const Icon = item.icon;
                const active = isActive(item);
                return (
                  <Link
                    key={item.key}
                    href={`/${lang}${item.href}`}
                    className={cn(
                      "flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-semibold transition",
                      active ? "bg-primary-50 text-primary-dark" : "text-slate-600 hover:bg-slate-100 hover:text-ink"
                    )}
                  >
                    <Icon className="size-4" />
                    {t(`nav.${item.key}`)}
                  </Link>
                );
              })}
            </nav>
          </div>
          <div className="flex items-center gap-1 sm:gap-2">
            <span className="hidden rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-ink xl:inline">
              {t(`roles.${user.role}`)}
            </span>
            <LanguageSwitch className="px-3 py-2 text-slate-600 hover:bg-slate-100 hover:text-ink" />
            <UserMenu user={user} />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">{children}</main>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur md:hidden">
        <div className="mx-auto flex h-16 max-w-lg items-stretch justify-around">
          {items.map((item) => {
            const Icon = item.icon;
            const active = isActive(item);
            return (
              <Link
                key={item.key}
                href={`/${lang}${item.href}`}
                className={cn(
                  "flex flex-1 flex-col items-center justify-center gap-1 text-[11px] font-semibold transition",
                  active ? "text-primary" : "text-slate-500"
                )}
              >
                <span className={cn("grid h-7 w-12 place-items-center rounded-full transition", active && "bg-primary-50")}>
                  <Icon className="size-5" />
                </span>
                <span className="max-w-full truncate px-1">{t(`nav.${item.key}`)}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
