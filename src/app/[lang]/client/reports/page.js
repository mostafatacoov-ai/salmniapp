import { requirePageUser } from "@/lib/auth";
import { getDictionary } from "@/lib/dictionaries";
import { createT } from "@/lib/i18n";
import { listReports } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import ReportsList from "@/components/ReportsList";

export async function generateMetadata({ params }) {
  const { lang } = await params;
  return { title: createT(await getDictionary(lang))("nav.reports") };
}

export default async function ClientReportsPage({ params }) {
  const { lang } = await params;
  const user = await requirePageUser(lang, ["CLIENT"]);
  const t = createT(await getDictionary(lang));
  const reports = await listReports(user);

  return (
    <>
      <PageHeader title={t("client.reports.title")} subtitle={t("client.reports.subtitle")} />
      <ReportsList reports={reports} emptyText={t("client.noReports")} projectBaseHref={`/${lang}/client/projects`} />
    </>
  );
}
