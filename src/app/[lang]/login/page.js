import Link from "next/link";
import { Sparkles } from "lucide-react";
import { getDictionary } from "@/lib/dictionaries";
import { createT } from "@/lib/i18n";
import { connectDB } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { AuthFrame } from "@/components/AuthFrame";
import { Alert } from "@/components/ui";
import User from "@/lib/models/User";
import LoginForm from "./LoginForm";

export async function generateMetadata({ params }) {
  const { lang } = await params;
  const t = createT(await getDictionary(lang));
  return { title: t("auth.signIn") };
}

async function loadLoginContext() {
  try {
    await connectDB();
    const [hasAdmin, settings] = await Promise.all([
      User.exists({ role: "ADMIN", isActive: true, passwordHash: { $exists: true, $nin: [null, ""] } }),
      getSettings(),
    ]);
    return {
      firstRun: !hasAdmin,
      signupOpen: settings?.allowClientSignup !== false,
      support: { email: settings?.supportEmail || "", phone: settings?.supportPhone || "" },
    };
  } catch {
    return { firstRun: false, signupOpen: true, support: { email: "", phone: "" } };
  }
}

export default async function LoginPage({ params, searchParams }) {
  const { lang } = await params;
  const { next } = await searchParams;
  const t = createT(await getDictionary(lang));
  // Only allow redirects back into this site.
  const safeNext = typeof next === "string" && /^\/(ar|en)\//.test(next) && !next.startsWith("//") ? next : null;
  const { firstRun, signupOpen, support } = await loadLoginContext();

  return (
    <AuthFrame lang={lang} t={t} title={t("auth.welcomeBack")} subtitle={t("auth.signInText")}>
      {firstRun && (
        <Alert tone="teal" icon={Sparkles} title={t("setup.firstRunTitle")} className="mb-6">
          <Link href={`/${lang}/setup`} className="font-semibold underline">
            {t("setup.firstRunLink")}
          </Link>
        </Alert>
      )}
      <LoginForm next={safeNext} signupOpen={signupOpen} support={support} />
    </AuthFrame>
  );
}
