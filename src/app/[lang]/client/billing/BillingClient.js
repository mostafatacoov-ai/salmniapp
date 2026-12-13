"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Clock, Landmark, Mail, Phone, Send, ShieldCheck, Wallet } from "lucide-react";
import { useT } from "@/components/TranslationProvider";
import { Modal } from "@/components/Modal";
import { FeeBadge } from "@/components/StatusBadges";
import { useAction } from "@/components/useAction";
import { Button, Card, CardHeader, EmptyState, Field, InfoRow, Input } from "@/components/ui";
import { api } from "@/lib/api-client";
import { formatDate, formatDateTime, formatMoney } from "@/lib/format";

function PayModal({ project, instructions, onClose }) {
  const { t, lang } = useT();
  const { busy, run } = useAction();
  const [reference, setReference] = useState(project.paymentReference || "");

  const submit = async (e) => {
    e.preventDefault();
    const ok = await run(
      "notice",
      () => api(`/projects/${project._id}/payment-notice`, { method: "POST", body: { reference } }),
      t("client.billing.noticeSent")
    );
    if (ok) onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={t("client.billing.payTitle")}
      subtitle={project.title}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form="pay-form" loading={busy === "notice"}>
            <Send className="size-4 rtl:-scale-x-100" /> {t("client.billing.sendNotice")}
          </Button>
        </>
      }
    >
      <div className="rounded-2xl bg-primary-50 p-4 text-center">
        <p className="text-sm text-primary-dark">{t("client.billing.amountDue")}</p>
        <p className="mt-1 text-3xl font-extrabold text-ink">{formatMoney(project.advisoryFee, lang)}</p>
      </div>
      <div className="mt-4">
        <p className="flex items-center gap-2 text-sm font-bold text-slate-800">
          <Landmark className="size-4 text-primary" /> {t("client.billing.howToPay")}
        </p>
        <p className="mt-2 whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
          {instructions || t("client.billing.noInstructions")}
        </p>
      </div>
      <form id="pay-form" onSubmit={submit} className="mt-4">
        <Field label={t("client.billing.reference")} hint={t("client.billing.referenceHint")} htmlFor="pay-ref">
          <Input id="pay-ref" required minLength={2} maxLength={200} value={reference} onChange={(e) => setReference(e.target.value)} />
        </Field>
      </form>
    </Modal>
  );
}

export default function BillingClient({ projects, instructions, support }) {
  const { t, lang } = useT();
  const [paying, setPaying] = useState(null);

  const paid = projects.filter((p) => p.advisoryFeePaid).reduce((s, p) => s + p.advisoryFee, 0);
  const due = projects.filter((p) => !p.advisoryFeePaid).reduce((s, p) => s + p.advisoryFee, 0);

  if (!projects.length) {
    return (
      <Card>
        <EmptyState icon={Wallet} title={t("client.billing.emptyTitle")} text={t("client.billing.emptyText")} />
      </Card>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        {projects.map((p) => (
          <Card key={p._id} className="p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <Link href={`/${lang}/client/projects/${p._id}`} className="block truncate text-lg font-bold text-ink hover:text-primary">
                  {p.title}
                </Link>
                <p className="text-sm text-slate-500">{formatDate(p.createdAt, lang)}</p>
              </div>
              <FeeBadge project={p} />
            </div>
            <dl className="mt-3 divide-y divide-slate-100">
              <InfoRow label={t("project.contractValue")}>{formatMoney(p.totalContractValue, lang)}</InfoRow>
              <InfoRow label={t("project.advisoryFee", { percent: p.advisoryFeePercent })}>
                <span className="text-primary">{formatMoney(p.advisoryFee, lang)}</span>
              </InfoRow>
              {p.advisoryFeePaid && p.feePaidAt && <InfoRow label={t("client.billing.paidOn")}>{formatDate(p.feePaidAt, lang)}</InfoRow>}
              {!p.advisoryFeePaid && p.paymentNotifiedAt && (
                <InfoRow label={t("client.billing.reportedOn")}>
                  {formatDateTime(p.paymentNotifiedAt, lang)} · <span dir="auto">{p.paymentReference}</span>
                </InfoRow>
              )}
            </dl>
            {p.advisoryFeePaid ? (
              <p className="mt-3 flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">
                <ShieldCheck className="size-4" /> {t("client.billing.protectionActive")}
              </p>
            ) : p.paymentNotifiedAt ? (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-primary-50 p-3 text-sm text-primary-dark">
                <span className="flex items-center gap-2">
                  <Clock className="size-4" /> {t("client.billing.awaiting")}
                </span>
                <Button size="sm" variant="link" onClick={() => setPaying(p)}>
                  {t("client.billing.updateReference")}
                </Button>
              </div>
            ) : (
              <Button className="mt-4 w-full sm:w-auto" onClick={() => setPaying(p)}>
                <Wallet className="size-4" /> {t("client.billing.payNow")}
              </Button>
            )}
          </Card>
        ))}
      </div>

      <div className="space-y-4">
        <Card>
          <CardHeader title={t("client.billing.summary")} icon={Wallet} />
          <dl className="divide-y divide-slate-100 px-5 py-2">
            <InfoRow label={t("client.billing.totalPaid")}>
              <span className="flex items-center gap-1.5 text-emerald-700">
                <CheckCircle2 className="size-4" /> {formatMoney(paid, lang)}
              </span>
            </InfoRow>
            <InfoRow label={t("client.billing.totalDue")}>
              <span className={due ? "text-amber-700" : ""}>{formatMoney(due, lang)}</span>
            </InfoRow>
          </dl>
        </Card>
        <Card className="p-5">
          <h3 className="font-bold text-ink">{t("client.billing.whyTitle")}</h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">{t("client.billing.whyText")}</p>
          {(support.phone || support.email) && (
            <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-sm">
              <p className="font-semibold text-slate-700">{t("client.billing.questions")}</p>
              {support.phone && (
                <a href={`tel:${support.phone}`} className="flex items-center gap-2 text-primary hover:underline" dir="ltr">
                  <Phone className="size-4" /> {support.phone}
                </a>
              )}
              {support.email && (
                <a href={`mailto:${support.email}`} className="flex items-center gap-2 text-primary hover:underline">
                  <Mail className="size-4" /> {support.email}
                </a>
              )}
            </div>
          )}
        </Card>
      </div>

      {paying && <PayModal project={paying} instructions={instructions} onClose={() => setPaying(null)} />}
    </div>
  );
}
