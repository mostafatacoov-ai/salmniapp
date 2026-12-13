import { notFound } from "next/navigation";
import { requirePageUser } from "@/lib/auth";
import { getMilestoneForInspection } from "@/lib/data";
import { checklistFor, getSettings } from "@/lib/settings";
import InspectionForm from "./InspectionForm";

export async function generateMetadata({ params }) {
  const { lang, id } = await params;
  const user = await requirePageUser(lang, ["ADVISOR"]);
  const data = await getMilestoneForInspection(user, id);
  return { title: data?.milestone.title };
}

export default async function InspectionPage({ params }) {
  const { lang, id } = await params;
  const user = await requirePageUser(lang, ["ADVISOR"]);
  const [data, settings] = await Promise.all([getMilestoneForInspection(user, id), getSettings()]);
  if (!data) notFound();

  return <InspectionForm milestone={data.milestone} reports={data.reports} checklist={checklistFor(settings, lang)} meId={String(user._id)} />;
}
