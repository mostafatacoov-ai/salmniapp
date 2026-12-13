import { requirePageUser } from "@/lib/auth";
import { getDictionary } from "@/lib/dictionaries";
import { createT } from "@/lib/i18n";
import { PageHeader } from "@/components/ui";
import AccountForms from "./AccountForms";

export async function generateMetadata({ params }) {
  const { lang } = await params;
  return { title: createT(await getDictionary(lang))("nav.account") };
}

export default async function AccountPage({ params }) {
  const { lang } = await params;
  const user = await requirePageUser(lang);
  const t = createT(await getDictionary(lang));

  return (
    <>
      <PageHeader title={t("account.title")} subtitle={t("account.subtitle")} />
      <AccountForms user={{ name: user.name, email: user.email, phone: user.phone, company: user.company, role: user.role }} />
    </>
  );
}
