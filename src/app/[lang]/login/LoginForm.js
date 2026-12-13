"use client";

import { useState } from "react";
import Link from "next/link";
import { LogIn, Mail, Phone } from "lucide-react";
import { useT } from "@/components/TranslationProvider";
import { PasswordInput } from "@/components/PasswordInput";
import { Alert, Button, Field, Input } from "@/components/ui";
import { api } from "@/lib/api-client";
import { errorMessage } from "@/lib/i18n";

export default function LoginForm({ next, signupOpen = true, support = {} }) {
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
      {signupOpen && (
        <p className="text-center text-sm text-slate-500">
          {t("auth.noAccount")}{" "}
          <Link href={`/${lang}/register`} className="font-semibold text-primary hover:underline">
            {t("auth.createAccount")}
          </Link>
        </p>
      )}
      <div className="space-y-1.5 text-center text-xs text-slate-400">
        <p>{t("auth.forgotHint")}</p>
        {(support.phone || support.email) && (
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-slate-500">
            {support.phone && (
              <a href={`tel:${support.phone}`} className="inline-flex items-center gap-1 hover:text-primary" dir="ltr">
                <Phone className="size-3.5" /> {support.phone}
              </a>
            )}
            {support.email && (
              <a href={`mailto:${support.email}`} className="inline-flex items-center gap-1 hover:text-primary">
                <Mail className="size-3.5" /> {support.email}
              </a>
            )}
          </div>
        )}
      </div>
    </form>
  );
}
