"use client";

import { useState } from "react";
import Link from "next/link";
import { useT } from "@/components/TranslationProvider";
import { PasswordInput } from "@/components/PasswordInput";
import { Alert, Button, Field, Input } from "@/components/ui";
import { api } from "@/lib/api-client";
import { errorMessage } from "@/lib/i18n";

export default function RegisterForm() {
  const { t, lang } = useT();
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", confirm: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.password.length < 8) return setError(t("errors.PASSWORD_SHORT"));
    if (form.password !== form.confirm) return setError(t("errors.PASSWORD_MISMATCH"));
    setLoading(true);
    try {
      const { confirm, ...body } = form;
      void confirm;
      const { redirect } = await api("/auth/register", { method: "POST", body: { ...body, lang } });
      window.location.assign(redirect);
    } catch (err) {
      setError(errorMessage(err, t));
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {error && <Alert tone="red">{error}</Alert>}
      <Field label={t("fields.fullName")} htmlFor="name">
        <Input id="name" required minLength={2} maxLength={120} autoComplete="name" value={form.name} onChange={set("name")} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("fields.email")} htmlFor="email">
          <Input id="email" type="email" required autoComplete="email" dir="ltr" value={form.email} onChange={set("email")} />
        </Field>
        <Field label={t("fields.phone")} htmlFor="phone">
          <Input id="phone" type="tel" autoComplete="tel" dir="ltr" value={form.phone} onChange={set("phone")} placeholder="01xxxxxxxxx" />
        </Field>
      </div>
      <Field label={t("fields.password")} hint={t("auth.passwordHint")} htmlFor="password">
        <PasswordInput id="password" required autoComplete="new-password" value={form.password} onChange={set("password")} />
      </Field>
      <Field label={t("fields.confirmPassword")} htmlFor="confirm">
        <PasswordInput id="confirm" required autoComplete="new-password" value={form.confirm} onChange={set("confirm")} />
      </Field>
      <Button type="submit" size="lg" className="w-full" loading={loading}>
        {t("auth.createAccount")}
      </Button>
      <p className="text-center text-sm text-slate-500">
        {t("auth.haveAccount")}{" "}
        <Link href={`/${lang}/login`} className="font-semibold text-primary hover:underline">
          {t("auth.signIn")}
        </Link>
      </p>
    </form>
  );
}
