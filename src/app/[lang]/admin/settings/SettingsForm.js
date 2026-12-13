"use client";

import { useState } from "react";
import { ClipboardList, LifeBuoy, ListOrdered, Save, Wallet } from "lucide-react";
import { useT } from "@/components/TranslationProvider";
import { useAction } from "@/components/useAction";
import { Button, Card, CardHeader, Field, Input, Textarea } from "@/components/ui";
import { api } from "@/lib/api-client";

const lines = (text) =>
  text
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);

export default function SettingsForm({ settings, builtInPhases, builtInChecklist }) {
  const { t } = useT();
  const { busy, run } = useAction();
  const [form, setForm] = useState({
    advisoryFeePercent: settings.advisoryFeePercent ?? 5,
    supportEmail: settings.supportEmail || "",
    supportPhone: settings.supportPhone || "",
    paymentInstructions: settings.paymentInstructions || "",
    allowClientSignup: settings.allowClientSignup !== false,
    defaultPhases: (settings.defaultPhases || []).join("\n"),
    checklistItems: (settings.checklistItems || []).join("\n"),
  });
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = (e) => {
    e.preventDefault();
    run(
      "save",
      () =>
        api("/settings", {
          method: "PATCH",
          body: {
            ...form,
            advisoryFeePercent: Number(form.advisoryFeePercent),
            defaultPhases: lines(form.defaultPhases),
            checklistItems: lines(form.checklistItems),
          },
        }),
      t("common.saved")
    );
  };

  return (
    <form onSubmit={submit} className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader title={t("admin.settings.feeTitle")} subtitle={t("admin.settings.feeSubtitle")} icon={Wallet} />
        <div className="space-y-4 p-5">
          <Field label={t("admin.settings.feePercent")} hint={t("admin.settings.feeHint")} htmlFor="s-fee">
            <Input id="s-fee" type="number" required min="0" max="100" step="0.1" dir="ltr" className="max-w-[10rem]" value={form.advisoryFeePercent} onChange={set("advisoryFeePercent")} />
          </Field>
          <Field label={t("admin.settings.paymentInstructions")} hint={t("admin.settings.paymentHint")} htmlFor="s-pay">
            <Textarea id="s-pay" rows={5} value={form.paymentInstructions} onChange={set("paymentInstructions")} placeholder={t("admin.settings.paymentPlaceholder")} />
          </Field>
        </div>
      </Card>

      <Card>
        <CardHeader title={t("admin.settings.supportTitle")} subtitle={t("admin.settings.supportSubtitle")} icon={LifeBuoy} />
        <div className="space-y-4 p-5">
          <Field label={t("fields.email")} htmlFor="s-email">
            <Input id="s-email" type="email" dir="ltr" value={form.supportEmail} onChange={set("supportEmail")} />
          </Field>
          <Field label={t("fields.phone")} htmlFor="s-phone">
            <Input id="s-phone" type="tel" dir="ltr" value={form.supportPhone} onChange={set("supportPhone")} />
          </Field>
          <label className="flex items-start gap-3 rounded-xl border border-slate-200 p-3 text-sm">
            <input
              type="checkbox"
              className="mt-0.5 size-4 accent-primary"
              checked={form.allowClientSignup}
              onChange={(e) => setForm({ ...form, allowClientSignup: e.target.checked })}
            />
            <span>
              <span className="font-semibold text-slate-800">{t("admin.settings.signup")}</span>
              <span className="block text-xs text-slate-500">{t("admin.settings.signupHint")}</span>
            </span>
          </label>
        </div>
      </Card>

      <Card>
        <CardHeader title={t("admin.settings.phasesTitle")} subtitle={t("admin.settings.phasesSubtitle")} icon={ListOrdered} />
        <div className="p-5">
          <Field hint={t("admin.settings.listHint")} htmlFor="s-phases">
            <Textarea id="s-phases" aria-label={t("admin.settings.phasesTitle")} rows={8} value={form.defaultPhases} onChange={set("defaultPhases")} placeholder={builtInPhases.join("\n")} />
          </Field>
        </div>
      </Card>

      <Card>
        <CardHeader title={t("admin.settings.checklistTitle")} subtitle={t("admin.settings.checklistSubtitle")} icon={ClipboardList} />
        <div className="p-5">
          <Field hint={t("admin.settings.listHint")} htmlFor="s-checklist">
            <Textarea id="s-checklist" aria-label={t("admin.settings.checklistTitle")} rows={8} value={form.checklistItems} onChange={set("checklistItems")} placeholder={builtInChecklist.join("\n")} />
          </Field>
        </div>
      </Card>

      <div className="sticky bottom-20 z-10 flex justify-end lg:col-span-2 md:bottom-4">
        <Button type="submit" size="lg" loading={busy === "save"} className="shadow-lg">
          <Save className="size-5" /> {t("common.saveChanges")}
        </Button>
      </div>
    </form>
  );
}
