import { requirePageUser } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";

export default async function AccountLayout({ children, params }) {
  const { lang } = await params;
  const user = await requirePageUser(lang, ["ADMIN", "CLIENT", "CONTRACTOR", "ADVISOR"]);
  return <AppShell user={{ name: user.name, email: user.email, role: user.role }}>{children}</AppShell>;
}
