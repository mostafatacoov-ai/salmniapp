import { redirect } from "next/navigation";
import { getCurrentUser, roleHome } from "@/lib/auth";

// /dashboard always leads to the signed-in user's own portal.
export default async function DashboardRedirect({ params }) {
  const { lang } = await params;
  const user = await getCurrentUser();
  redirect(user ? roleHome(lang, user.role) : `/${lang}/login`);
}
