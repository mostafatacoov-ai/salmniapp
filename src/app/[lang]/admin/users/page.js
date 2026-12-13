import { requirePageUser } from "@/lib/auth";
import { getDictionary } from "@/lib/dictionaries";
import { createT } from "@/lib/i18n";
import { listUsers } from "@/lib/data";
import { ROLES } from "@/lib/constants";
import { PageHeader } from "@/components/ui";
import UsersClient from "./UsersClient";

export async function generateMetadata({ params }) {
  const { lang } = await params;
  return { title: createT(await getDictionary(lang))("nav.users") };
}

export default async function UsersPage({ params, searchParams }) {
  const { lang } = await params;
  const query = await searchParams;
  const me = await requirePageUser(lang, ["ADMIN"]);
  const t = createT(await getDictionary(lang));
  const users = await listUsers();

  const newRole = ROLES.includes(query.new) ? query.new : null;

  return (
    <>
      <PageHeader title={t("admin.users.title")} subtitle={t("admin.users.subtitle")} />
      <UsersClient key={newRole || ""} users={users} meId={me._id} newRole={newRole} />
    </>
  );
}
