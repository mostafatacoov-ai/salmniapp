"use client";

import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { useT } from "@/components/TranslationProvider";
import { PasswordInput } from "@/components/PasswordInput";
import { Alert, Button, Field, Input } from "@/components/ui";
import { api } from "@/lib/api-client";
import { errorMessage } from "@/lib/i18n";

export default function SetupForm() {
  const { t, lang } = useT();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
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
      const { redirect } = await api("/auth/setup", {
        method: "POST",
        body: { name: form.name, email: form.email, password: form.password, lang },
      });
      window.location.assign(redirect);
    } catch (err) {
      setError(errorMessage(err, t));
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <Alert tone="teal" icon={ShieldCheck}>
        {t("setup.hint")}
      </Alert>
      {error && <Alert tone="red">{error}</Alert>}
      <Field label={t("fields.fullName")} htmlFor="name">
        <Input id="name" required minLength={2} maxLength={120} value={form.name} onChange={set("name")} />
      </Field>
      <Field label={t("fields.email")} htmlFor="email">
        <Input id="email" type="email" required dir="ltr" autoComplete="email" value={form.email} onChange={set("email")} />
      </Field>
      <Field label={t("fields.password")} hint={t("auth.passwordHint")} htmlFor="password">
        <PasswordInput id="password" required autoComplete="new-password" value={form.password} onChange={set("password")} />
      </Field>
      <Field label={t("fields.confirmPassword")} htmlFor="confirm">
        <PasswordInput id="confirm" required autoComplete="new-password" value={form.confirm} onChange={set("confirm")} />
      </Field>
      <Button type="submit" size="lg" className="w-full" loading={loading}>
        {t("setup.submit")}
      </Button>
    </form>
  );
}
