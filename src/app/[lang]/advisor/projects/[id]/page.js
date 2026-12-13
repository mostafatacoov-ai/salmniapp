import { notFound } from "next/navigation";
import { requirePageUser } from "@/lib/auth";
import { getDictionary } from "@/lib/dictionaries";
import { createT } from "@/lib/i18n";
import { getProjectDetail } from "@/lib/data";
import { ProjectDetailView } from "@/components/ProjectDetailView";

export async function generateMetadata({ params }) {
  const { lang, id } = await params;
  const user = await requirePageUser(lang, ["ADVISOR"]);
  const detail = await getProjectDetail(user, id);
  return { title: detail?.project.title };
}

export default async function AdvisorProjectPage({ params }) {
  const { lang, id } = await params;
  const user = await requirePageUser(lang, ["ADVISOR"]);
  const t = createT(await getDictionary(lang));
  const detail = await getProjectDetail(user, id);
  if (!detail) notFound();

  return <ProjectDetailView detail={detail} role="ADVISOR" backHref={`/${lang}/advisor/inspections`} backLabel={t("nav.inspectionQueue")} />;
}
