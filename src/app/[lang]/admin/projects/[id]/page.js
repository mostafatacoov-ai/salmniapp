import { notFound } from "next/navigation";
import { requirePageUser } from "@/lib/auth";
import { getProjectDetail, listPeopleByRole } from "@/lib/data";
import { getSettings } from "@/lib/settings";
import ProjectAdminClient from "./ProjectAdminClient";

export async function generateMetadata({ params }) {
  const { lang, id } = await params;
  const user = await requirePageUser(lang, ["ADMIN"]);
  const detail = await getProjectDetail(user, id);
  return { title: detail?.project.title };
}

export default async function AdminProjectPage({ params }) {
  const { lang, id } = await params;
  const user = await requirePageUser(lang, ["ADMIN"]);
  const [detail, people, settings] = await Promise.all([getProjectDetail(user, id), listPeopleByRole(), getSettings()]);
  if (!detail) notFound();

  return <ProjectAdminClient detail={detail} people={people} feePercent={settings.advisoryFeePercent} />;
}
