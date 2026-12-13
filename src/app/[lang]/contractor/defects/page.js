import { requirePageUser } from "@/lib/auth";
import { getDictionary } from "@/lib/dictionaries";
import { createT } from "@/lib/i18n";
import { listMilestones, listReports } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import { DefectsList } from "../ContractorWidgets";

export async function generateMetadata({ params }) {
  const { lang } = await params;
  return { title: createT(await getDictionary(lang))("nav.defects") };
}

export default async function ContractorDefectsPage({ params }) {
  const { lang } = await params;
  const user = await requirePageUser(lang, ["CONTRACTOR"]);
  const t = createT(await getDictionary(lang));
  const [milestones, reports] = await Promise.all([
    listMilestones(user, { statuses: ["FIX_REQUIRED"], onlyActiveProjects: true }),
    listReports(user),
  ]);

  return (
    <>
      <PageHeader title={t("contractor.defects.title")} subtitle={t("contractor.defects.subtitle")} />
      <DefectsList milestones={milestones} reports={reports.filter((r) => r.status === "REJECTED")} />
    </>
  );
}
