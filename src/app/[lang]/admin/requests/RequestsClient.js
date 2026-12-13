"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, CalendarDays, CheckCircle2, FileText, Inbox, Mail, MapPin, Phone, UserPlus, Wallet, Wrench, XCircle } from "lucide-react";
import { useT } from "@/components/TranslationProvider";
import { useToast } from "@/components/Toast";
import { useAction } from "@/components/useAction";
import { Modal } from "@/components/Modal";
import { RequestStatus } from "@/components/StatusBadges";
import { Alert, Avatar, Button, Card, EmptyState, Field, Textarea, cn } from "@/components/ui";
import { api } from "@/lib/api-client";
import { errorMessage } from "@/lib/i18n";
import { formatDate, formatDateTime, formatMoney, toDateInput } from "@/lib/format";
import { ProjectFormFields, projectFormState, projectPayload } from "../projects/ProjectForm";

const TABS = ["PENDING", "APPROVED", "DECLINED", "ALL"];

const digits = (s) => String(s || "").replace(/\D/g, "").slice(-9);
const norm = (s) => String(s || "").trim().toLowerCase();
const stripIsolates = (s) => s.replace(/[⁨⁩]/g, "");

// The contractor whose phone, company or name matches the workshop the client named.
function matchContractor(req, contractors) {
  const phone = digits(req.workshopPhone);
  const name = norm(req.workshopName);
  return (
    contractors.find(
      (c) => (phone.length >= 7 && digits(c.phone) === phone) || (name && (norm(c.company) === name || norm(c.name) === name))
    ) || null
  );
}

function prefill(req, people, defaultPhases, t) {
  const match = matchContractor(req, people.contractors);
  const firstName = (req.clientId?.name || "").split(" ")[0];
  const title = stripIsolates(t("admin.requests.defaultTitle", { client: firstName, location: req.location })).slice(0, 160);
  return {
    match,
    form: {
      ...projectFormState(null, defaultPhases),
      title,
      description: req.notes || "",
      location: req.location || "",
      address: req.address || "",
      clientId: req.clientId?._id || "",
      contractorId: match?._id || "",
      totalContractValue: req.estimatedValue ?? "",
      startDate: toDateInput(req.expectedStart),
    },
  };
}

function Detail({ icon: Icon, label, children }) {
  return (
    <div className="flex gap-2.5">
      <Icon className="mt-0.5 size-4 shrink-0 text-slate-400" />
      <div className="min-w-0">
        <p className="text-xs text-slate-500">{label}</p>
        <div className="text-sm font-semibold text-slate-800">{children}</div>
      </div>
    </div>
  );
}

function CreateFromRequest({ request, people, feePercent, defaultPhases, onClose }) {
  const { t, lang } = useT();
  const toast = useToast();
  const router = useRouter();
  const [{ form: initial, match }] = useState(() => prefill(request, people, defaultPhases, t));
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const workshopMissing = request.workshopName && !match;
  const back = `/${lang}/admin/requests?open=${request._id}`;
  const addWorkshopHref =
    `/${lang}/admin/users?new=CONTRACTOR` +
    `&name=${encodeURIComponent(request.workshopName || "")}` +
    `&company=${encodeURIComponent(request.workshopName || "")}` +
    `&phone=${encodeURIComponent(request.workshopPhone || "")}` +
    `&back=${encodeURIComponent(back)}`;

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { project } = await api(`/project-requests/${request._id}/approve`, { method: "POST", body: projectPayload(form, { withPhases: true }) });
      toast.success(t("admin.requests.created"));
      router.push(`/${lang}/admin/projects/${project._id}`);
    } catch (err) {
      toast.error(errorMessage(err, t));
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={t("admin.requests.createTitle")}
      subtitle={t("admin.requests.createSubtitle")}
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form="request-project" loading={saving}>
            {t("admin.projects.create")}
          </Button>
        </>
      }
    >
      <div className="mb-4 space-y-3">
        {match && (
          <Alert tone="teal" icon={CheckCircle2}>
            {t("admin.requests.workshopMatched", { name: match.company ? `${match.name} — ${match.company}` : match.name })}
          </Alert>
        )}
        {workshopMissing && (
          <Alert tone="amber" icon={Wrench} title={t("admin.requests.workshopMissingTitle")}>
            <p>{t("admin.requests.workshopMissingText", { name: request.workshopName })}</p>
            <Button href={addWorkshopHref} size="sm" variant="secondary" className="mt-2">
              <UserPlus className="size-4" /> {t("admin.requests.addWorkshop")}
            </Button>
          </Alert>
        )}
        {request.contract?.fileId && (
          <Alert tone="teal" icon={FileText}>
            {t("admin.requests.contractAttached")}
          </Alert>
        )}
      </div>
      <form id="request-project" onSubmit={submit}>
        <ProjectFormFields
          form={form}
          setForm={setForm}
          people={people}
          currentProject={{ clientId: request.clientId }}
          feePercent={feePercent}
          withPhases
          lockClient
        />
      </form>
    </Modal>
  );
}

