"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, CalendarDays, FileText, Inbox, MapPin, Paperclip, Plus, Send, Trash2, Wallet, Wrench, X } from "lucide-react";
import { useT } from "./TranslationProvider";
import { useToast } from "./Toast";
import { useAction } from "./useAction";
import { ConfirmModal, Modal } from "./Modal";
import { RequestStatus } from "./StatusBadges";
import { Button, Card, CardHeader, Field, Input, Textarea } from "./ui";
import { api } from "@/lib/api-client";
import { errorMessage } from "@/lib/i18n";
import { CONTRACT_TYPES, MAX_CONTRACT_BYTES } from "@/lib/constants";
import { formatDate, formatMoney } from "@/lib/format";

const EMPTY = { location: "", address: "", workshopName: "", workshopPhone: "", estimatedValue: "", expectedStart: "", notes: "" };

// "Request a project" button for clients; opens the request form.
export function RequestProjectButton({ variant = "accent", size = "md", className }) {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant={variant} size={size} className={className} onClick={() => setOpen(true)}>
        <Plus className="size-4" /> {t("client.request.button")}
      </Button>
      {open && <RequestProjectModal onClose={() => setOpen(false)} />}
    </>
  );
}

function RequestProjectModal({ onClose }) {
  const { t } = useT();
  const toast = useToast();
  const router = useRouter();
  const fileRef = useRef(null);
  const [form, setForm] = useState(EMPTY);
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const pickFile = (e) => {
    const picked = e.target.files?.[0];
    e.target.value = "";
    if (!picked) return;
    if (!CONTRACT_TYPES.includes(picked.type)) return toast.error(t("errors.FILE_TYPE"));
    if (picked.size > MAX_CONTRACT_BYTES) return toast.error(t("errors.FILE_TOO_LARGE"));
    setFile(picked);
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const fd = new FormData();
    for (const [key, value] of Object.entries(form)) fd.append(key, value);
    if (file) fd.append("contract", file);
    try {
      await api("/project-requests", { method: "POST", formData: fd });
      toast.success(t("client.request.sent"));
      onClose();
      router.refresh();
    } catch (err) {
      toast.error(errorMessage(err, t));
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={t("client.request.title")}
      subtitle={t("client.request.subtitle")}
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form="request-form" loading={saving}>
            <Send className="size-4 rtl:-scale-x-100" /> {t("client.request.submit")}
          </Button>
        </>
      }
    >
      <form id="request-form" onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("client.request.location")} htmlFor="r-location">
            <Input
              id="r-location"
              required
              minLength={2}
              maxLength={160}
              value={form.location}
              onChange={set("location")}
              placeholder={t("client.request.locationPlaceholder")}
            />
          </Field>
          <Field label={t("client.request.address")} htmlFor="r-address">
            <Input id="r-address" maxLength={400} value={form.address} onChange={set("address")} />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("client.request.workshopName")} hint={t("client.request.workshopHint")} htmlFor="r-workshop">
            <Input id="r-workshop" maxLength={160} value={form.workshopName} onChange={set("workshopName")} />
          </Field>
          <Field label={t("client.request.workshopPhone")} htmlFor="r-workshop-phone">
            <Input id="r-workshop-phone" type="tel" dir="ltr" maxLength={40} value={form.workshopPhone} onChange={set("workshopPhone")} />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("client.request.value")} hint={t("client.request.valueHint")} htmlFor="r-value">
            <Input id="r-value" type="number" min="0" step="1" dir="ltr" value={form.estimatedValue} onChange={set("estimatedValue")} />
          </Field>
          <Field label={t("client.request.start")} htmlFor="r-start">
            <Input id="r-start" type="date" value={form.expectedStart} onChange={set("expectedStart")} />
          </Field>
        </div>
        <Field label={t("client.request.notes")} htmlFor="r-notes">
          <Textarea id="r-notes" rows={3} maxLength={2000} value={form.notes} onChange={set("notes")} placeholder={t("client.request.notesPlaceholder")} />
        </Field>
        <Field label={t("client.request.contract")} hint={t("client.request.contractHint")}>
          {file ? (
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
              <FileText className="size-5 shrink-0 text-primary" />
              <span className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-700" dir="ltr">
                {file.name}
              </span>
              <Button size="sm" variant="ghost" onClick={() => setFile(null)} aria-label={t("client.request.removeFile")}>
                <X className="size-4" />
              </Button>
            </div>
          ) : (
            <Button variant="secondary" onClick={() => fileRef.current?.click()} className="w-full border-dashed">
              <Paperclip className="size-4" /> {t("client.request.chooseFile")}
            </Button>
          )}
          <input ref={fileRef} type="file" accept="application/pdf" className="hidden" onChange={pickFile} data-testid="request-contract" />
        </Field>
      </form>
    </Modal>
  );
}

