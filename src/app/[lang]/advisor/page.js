import { AlertTriangle, ClipboardList, FileCheck2, Route } from "lucide-react";
import { requirePageUser } from "@/lib/auth";
import { getDictionary } from "@/lib/dictionaries";
import { createT } from "@/lib/i18n";
import { advisorStats, listMilestones } from "@/lib/data";
import { formatDate, formatNumber, toDateInput } from "@/lib/format";
import { Button, PageHeader, Stat } from "@/components/ui";
import { VisitList } from "./AdvisorWidgets";

export async function generateMetadata({ params }) {
  const { lang } = await params;
  return { title: createT(await getDictionary(lang))("nav.route") };
}

export default async function AdvisorDashboard({ params }) {
  const { lang } = await params;
  const user = await requirePageUser(lang, ["ADVISOR"]);
  const t = createT(await getDictionary(lang));
  const [queue, stats] = await Promise.all([
    listMilestones(user, { statuses: ["READY_FOR_INSPECTION"], onlyActiveProjects: true }),
    advisorStats(user),
  ]);

  const mine = queue.filter((m) => m.advisorId?._id === user._id);
  const unassigned = queue.filter((m) => !m.advisorId);
  const today = toDateInput(new Date());
  const todays = mine.filter((m) => m.scheduledFor && toDateInput(m.scheduledFor) <= today);
  const upcoming = mine.filter((m) => m.scheduledFor && toDateInput(m.scheduledFor) > today);
  const unscheduled = mine.filter((m) => !m.scheduledFor);

  return (
    <>
      <PageHeader
        title={t("advisor.dashboard.title", { name: user.name.split(" ")[0] })}
        subtitle={t("advisor.dashboard.subtitle", { date: formatDate(new Date(), lang, { dateStyle: "full" }) })}
        actions={
          <Button href={`/${lang}/advisor/inspections`} variant="secondary">
            <ClipboardList className="size-4" /> {t("nav.inspectionQueue")}
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label={t("advisor.stats.mine")} value={formatNumber(mine.length, lang)} icon={Route} href={`/${lang}/advisor/inspections?tab=mine`} />
        <Stat label={t("advisor.stats.open")} value={formatNumber(unassigned.length, lang)} icon={ClipboardList} tone="amber" href={`/${lang}/advisor/inspections?tab=unassigned`} />
        <Stat label={t("advisor.stats.week")} value={formatNumber(stats.week, lang)} icon={FileCheck2} tone="green" href={`/${lang}/advisor/reports`} />
        <Stat label={t("advisor.stats.defects")} value={formatNumber(stats.rejectedWeek, lang)} icon={AlertTriangle} tone="red" />
      </div>

      <section className="mt-8">
        <h2 className="mb-3 text-lg font-bold text-ink">{t("advisor.today")}</h2>
        <VisitList milestones={todays} emptyTitle={t("advisor.noVisitsToday")} emptyText={t("advisor.noVisitsTodayText")} />
      </section>

      {upcoming.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 text-lg font-bold text-ink">{t("advisor.upcoming")}</h2>
          <VisitList milestones={upcoming} />
        </section>
      )}

      {unscheduled.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 text-lg font-bold text-ink">{t("advisor.unscheduled")}</h2>
          <VisitList milestones={unscheduled} />
        </section>
      )}
    </>
  );
}
