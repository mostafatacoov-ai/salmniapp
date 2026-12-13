import { requirePageUser } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";

export default async function AdvisorLayout({ children, params }) {
  const { lang } = await params;
  const user = await requirePageUser(lang, ["ADVISOR"]);
  return <AppShell user={{ name: user.name, email: user.email, role: user.role }}>{children}</AppShell>;
}
