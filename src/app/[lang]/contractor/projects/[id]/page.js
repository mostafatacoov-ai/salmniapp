import { notFound } from "next/navigation";
import { requirePageUser } from "@/lib/auth";
import { getDictionary } from "@/lib/dictionaries";
import { createT } from "@/lib/i18n";
import { getProjectDetail } from "@/lib/data";
import { ProjectDetailView } from "@/components/ProjectDetailView";

export async function generateMetadata({ params }) {
  const { lang, id } = await params;
  const user = await requirePageUser(lang, ["CONTRACTOR"]);
  const detail = await getProjectDetail(user, id);
  return { title: detail?.project.title };
}

export default async function ContractorProjectPage({ params }) {
  const { lang, id } = await params;
  const user = await requirePageUser(lang, ["CONTRACTOR"]);
  const t = createT(await getDictionary(lang));
  const detail = await getProjectDetail(user, id);
  if (!detail) notFound();

  return <ProjectDetailView detail={detail} role="CONTRACTOR" backHref={`/${lang}/contractor`} backLabel={t("nav.dashboard")} />;
}
