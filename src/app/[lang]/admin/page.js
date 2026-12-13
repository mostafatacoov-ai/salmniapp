import Link from "next/link";
import { AlertTriangle, ArrowRight, Briefcase, CalendarClock, Hourglass, Inbox, Plus, UserPlus, Wallet } from "lucide-react";
import { requirePageUser } from "@/lib/auth";
import { getDictionary } from "@/lib/dictionaries";
import { createT } from "@/lib/i18n";
import { adminStats, listActivity, listProjects } from "@/lib/data";
import { formatMoney, formatNumber } from "@/lib/format";
import { ActivityFeed } from "@/components/ActivityFeed";
import { ProjectStatus } from "@/components/StatusBadges";
import { Button, Card, CardHeader, EmptyState, PageHeader, Progress, Stat } from "@/components/ui";

export async function generateMetadata({ params }) {
  const { lang } = await params;
  return { title: createT(await getDictionary(lang))("nav.dashboard") };
}

export default async function AdminDashboard({ params }) {
  const { lang } = await params;
  const user = await requirePageUser(lang, ["ADMIN"]);
  const t = createT(await getDictionary(lang));
  const [stats, activity, projects] = await Promise.all([adminStats(), listActivity(user, 10), listProjects(user)]);

  const notices = projects.filter((p) => !p.advisoryFeePaid && p.paymentNotifiedAt && p.status !== "CANCELLED");
  const attention = [
    stats.pendingRequests > 0 && {
      key: "requests",
      icon: Inbox,
      tone: "text-amber-600 bg-amber-50",
      text: t("admin.attention.requests", { count: stats.pendingRequests }),
      href: `/${lang}/admin/requests`,
    },
    stats.newClients > 0 && {
      key: "newClients",
      icon: UserPlus,
      tone: "text-primary bg-primary-50",
      text: t("admin.attention.newClients", { count: stats.newClients }),
      href: `/${lang}/admin/users?tab=CLIENT`,
    },
    notices.length > 0 && {
      key: "notices",
      icon: Wallet,
      tone: "text-primary bg-primary-50",
      text: t("admin.attention.notices", { count: notices.length }),
      href: `/${lang}/admin/projects?filter=notices`,
    },
    stats.unassignedInspections > 0 && {
      key: "unassigned",
      icon: CalendarClock,
      tone: "text-amber-600 bg-amber-50",
      text: t("admin.attention.unassigned", { count: stats.unassignedInspections }),
      href: `/${lang}/admin/scheduler`,
    },
    stats.fixRequired > 0 && {
      key: "fix",
      icon: AlertTriangle,
      tone: "text-red-600 bg-red-50",
      text: t("admin.attention.fix", { count: stats.fixRequired }),
      href: `/${lang}/admin/scheduler?tab=fix`,
    },
  ].filter(Boolean);

  return (
    <>
      <PageHeader
        title={t("admin.dashboard.title", { name: user.name.split(" ")[0] })}
        subtitle={t("admin.dashboard.subtitle")}
        actions={
          <Button href={`/${lang}/admin/projects?new=1`}>
            <Plus className="size-4" /> {t("admin.projects.new")}
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label={t("admin.stats.active")}
          value={formatNumber(stats.projects.IN_PROGRESS || 0, lang)}
          hint={t("admin.stats.completedHint", { count: formatNumber(stats.projects.COMPLETED || 0, lang) })}
          icon={Briefcase}
          href={`/${lang}/admin/projects?status=IN_PROGRESS`}
        />
        <Stat
          label={t("admin.stats.awaitingFee")}
          value={formatNumber(stats.projects.PENDING_FEE || 0, lang)}
          hint={t("admin.stats.outstanding", { amount: formatMoney(stats.feesOutstanding, lang) })}
          icon={Hourglass}
          tone="amber"
          href={`/${lang}/admin/projects?status=PENDING_FEE`}
        />
        <Stat
          label={t("admin.stats.inspections")}
          value={formatNumber(stats.readyForInspection, lang)}
          hint={t("admin.stats.unassignedHint", { count: formatNumber(stats.unassignedInspections, lang) })}
          icon={CalendarClock}
          tone="ink"
          href={`/${lang}/admin/scheduler`}
        />
        <Stat label={t("admin.stats.collected")} value={formatMoney(stats.feesCollected, lang)} icon={Wallet} tone="green" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader title={t("admin.attention.title")} icon={AlertTriangle} />
            {attention.length ? (
              <ul className="divide-y divide-slate-100">
                {attention.map((a) => (
                  <li key={a.key}>
                    <Link href={a.href} className="flex items-center gap-3 px-5 py-3.5 transition hover:bg-slate-50">
                      <span className={`grid size-9 place-items-center rounded-xl ${a.tone}`}>
                        <a.icon className="size-4" />
                      </span>
                      <span className="flex-1 text-sm font-semibold text-slate-700">{a.text}</span>
                      <ArrowRight className="size-4 text-slate-400 rtl:rotate-180" />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-5 py-6 text-sm text-slate-500">{t("admin.attention.none")}</p>
            )}
          </Card>

          <Card>
            <CardHeader
              title={t("admin.dashboard.recentProjects")}
              icon={Briefcase}
              action={
                <Button href={`/${lang}/admin/projects`} variant="link" size="sm">
                  {t("common.viewAll")}
                </Button>
              }
            />
            {projects.length ? (
              <ul className="divide-y divide-slate-100">
                {projects.slice(0, 6).map((p) => (
                  <li key={p._id}>
                    <Link href={`/${lang}/admin/projects/${p._id}`} className="flex items-center gap-4 px-5 py-3.5 transition hover:bg-slate-50">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-slate-800">{p.title}</p>
                        <p className="truncate text-xs text-slate-500">
                          {p.clientId?.name || "—"} · {p.progress?.current?.title || t("project.allApproved")}
                        </p>
                      </div>
                      <div className="hidden w-32 sm:block">
                        <Progress value={p.progress.approved} total={p.progress.total} />
                      </div>
                      <ProjectStatus status={p.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                icon={Briefcase}
                title={t("admin.projects.emptyTitle")}
                text={t("admin.projects.emptyText")}
                action={<Button href={`/${lang}/admin/projects?new=1`}>{t("admin.projects.new")}</Button>}
              />
            )}
          </Card>
        </div>

        <Card className="h-fit">
          <CardHeader title={t("activity.title")} />
          <ActivityFeed items={activity} />
        </Card>
      </div>
    </>
  );
}