// The client's own requests and where each one stands.
export function ClientRequestList({ requests, lang }) {
  const { t } = useT();
  const { busy, run } = useAction();
  const [withdrawing, setWithdrawing] = useState(null);
  if (!requests.length) return null;

  const withdraw = async () => {
    const ok = await run("withdraw", () => api(`/project-requests/${withdrawing._id}`, { method: "DELETE" }), t("client.request.withdrawn"));
    if (ok) setWithdrawing(null);
  };

  return (
    <Card>
      <CardHeader title={t("client.request.listTitle")} subtitle={t("client.request.listSubtitle")} icon={Inbox} />
      <ul className="divide-y divide-slate-100">
        {requests.map((r) => (
          <li key={r._id} className="px-5 py-4" data-request={r._id}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 font-bold text-ink">
                  <MapPin className="size-4 shrink-0 text-slate-400" /> {r.location}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">{t("client.request.submittedOn", { date: formatDate(r.createdAt, lang) })}</p>
              </div>
              <RequestStatus status={r.status} />
            </div>

            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
              {r.workshopName && (
                <span className="flex items-center gap-1.5">
                  <Wrench className="size-3.5 text-slate-400" /> {r.workshopName}
                </span>
              )}
              {r.estimatedValue > 0 && (
                <span className="flex items-center gap-1.5">
                  <Wallet className="size-3.5 text-slate-400" /> {formatMoney(r.estimatedValue, lang)}
                </span>
              )}
              {r.expectedStart && (
                <span className="flex items-center gap-1.5">
                  <CalendarDays className="size-3.5 text-slate-400" /> {formatDate(r.expectedStart, lang)}
                </span>
              )}
            </div>

            {r.status === "PENDING" && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-slate-500">{t("client.request.pendingText")}</p>
                <Button size="sm" variant="ghost" className="text-red-600 hover:bg-red-50 hover:text-red-700" onClick={() => setWithdrawing(r)}>
                  <Trash2 className="size-4" /> {t("client.request.withdraw")}
                </Button>
              </div>
            )}
            {r.status === "APPROVED" && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-emerald-700">{t("client.request.approvedText")}</p>
                {r.projectId && (
                  <Button size="sm" variant="secondary" href={`/${lang}/client/projects/${r.projectId}`}>
                    {t("client.request.openProject")} <ArrowLeft className="size-4 ltr:rotate-180" />
                  </Button>
                )}
              </div>
            )}
            {r.status === "DECLINED" && (
              <div className="mt-3 rounded-xl bg-red-50 px-3 py-2.5 text-sm text-red-800 ring-1 ring-red-100">
                <p className="font-semibold">{t("client.request.declinedText")}</p>
                {r.declineReason && (
                  <p className="mt-1">
                    <span className="font-semibold">{t("client.request.reason")}:</span> <bdi>{r.declineReason}</bdi>
                  </p>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
      <ConfirmModal
        open={Boolean(withdrawing)}
        onClose={() => setWithdrawing(null)}
        onConfirm={withdraw}
        loading={busy === "withdraw"}
        title={t("client.request.withdrawTitle")}
        text={t("client.request.withdrawText")}
        confirmLabel={t("client.request.withdraw")}
        cancelLabel={t("common.cancel")}
      />
    </Card>
  );
}
