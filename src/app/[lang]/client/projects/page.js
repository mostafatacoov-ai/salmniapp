import { FolderKanban } from "lucide-react";
import { requirePageUser } from "@/lib/auth";
import { getDictionary } from "@/lib/dictionaries";
import { createT } from "@/lib/i18n";
import { listProjects } from "@/lib/data";
import { ProjectListCard } from "@/components/ProjectCards";
import { Card, EmptyState, PageHeader } from "@/components/ui";

export async function generateMetadata({ params }) {
  const { lang } = await params;
  return { title: createT(await getDictionary(lang))("nav.myProjects") };
}

export default async function ClientProjectsPage({ params }) {
  const { lang } = await params;
  const user = await requirePageUser(lang, ["CLIENT"]);
  const t = createT(await getDictionary(lang));
  const projects = await listProjects(user);

  return (
    <>
      <PageHeader title={t("client.projects.title")} subtitle={t("client.projects.subtitle")} />
      {projects.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((p) => (
            <ProjectListCard key={p._id} project={p} href={`/${lang}/client/projects/${p._id}`} />
          ))}
        </div>
      ) : (
        <Card>
          <EmptyState icon={FolderKanban} title={t("client.noProjectsTitle")} text={t("client.noProjectsText")} />
        </Card>
      )}
    </>
  );
}
