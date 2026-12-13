import { Wallet } from "lucide-react";
import { requirePageUser } from "@/lib/auth";
import { getDictionary } from "@/lib/dictionaries";
import { createT } from "@/lib/i18n";
import { listMilestones, listProjects } from "@/lib/data";
import { Alert, PageHeader } from "@/components/ui";
import { InspectionRequests } from "../ContractorWidgets";

export async function generateMetadata({ params }) {
  const { lang } = await params;
  return { title: createT(await getDictionary(lang))("nav.inspectionRequests") };
}

export default async function ContractorInspectionsPage({ params }) {
  const { lang } = await params;
  const user = await requirePageUser(lang, ["CONTRACTOR"]);
  const t = createT(await getDictionary(lang));
  const [milestones, projects] = await Promise.all([
    listMilestones(user, { statuses: ["PENDING", "READY_FOR_INSPECTION"] }),
    listProjects(user, { status: "PENDING_FEE" }),
  ]);

  return (
    <>
      <PageHeader title={t("contractor.requests.title")} subtitle={t("contractor.requests.subtitle")} />
      {projects.length > 0 && (
        <Alert tone="amber" icon={Wallet} title={t("contractor.notActiveTitle")} className="mb-6">
          {t("contractor.notActiveList", { projects: projects.map((p) => p.title).join(lang === "ar" ? "، " : ", ") })}
        </Alert>
      )}
      <InspectionRequests milestones={milestones} />
    </>
  );
}