function DeclineRequest({ request, onClose }) {
  const { t } = useT();
  const { busy, run } = useAction();
  const [reason, setReason] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    const ok = await run("decline", () => api(`/project-requests/${request._id}/decline`, { method: "POST", body: { reason } }), t("admin.requests.declined"));
    if (ok) onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={t("admin.requests.declineTitle")}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form="decline-form" variant="danger" loading={busy === "decline"}>
            {t("admin.requests.decline")}
          </Button>
        </>
      }
    >
      <form id="decline-form" onSubmit={submit}>
        <Field label={t("admin.requests.declineReason")} hint={t("admin.requests.declineHint")} htmlFor="decline-reason">
          <Textarea id="decline-reason" required minLength={3} maxLength={1000} rows={4} value={reason} onChange={(e) => setReason(e.target.value)} />
        </Field>
      </form>
    </Modal>
  );
}

function RequestCard({ request: r, onCreate, onDecline }) {
  const { t, lang } = useT();
  const client = r.clientId || {};
  return (
    <Card className="p-5" data-request={r._id}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar name={client.name} />
          <div className="min-w-0">
            <p className="truncate font-bold text-ink">{client.name || "—"}</p>
            <p className="text-xs text-slate-500">{t("admin.requests.submitted", { date: formatDateTime(r.createdAt, lang) })}</p>
          </div>
        </div>
        <RequestStatus status={r.status} />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Detail icon={MapPin} label={t("client.request.location")}>
          {r.location}
          {r.address && <span className="block font-normal text-slate-600">{r.address}</span>}
        </Detail>
        <Detail icon={Wrench} label={t("client.request.workshop")}>
          {r.workshopName || t("client.request.notGiven")}
          {r.workshopPhone && (
            <a href={`tel:${r.workshopPhone}`} className="block font-normal text-primary hover:underline" dir="ltr">
              {r.workshopPhone}
            </a>
          )}
        </Detail>
        <Detail icon={Wallet} label={t("client.request.value")}>
          {r.estimatedValue > 0 ? formatMoney(r.estimatedValue, lang) : t("client.request.notGiven")}
        </Detail>
        <Detail icon={CalendarDays} label={t("client.request.start")}>
          {r.expectedStart ? formatDate(r.expectedStart, lang) : t("client.request.notGiven")}
        </Detail>
        <Detail icon={Phone} label={t("admin.requests.contact")}>
          {client.phone ? (
            <a href={`tel:${client.phone}`} className="text-primary hover:underline" dir="ltr">
              {client.phone}
            </a>
          ) : (
            "—"
          )}
          {client.email && (
            <a href={`mailto:${client.email}`} className="flex items-center gap-1 font-normal text-primary hover:underline" dir="ltr">
              <Mail className="size-3.5" /> {client.email}
            </a>
          )}
        </Detail>
        {r.contract?.fileId && (
          <Detail icon={FileText} label={t("admin.requests.contractFile")}>
            <a href={`/api/files/${r.contract.fileId}`} target="_blank" rel="noreferrer" className="text-primary hover:underline" dir="ltr">
              {r.contract.name || "contract.pdf"}
            </a>
          </Detail>
        )}
      </div>

      {r.notes && (
        <div className="mt-4 rounded-xl bg-slate-50 px-3.5 py-3 text-sm whitespace-pre-line text-slate-700">
          <p className="mb-1 text-xs font-semibold text-slate-500">{t("client.request.notes")}</p>
          <p dir="auto">{r.notes}</p>
        </div>
      )}

      {r.status === "DECLINED" && r.declineReason && (
        <div className="mt-4 rounded-xl bg-red-50 px-3.5 py-3 text-sm text-red-800 ring-1 ring-red-100">
          <span className="font-semibold">{t("client.request.reason")}:</span> <bdi>{r.declineReason}</bdi>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
        <p className="text-xs text-slate-500">
          {r.decidedAt && r.decidedBy?.name ? t("admin.requests.decidedBy", { name: r.decidedBy.name, date: formatDateTime(r.decidedAt, lang) }) : ""}
        </p>
        <div className="flex flex-wrap gap-2">
          {r.status === "PENDING" && (
            <>
              <Button variant="danger-soft" size="sm" onClick={() => onDecline(r)}>
                <XCircle className="size-4" /> {t("admin.requests.decline")}
              </Button>
              <Button size="sm" onClick={() => onCreate(r)}>
                <CheckCircle2 className="size-4" /> {t("admin.requests.createProject")}
              </Button>
            </>
          )}
          {r.status === "APPROVED" && r.projectId && (
            <Button size="sm" variant="secondary" href={`/${lang}/admin/projects/${r.projectId}`}>
              {t("admin.requests.openProject")} <ArrowLeft className="size-4 ltr:rotate-180" />
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}

export default function RequestsClient({ requests, people, feePercent, defaultPhases, initialTab, openId }) {
  const { t } = useT();
  const [tab, setTab] = useState(initialTab);
  const [creating, setCreating] = useState(() => requests.find((r) => r._id === openId && r.status === "PENDING") || null);
  const [declining, setDeclining] = useState(null);

  const counts = requests.reduce((acc, r) => ({ ...acc, [r.status]: (acc[r.status] || 0) + 1 }), { ALL: requests.length });
  const shown = tab === "ALL" ? requests : requests.filter((r) => r.status === tab);

  return (
    <>
      <div className="-mx-1 mb-5 flex gap-1 overflow-x-auto px-1 pb-1">
        {TABS.map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={cn(
              "flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition",
              tab === key ? "bg-ink text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
            )}
          >
            {t(`admin.requests.tabs.${key}`)}
            <span className={cn("rounded-full px-1.5 text-xs", tab === key ? "bg-white/20" : "bg-slate-100")}>{counts[key] || 0}</span>
          </button>
        ))}
      </div>

      {shown.length ? (
        <div className="grid gap-4 xl:grid-cols-2">
          {shown.map((r) => (
            <RequestCard key={r._id} request={r} onCreate={setCreating} onDecline={setDeclining} />
          ))}
        </div>
      ) : (
        <Card>
          <EmptyState icon={Inbox} title={t("admin.requests.empty")} />
        </Card>
      )}

      {creating && (
        <CreateFromRequest
          key={creating._id}
          request={creating}
          people={people}
          feePercent={feePercent}
          defaultPhases={defaultPhases}
          onClose={() => setCreating(null)}
        />
      )}
      {declining && <DeclineRequest key={declining._id} request={declining} onClose={() => setDeclining(null)} />}
    </>
  );
}
