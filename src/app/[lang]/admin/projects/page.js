import { requirePageUser } from "@/lib/auth";
import { getDictionary } from "@/lib/dictionaries";
import { createT } from "@/lib/i18n";
import { listPeopleByRole, listProjects } from "@/lib/data";
import { getSettings, phasesFor } from "@/lib/settings";
import { PageHeader } from "@/components/ui";
import ProjectsClient from "./ProjectsClient";

export async function generateMetadata({ params }) {
  const { lang } = await params;
  return { title: createT(await getDictionary(lang))("nav.projects") };
}

export default async function AdminProjectsPage({ params, searchParams }) {
  const { lang } = await params;
  const query = await searchParams;
  const user = await requirePageUser(lang, ["ADMIN"]);
  const t = createT(await getDictionary(lang));
  const [projects, people, settings] = await Promise.all([listProjects(user), listPeopleByRole(), getSettings()]);

  const initialStatus = query.status || (query.filter === "notices" ? "NOTICES" : "ALL");
  const openNew = query.new === "1";

  return (
    <>
      <PageHeader title={t("admin.projects.title")} subtitle={t("admin.projects.subtitle")} />
      <ProjectsClient
        key={`${initialStatus}:${openNew ? "1" : "0"}`}
        projects={projects}
        people={people}
        feePercent={settings.advisoryFeePercent}
        defaultPhases={phasesFor(settings, lang)}
        initialStatus={initialStatus}
        openNew={openNew}
      />
    </>
  );
}
