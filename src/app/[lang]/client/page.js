import { CheckCircle2, FileCheck2, FolderKanban, Hourglass, Mail, Phone, Wallet } from "lucide-react";
import { requirePageUser } from "@/lib/auth";
import { getDictionary } from "@/lib/dictionaries";
import { createT } from "@/lib/i18n";
import { listActivity, listProjectRequests, listProjects, listReports } from "@/lib/data";
import { getSettings } from "@/lib/settings";
import { formatMoney, formatNumber } from "@/lib/format";
import { ActivityFeed } from "@/components/ActivityFeed";
import { ProjectListCard } from "@/components/ProjectCards";
import { ClientRequestList, RequestProjectButton } from "@/components/ProjectRequests";
import { ReportView } from "@/components/ReportView";
import { Alert, Button, Card, CardHeader, EmptyState, PageHeader, Stat } from "@/components/ui";

export async function generateMetadata({ params }) {
  const { lang } = await params;
  return { title: createT(await getDictionary(lang))("nav.dashboard") };
}

export default async function ClientDashboard({ params }) {
  const { lang } = await params;
  const user = await requirePageUser(lang, ["CLIENT"]);
  const t = createT(await getDictionary(lang));
  const [projects, reports, activity, settings, recentRequests] = await Promise.all([
    listProjects(user),
    listReports(user, { limit: 3 }),
    listActivity(user, 8),
    getSettings(),
    // Requests still under review, plus ones decided in the last 30 days.
    listProjectRequests(user, { recentDays: 30 }),
  ]);

  const live = projects.filter((p) => p.status !== "CANCELLED");
  const allUnpaid = live.filter((p) => !p.advisoryFeePaid);
  const unnotified = allUnpaid.filter((p) => !p.paymentNotifiedAt);
  const approved = live.reduce((s, p) => s + p.progress.approved, 0);
  const waiting = live.reduce((s, p) => s + p.progress.ready, 0);
  const due = allUnpaid.reduce((s, p) => s + p.advisoryFee, 0);
  const unnotifiedDue = unnotified.reduce((s, p) => s + p.advisoryFee, 0);

  return (
    <>
      <PageHeader
        title={t("client.dashboard.title", { name: user.name.split(" ")[0] })}
        subtitle={t("client.dashboard.subtitle")}
        actions={projects.length > 0 && <RequestProjectButton />}
      />

      {unnotified.length > 0 && (
        <Alert tone="amber" icon={Wallet} title={t("client.feeDueTitle")} className="mb-6">
          <p>{t("client.feeDueSummary", { count: unnotified.length, amount: formatMoney(unnotifiedDue, lang) })}</p>
          <Button href={`/${lang}/client/billing`} size="sm" variant="accent" className="mt-3">
            {t("client.goToBilling")}
          </Button>
        </Alert>
      )}

      {projects.length === 0 ? (
        <Card>
          <EmptyState
            icon={FolderKanban}
            title={t("client.noProjectsTitle")}
            text={t("client.noProjectsText")}
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <RequestProjectButton />
                {settings.supportPhone && (
                  <Button href={`tel:${settings.supportPhone}`} variant="secondary">
                    <Phone className="size-4" /> <span dir="ltr">{settings.supportPhone}</span>
                  </Button>
                )}
                {settings.supportEmail && (
                  <Button href={`mailto:${settings.supportEmail}`} variant="secondary">
                    <Mail className="size-4" /> {settings.supportEmail}
                  </Button>
                )}
              </div>
            }
          />
        </Card>
      ) : null}

      {recentRequests.length > 0 && (
        <div className={projects.length ? "mb-6" : "mt-6"}>
          <ClientRequestList requests={recentRequests} lang={lang} />
        </div>
      )}

      {projects.length > 0 && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label={t("client.stats.projects")} value={formatNumber(live.length, lang)} icon={FolderKanban} href={`/${lang}/client/projects`} />
            <Stat label={t("client.stats.approved")} value={formatNumber(approved, lang)} icon={CheckCircle2} tone="green" />
            <Stat label={t("client.stats.waiting")} value={formatNumber(waiting, lang)} icon={Hourglass} tone="amber" />
            <Stat label={t("client.stats.due")} value={formatMoney(due, lang)} icon={Wallet} tone={due ? "red" : "teal"} href={`/${lang}/client/billing`} />
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              <section>
                <h2 className="mb-3 text-lg font-bold text-ink">{t("client.yourProjects")}</h2>
                <div className="grid gap-4 md:grid-cols-2">
                  {projects.map((p) => (
                    <ProjectListCard key={p._id} project={p} href={`/${lang}/client/projects/${p._id}`} />
                  ))}
                </div>
              </section>

              <Card>
                <CardHeader
                  title={t("client.latestReports")}
                  icon={FileCheck2}
                  action={
                    reports.length > 0 && (
                      <Button href={`/${lang}/client/reports`} variant="link" size="sm">
                        {t("common.viewAll")}
                      </Button>
                    )
                  }
                />
                <div className="space-y-3 p-5">
                  {reports.length ? (
                    reports.map((r) => <ReportView key={r._id} report={r} showPhase compact projectBaseHref={`/${lang}/client/projects`} />)
                  ) : (
                    <p className="text-center text-sm text-slate-500">{t("client.noReports")}</p>
                  )}
                </div>
              </Card>
            </div>

            <Card className="h-fit">
              <CardHeader title={t("activity.title")} />
              <ActivityFeed items={activity} />
            </Card>
          </div>
        </>
      )}
    </>
  );
}
