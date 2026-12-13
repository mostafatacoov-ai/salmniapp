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
  const initialTab = ROLES.includes(query.tab) ? query.tab : "ALL";
  const text = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  // Pre-filled from a project request's workshop ("Add workshop as contractor").
  const prefill = newRole ? { name: text(query.name, 120), company: text(query.company, 120), phone: text(query.phone, 40) } : null;
  // Where to go after saving; only pages inside this admin area.
  const back = typeof query.back === "string" && query.back.startsWith(`/${lang}/admin/`) && !/[\\:]|\/\//.test(query.back) ? query.back : null;

  return (
    <>
      <PageHeader title={t("admin.users.title")} subtitle={t("admin.users.subtitle")} />
      <UsersClient
        key={`${newRole || ""}:${initialTab}`}
        users={users}
        meId={me._id}
        newRole={newRole}
        initialTab={initialTab}
        prefill={prefill}
        back={back}
      />
    </>
  );
}
