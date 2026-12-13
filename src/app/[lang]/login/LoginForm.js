"use client";

import { useState } from "react";
import Link from "next/link";
import { LogIn } from "lucide-react";
import { useT } from "@/components/TranslationProvider";
import { PasswordInput } from "@/components/PasswordInput";
import { Alert, Button, Field, Input } from "@/components/ui";
import { api } from "@/lib/api-client";
import { errorMessage } from "@/lib/i18n";

export default function LoginForm({ next }) {
  const { t, lang } = useT();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { redirect } = await api("/auth/login", { method: "POST", body: { ...form, lang } });
      window.location.assign(next || redirect);
    } catch (err) {
      setError(errorMessage(err, t));
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      {error && <Alert tone="red">{error}</Alert>}
      <Field label={t("fields.email")} htmlFor="email">
        <Input
          id="email"
          type="email"
          autoComplete="email"
          required
          dir="ltr"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          placeholder="name@example.com"
        />
      </Field>
      <Field label={t("fields.password")} htmlFor="password">
        <PasswordInput
          id="password"
          autoComplete="current-password"
          required
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
        />
      </Field>
      <Button type="submit" size="lg" className="w-full" loading={loading}>
        {!loading && <LogIn className="size-5 rtl:rotate-180" />}
        {t("auth.signIn")}
      </Button>
      <p className="text-center text-sm text-slate-500">
        {t("auth.noAccount")}{" "}
        <Link href={`/${lang}/register`} className="font-semibold text-primary hover:underline">
          {t("auth.createAccount")}
        </Link>
      </p>
      <p className="text-center text-xs text-slate-400">{t("auth.forgotHint")}</p>
    </form>
  );
}
