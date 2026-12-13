"use client";

import { useState } from "react";
import { KeyRound, UserRound } from "lucide-react";
import { useT } from "@/components/TranslationProvider";
import { useToast } from "@/components/Toast";
import { PasswordInput } from "@/components/PasswordInput";
import { RoleBadge } from "@/components/StatusBadges";
import { useAction } from "@/components/useAction";
import { Alert, Button, Card, CardHeader, Field, Input } from "@/components/ui";
import { api } from "@/lib/api-client";
import { errorMessage } from "@/lib/i18n";

export default function AccountForms({ user }) {
  const { t } = useT();
  const toast = useToast();
  const { busy, run } = useAction();
  const [profile, setProfile] = useState({ name: user.name || "", phone: user.phone || "", company: user.company || "" });
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [pwError, setPwError] = useState("");
  const [pwSaving, setPwSaving] = useState(false);

  const saveProfile = (e) => {
    e.preventDefault();
    run("profile", () => api("/auth/me", { method: "PATCH", body: profile }), t("common.saved"));
  };

  const savePassword = async (e) => {
    e.preventDefault();
    setPwError("");
    if (pw.newPassword.length < 8) return setPwError(t("errors.PASSWORD_SHORT"));
    if (pw.newPassword !== pw.confirm) return setPwError(t("errors.PASSWORD_MISMATCH"));
    setPwSaving(true);
    try {
      await api("/auth/me", { method: "PATCH", body: { currentPassword: pw.currentPassword, newPassword: pw.newPassword } });
      toast.success(t("account.passwordChanged"));
      setPw({ currentPassword: "", newPassword: "", confirm: "" });
    } catch (err) {
      setPwError(errorMessage(err, t));
    } finally {
      setPwSaving(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader title={t("account.profile")} icon={UserRound} action={<RoleBadge role={user.role} />} />
        <form onSubmit={saveProfile} className="space-y-4 p-5">
          <Field label={t("fields.email")}>
            <Input value={user.email} disabled dir="ltr" />
          </Field>
          <Field label={t("fields.fullName")} htmlFor="a-name">
            <Input id="a-name" required minLength={2} maxLength={120} value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("fields.phone")} htmlFor="a-phone">
              <Input id="a-phone" type="tel" dir="ltr" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
            </Field>
            <Field label={t("fields.company")} htmlFor="a-company">
              <Input id="a-company" value={profile.company} onChange={(e) => setProfile({ ...profile, company: e.target.value })} />
            </Field>
          </div>
          <div className="flex justify-end">
            <Button type="submit" loading={busy === "profile"}>
              {t("common.saveChanges")}
            </Button>
          </div>
        </form>
      </Card>

      <Card>
        <CardHeader title={t("account.password")} icon={KeyRound} />
        <form onSubmit={savePassword} className="space-y-4 p-5">
          {pwError && <Alert tone="red">{pwError}</Alert>}
          <Field label={t("account.currentPassword")} htmlFor="a-cur">
            <PasswordInput id="a-cur" required autoComplete="current-password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} />
          </Field>
          <Field label={t("account.newPassword")} hint={t("auth.passwordHint")} htmlFor="a-new">
            <PasswordInput id="a-new" required autoComplete="new-password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} />
          </Field>
          <Field label={t("fields.confirmPassword")} htmlFor="a-confirm">
            <PasswordInput id="a-confirm" required autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
          </Field>
          <div className="flex justify-end">
            <Button type="submit" loading={pwSaving}>
              {t("account.changePassword")}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
