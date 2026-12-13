import { requirePageUser } from "@/lib/auth";
import { getDictionary } from "@/lib/dictionaries";
import { createT } from "@/lib/i18n";
import { listReports } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import ReportsList from "@/components/ReportsList";

export async function generateMetadata({ params }) {
  const { lang } = await params;
  return { title: createT(await getDictionary(lang))("nav.myReports") };
}

export default async function AdvisorReportsPage({ params }) {
  const { lang } = await params;
  const user = await requirePageUser(lang, ["ADVISOR"]);
  const t = createT(await getDictionary(lang));
  const reports = await listReports(user, { advisorId: user._id });

  return (
    <>
      <PageHeader title={t("advisor.reports.title")} subtitle={t("advisor.reports.subtitle")} />
      <ReportsList reports={reports} emptyText={t("advisor.reports.empty")} projectBaseHref={`/${lang}/advisor/projects`} />
    </>
  );
}
