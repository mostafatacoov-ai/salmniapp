import Link from "next/link";
import { Sparkles } from "lucide-react";
import { getDictionary } from "@/lib/dictionaries";
import { createT } from "@/lib/i18n";
import { connectDB } from "@/lib/db";
import { AuthFrame } from "@/components/AuthFrame";
import { Alert } from "@/components/ui";
import User from "@/lib/models/User";
import LoginForm from "./LoginForm";

export async function generateMetadata({ params }) {
  const { lang } = await params;
  const t = createT(await getDictionary(lang));
  return { title: t("auth.signIn") };
}

async function setupNeeded() {
  try {
    await connectDB();
    return !(await User.exists({ role: "ADMIN", isActive: true, passwordHash: { $exists: true, $nin: [null, ""] } }));
  } catch {
    return false;
  }
}

export default async function LoginPage({ params, searchParams }) {
  const { lang } = await params;
  const { next } = await searchParams;
  const t = createT(await getDictionary(lang));
  // Only allow redirects back into this site.
  const safeNext = typeof next === "string" && /^\/(ar|en)\//.test(next) && !next.startsWith("//") ? next : null;
  const firstRun = await setupNeeded();

  return (
    <AuthFrame lang={lang} t={t} title={t("auth.welcomeBack")} subtitle={t("auth.signInText")}>
      {firstRun && (
        <Alert tone="teal" icon={Sparkles} title={t("setup.firstRunTitle")} className="mb-6">
          <Link href={`/${lang}/setup`} className="font-semibold underline">
            {t("setup.firstRunLink")}
          </Link>
        </Alert>
      )}
      <LoginForm next={safeNext} />
    </AuthFrame>
  );
}
