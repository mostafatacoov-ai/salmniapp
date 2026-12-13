import { requirePageUser } from "@/lib/auth";
import { getDictionary } from "@/lib/dictionaries";
import { createT } from "@/lib/i18n";
import { listMilestones, listPeopleByRole } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import SchedulerClient from "./SchedulerClient";

export async function generateMetadata({ params }) {
  const { lang } = await params;
  return { title: createT(await getDictionary(lang))("nav.scheduler") };
}

export default async function SchedulerPage({ params, searchParams }) {
  const { lang } = await params;
  const { tab } = await searchParams;
  const user = await requirePageUser(lang, ["ADMIN"]);
  const t = createT(await getDictionary(lang));
  const [milestones, people] = await Promise.all([
    listMilestones(user, { statuses: ["READY_FOR_INSPECTION", "FIX_REQUIRED"], onlyActiveProjects: true }),
    listPeopleByRole(),
  ]);

  const initialTab = tab === "fix" ? "fix" : "ready";

  return (
    <>
      <PageHeader title={t("admin.scheduler.title")} subtitle={t("admin.scheduler.subtitle")} />
      <SchedulerClient key={initialTab} milestones={milestones} advisors={people.advisors} initialTab={initialTab} />
    </>
  );
}
