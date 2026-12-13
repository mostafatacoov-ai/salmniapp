import { requirePageUser } from "@/lib/auth";
import { getDictionary } from "@/lib/dictionaries";
import { createT } from "@/lib/i18n";
import { listProjects } from "@/lib/data";
import { getSettings } from "@/lib/settings";
import { PageHeader } from "@/components/ui";
import BillingClient from "./BillingClient";

export async function generateMetadata({ params }) {
  const { lang } = await params;
  return { title: createT(await getDictionary(lang))("nav.billing") };
}

export default async function BillingPage({ params }) {
  const { lang } = await params;
  const user = await requirePageUser(lang, ["CLIENT"]);
  const t = createT(await getDictionary(lang));
  const [projects, settings] = await Promise.all([listProjects(user), getSettings()]);

  return (
    <>
      <PageHeader title={t("client.billing.title")} subtitle={t("client.billing.subtitle")} />
      <BillingClient
        projects={projects.filter((p) => p.status !== "CANCELLED")}
        instructions={settings.paymentInstructions}
        support={{ phone: settings.supportPhone, email: settings.supportEmail }}
      />
    </>
  );
}
