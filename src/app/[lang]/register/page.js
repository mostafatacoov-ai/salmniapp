import Link from "next/link";
import { getDictionary } from "@/lib/dictionaries";
import { createT } from "@/lib/i18n";
import { connectDB } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { AuthFrame } from "@/components/AuthFrame";
import { Alert } from "@/components/ui";
import RegisterForm from "./RegisterForm";

export async function generateMetadata({ params }) {
  const { lang } = await params;
  const t = createT(await getDictionary(lang));
  return { title: t("auth.createAccount") };
}

export default async function RegisterPage({ params }) {
  const { lang } = await params;
  const t = createT(await getDictionary(lang));
  await connectDB();
  const settings = await getSettings();

  return (
    <AuthFrame lang={lang} t={t} title={t("auth.registerTitle")} subtitle={t("auth.registerText")}>
      {settings.allowClientSignup ? (
        <RegisterForm />
      ) : (
        <div className="space-y-4">
          <Alert tone="amber">{t("errors.SIGNUP_DISABLED")}</Alert>
          <Link href={`/${lang}/login`} className="font-semibold text-primary hover:underline">
            {t("auth.signIn")}
          </Link>
        </div>
      )}
    </AuthFrame>
  );
}
