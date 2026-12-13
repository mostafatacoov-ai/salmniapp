import { AlertTriangle, Briefcase, CheckCircle2, Hourglass } from "lucide-react";
import { requirePageUser } from "@/lib/auth";
import { getDictionary } from "@/lib/dictionaries";
import { createT } from "@/lib/i18n";
import { listMilestones, listProjects } from "@/lib/data";
import { formatNumber } from "@/lib/format";
import { ProjectListCard } from "@/components/ProjectCards";
import { Card, EmptyState, PageHeader, Stat } from "@/components/ui";
import { NextSteps } from "./ContractorWidgets";

export async function generateMetadata({ params }) {
  const { lang } = await params;
  return { title: createT(await getDictionary(lang))("nav.dashboard") };
}

export default async function ContractorDashboard({ params }) {
  const { lang } = await params;
  const user = await requirePageUser(lang, ["CONTRACTOR"]);
  const t = createT(await getDictionary(lang));
  const [projects, milestones] = await Promise.all([
    listProjects(user),
    listMilestones(user, { statuses: ["PENDING", "READY_FOR_INSPECTION", "FIX_REQUIRED"] }),
  ]);

  const count = (status) => milestones.filter((m) => m.status === status && m.projectId?.status === "IN_PROGRESS").length;

  return (
    <>
      <PageHeader title={t("contractor.dashboard.title", { name: user.name.split(" ")[0] })} subtitle={t("contractor.dashboard.subtitle")} />

      {projects.length === 0 ? (
        <Card>
          <EmptyState icon={Briefcase} title={t("contractor.noProjectsTitle")} text={t("contractor.noProjectsText")} />
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label={t("contractor.stats.active")} value={formatNumber(projects.filter((p) => p.status === "IN_PROGRESS").length, lang)} icon={Briefcase} />
            <Stat
              label={t("contractor.stats.waiting")}
              value={formatNumber(count("READY_FOR_INSPECTION"), lang)}
              icon={Hourglass}
              tone="amber"
              href={`/${lang}/contractor/inspections`}
            />
            <Stat
              label={t("contractor.stats.fix")}
              value={formatNumber(count("FIX_REQUIRED"), lang)}
              icon={AlertTriangle}
              tone="red"
              href={`/${lang}/contractor/defects`}
            />
            <Stat
              label={t("contractor.stats.completed")}
              value={formatNumber(projects.filter((p) => p.status === "COMPLETED").length, lang)}
              icon={CheckCircle2}
              tone="green"
            />
          </div>

          <div className="mt-6">
            <NextSteps projects={projects} milestones={milestones} />
          </div>

          <h2 className="mt-8 mb-3 text-lg font-bold text-ink">{t("contractor.myProjects")}</h2>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {projects.map((p) => (
              <ProjectListCard key={p._id} project={p} href={`/${lang}/contractor/projects/${p._id}`} />
            ))}
          </div>
        </>
      )}
    </>
  );
}
