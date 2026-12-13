import { requirePageUser } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";

export default async function ContractorLayout({ children, params }) {
  const { lang } = await params;
  const user = await requirePageUser(lang, ["CONTRACTOR"]);
  return <AppShell user={{ name: user.name, email: user.email, role: user.role }}>{children}</AppShell>;
}
