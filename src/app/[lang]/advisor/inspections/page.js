import { requirePageUser } from "@/lib/auth";
import { getDictionary } from "@/lib/dictionaries";
import { createT } from "@/lib/i18n";
import { listMilestones } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import { QueueTabs } from "../AdvisorWidgets";

export async function generateMetadata({ params }) {
  const { lang } = await params;
  return { title: createT(await getDictionary(lang))("nav.inspectionQueue") };
}

export default async function AdvisorQueuePage({ params, searchParams }) {
  const { lang } = await params;
  const { tab } = await searchParams;
  const user = await requirePageUser(lang, ["ADVISOR"]);
  const t = createT(await getDictionary(lang));
  const queue = await listMilestones(user, { statuses: ["READY_FOR_INSPECTION"], onlyActiveProjects: true });

  return (
    <>
      <PageHeader title={t("advisor.queue.title")} subtitle={t("advisor.queue.subtitle")} />
      <QueueTabs key={tab || ""} milestones={queue} meId={user._id} initialTab={tab} />
    </>
  );
}
