import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { getDictionary } from "@/lib/dictionaries";
import { createT } from "@/lib/i18n";
import { connectDB } from "@/lib/db";
import { AuthFrame } from "@/components/AuthFrame";
import { Alert } from "@/components/ui";
import User from "@/lib/models/User";
import SetupForm from "./SetupForm";

export const metadata = { robots: { index: false } };

export default async function SetupPage({ params }) {
  const { lang } = await params;
  const t = createT(await getDictionary(lang));
  await connectDB();
  const done = await User.exists({ role: "ADMIN", isActive: true, passwordHash: { $exists: true, $nin: [null, ""] } });

  return (
    <AuthFrame lang={lang} t={t} title={t("setup.title")} subtitle={done ? null : t("setup.text")}>
      {done ? (
        <div className="space-y-4">
          <Alert tone="green" icon={CheckCircle2}>
            {t("setup.done")}
          </Alert>
          <Link href={`/${lang}/login`} className="font-semibold text-primary hover:underline">
            {t("auth.signIn")}
          </Link>
        </div>
      ) : (
        <SetupForm />
      )}
    </AuthFrame>
  );
}
