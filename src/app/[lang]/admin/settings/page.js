import { requirePageUser } from "@/lib/auth";
import { getDictionary } from "@/lib/dictionaries";
import { createT } from "@/lib/i18n";
import { getSettings } from "@/lib/settings";
import { DEFAULT_CHECKLIST, DEFAULT_PHASES } from "@/lib/constants";
import { PageHeader } from "@/components/ui";
import SettingsForm from "./SettingsForm";

export async function generateMetadata({ params }) {
  const { lang } = await params;
  return { title: createT(await getDictionary(lang))("nav.settings") };
}

export default async function SettingsPage({ params }) {
  const { lang } = await params;
  await requirePageUser(lang, ["ADMIN"]);
  const t = createT(await getDictionary(lang));
  const settings = await getSettings();

  return (
    <>
      <PageHeader title={t("admin.settings.title")} subtitle={t("admin.settings.subtitle")} />
      <SettingsForm
        settings={settings}
        builtInPhases={DEFAULT_PHASES[lang] || DEFAULT_PHASES.ar}
        builtInChecklist={DEFAULT_CHECKLIST[lang] || DEFAULT_CHECKLIST.ar}
      />
    </>
  );
}
