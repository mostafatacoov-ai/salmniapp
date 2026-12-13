"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CalendarClock,
  CheckCircle2,
  FileUp,
  ListChecks,
  Pencil,
  Plus,
  Trash2,
  Wallet,
} from "lucide-react";
import { useT } from "@/components/TranslationProvider";
import { useToast } from "@/components/Toast";
import { ConfirmModal, Modal } from "@/components/Modal";
import { ScheduleModal } from "@/components/ScheduleModal";
import { useAction } from "@/components/useAction";
import { ProjectSummary } from "@/components/ProjectCards";
import { ProjectTimeline } from "@/components/ProjectTimeline";
import { Alert, Button, Card, CardHeader, Field, Input, Select, Textarea } from "@/components/ui";
import { api } from "@/lib/api-client";
import { CONTRACT_TYPES, MAX_CONTRACT_BYTES, MILESTONE_STATUSES } from "@/lib/constants";
import { formatDateTime, formatMoney, toDateInput } from "@/lib/format";
import { ProjectFormFields, projectFormState, projectPayload, useProjectForm } from "../ProjectForm";

function MilestoneModal({ open, onClose, milestone, projectId, onSaved }) {
  const { t } = useT();
  const { busy, run } = useAction();
  const [form, setForm] = useState(() => ({
    title: milestone?.title || "",
    description: milestone?.description || "",
    dueDate: toDateInput(milestone?.dueDate),
    status: milestone?.status || "PENDING",
  }));
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const body = { title: form.title, description: form.description, dueDate: form.dueDate || null };
    const ok = await run(
      "save",
      () =>
        milestone
          ? api(`/milestones/${milestone._id}`, { method: "PATCH", body: { ...body, status: form.status } })
          : api("/milestones", { method: "POST", body: { ...body, projectId } }),
      t("common.saved")
    );
    if (ok) onSaved();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={milestone ? t("admin.phase.edit") : t("admin.phase.add")}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form="milestone-form" loading={busy === "save"}>
            {t("common.save")}
          </Button>
        </>
      }
    >
      <form id="milestone-form" onSubmit={submit} className="space-y-4">
        <Field label={t("fields.phaseTitle")} htmlFor="m-title">
          <Input id="m-title" required minLength={2} maxLength={160} value={form.title} onChange={set("title")} />
        </Field>
        <Field label={t("fields.description")} htmlFor="m-desc">
          <Textarea id="m-desc" value={form.description} onChange={set("description")} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("fields.dueDate")} htmlFor="m-due">
            <Input id="m-due" type="date" value={form.dueDate} onChange={set("dueDate")} />
          </Field>
          {milestone && (
            <Field label={t("common.status")} hint={t("admin.phase.statusHint")} htmlFor="m-status">
              <Select id="m-status" value={form.status} onChange={set("status")}>
                {MILESTONE_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {t(`status.milestone.${s}`)}
                  </option>
                ))}
              </Select>
            </Field>
          )}
        </div>
      </form>
    </Modal>
  );
}

export default function ProjectAdminClient({ detail, people, feePercent }) {
  const { t, lang } = useT();
  const toast = useToast();
  const router = useRouter();
  const { project, milestones, reports } = detail;
  const { busy, run } = useAction();
  const fileRef = useRef(null);

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useProjectForm(project, []);
  const [phaseModal, setPhaseModal] = useState(null); // { milestone } | { milestone: null }
  const [scheduleFor, setScheduleFor] = useState(null);
  const [confirm, setConfirm] = useState(null); // { kind, milestone? }

  const patchProject = (body, message, key = "project") => run(key, () => api(`/projects/${project._id}`, { method: "PATCH", body }), message);

  const saveProject = async (e) => {
    e.preventDefault();
    const ok = await patchProject(projectPayload(form, { withPhases: false }), t("common.saved"), "edit");
    if (ok) setEditing(false);
  };

  const uploadContract = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!CONTRACT_TYPES.includes(file.type)) {
      toast.error(t("errors.FILE_TYPE"));
      return;
    }
    if (file.size > MAX_CONTRACT_BYTES) {
      toast.error(t("errors.FILE_TOO_LARGE"));
      return;
    }
    const fd = new FormData();
    fd.append("file", file);
    await run("contract", () => api(`/projects/${project._id}/contract`, { method: "POST", formData: fd }), t("admin.project.contractUploaded"));
  };

  const doConfirm = async () => {
    let ok = false;
    if (confirm.kind === "deleteProject") {
      ok = await run(
        "delete",
        () => api(`/projects/${project._id}`, { method: "DELETE" }),
        t("admin.project.deleted"),
        { refresh: false }
      );
      if (ok) {
        setConfirm(null);
        router.push(`/${lang}/admin/projects`);
        router.refresh();
      }
      return;
    } else if (confirm.kind === "deletePhase") {
      ok = await run("deletePhase", () => api(`/milestones/${confirm.milestone._id}`, { method: "DELETE" }), t("admin.phase.deleted"));
    } else if (confirm.kind === "removeContract") {
      ok = await run("contract", () => api(`/projects/${project._id}/contract`, { method: "DELETE" }), t("admin.project.contractRemoved"));
    } else if (confirm.kind === "rejectNotice") {
      ok = await patchProject({ clearPaymentNotice: true }, t("admin.project.noticeRejected"));
    } else if (confirm.kind === "cancel") {
      ok = await patchProject({ status: "CANCELLED" }, t("common.saved"));
    } else if (confirm.kind === "unpay") {
      ok = await patchProject({ advisoryFeePaid: false }, t("common.saved"));
    }
    if (ok) setConfirm(null);
  };

  const phaseActions = (m) => {
    const index = milestones.findIndex((x) => x._id === m._id);
    return (
      <>
        {project.status === "IN_PROGRESS" && m.status === "READY_FOR_INSPECTION" && (
          <Button size="sm" variant="accent" onClick={() => setScheduleFor(m)}>
            <CalendarClock className="size-4" /> {m.advisorId ? t("admin.schedule.change") : t("admin.schedule.assign")}
          </Button>
        )}
        <Button size="sm" variant="secondary" onClick={() => setPhaseModal({ milestone: m })}>
          <Pencil className="size-3.5" /> {t("common.edit")}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          disabled={index === 0 || Boolean(busy)}
          onClick={() => run("move", () => api(`/milestones/${m._id}`, { method: "PATCH", body: { move: "up" } }))}
          aria-label={t("admin.phase.moveUp")}
        >
          <ArrowUp className="size-4" />
        </Button>
        <Button
          size="sm"
          variant="ghost"
          disabled={index === milestones.length - 1 || Boolean(busy)}
          onClick={() => run("move", () => api(`/milestones/${m._id}`, { method: "PATCH", body: { move: "down" } }))}
          aria-label={t("admin.phase.moveDown")}
        >
          <ArrowDown className="size-4" />
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className="text-red-600 hover:bg-red-50 hover:text-red-700"
          onClick={() => setConfirm({ kind: "deletePhase", milestone: m })}
          aria-label={t("common.delete")}
        >
          <Trash2 className="size-4" />
        </Button>
      </>
    );
  };

  return (
    <>
      <Link href={`/${lang}/admin/projects`} className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-primary">
        <ArrowLeft className="size-4 rtl:rotate-180" /> {t("admin.projects.title")}
      </Link>

      {!project.advisoryFeePaid && project.paymentNotifiedAt && project.status !== "CANCELLED" && (
        <Alert tone="teal" icon={Wallet} title={t("admin.project.noticeTitle")} className="mb-4">
          <p>
            {t("admin.project.noticeText", {
              reference: project.paymentReference,
              date: formatDateTime(project.paymentNotifiedAt, lang),
              amount: formatMoney(project.advisoryFee, lang),
            })}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" variant="success" loading={busy === "project"} disabled={Boolean(busy)} onClick={() => patchProject({ advisoryFeePaid: true }, t("admin.project.feeConfirmed"))}>
              <CheckCircle2 className="size-4" /> {t("admin.project.confirmPayment")}
            </Button>
            <Button size="sm" variant="danger-soft" disabled={Boolean(busy)} onClick={() => setConfirm({ kind: "rejectNotice" })}>
              {t("admin.project.rejectNotice")}
            </Button>
          </div>
        </Alert>
      )}

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <ProjectSummary project={project} />

          <Card>
            <CardHeader
              title={t("project.phases")}
              subtitle={t("admin.project.phasesSubtitle")}
              icon={ListChecks}
              action={
                project.status !== "CANCELLED" && (
                  <Button size="sm" onClick={() => setPhaseModal({ milestone: null })}>
                    <Plus className="size-4" /> {t("admin.phase.add")}
                  </Button>
                )
              }
            />
            <div className="p-5">
              <ProjectTimeline milestones={milestones} reports={reports} actions={phaseActions} emptyText={t("admin.project.noPhases")} projectStatus={project.status} />
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="p-5">
            <h3 className="font-bold text-ink">{t("admin.project.actions")}</h3>
            <div className="mt-4 grid gap-2">
              <Button
                variant="secondary"
                onClick={() => {
                  setForm(projectFormState(project, []));
                  setEditing(true);
                }}
                className="justify-start"
              >
                <Pencil className="size-4" /> {t("admin.project.edit")}
              </Button>
              <Button variant="secondary" onClick={() => fileRef.current?.click()} loading={busy === "contract"} className="justify-start">
                <FileUp className="size-4" /> {project.contract?.fileId ? t("admin.project.replaceContract") : t("admin.project.uploadContract")}
              </Button>
              {project.contract?.fileId && (
                <Button
                  variant="ghost"
                  disabled={Boolean(busy)}
                  onClick={() => setConfirm({ kind: "removeContract" })}
                  className="justify-start text-red-600 hover:bg-red-50 hover:text-red-700"
                >
                  <Trash2 className="size-4" /> {t("admin.project.removeContract")}
                </Button>
              )}
              <input ref={fileRef} type="file" accept="application/pdf" className="hidden" onChange={uploadContract} />
            </div>
          </Card>

          <Card className="p-5">
            <h3 className="font-bold text-ink">{t("project.fee")}</h3>
            <p className="mt-1 text-sm text-slate-500">
              {t("admin.project.feeLine", { amount: formatMoney(project.advisoryFee, lang), percent: project.advisoryFeePercent })}
            </p>
            {project.advisoryFeePaid ? (
              <>
                <p className="mt-3 flex items-center gap-2 text-sm font-semibold text-emerald-700">
                  <CheckCircle2 className="size-4" /> {t("admin.project.paidOn", { date: formatDateTime(project.feePaidAt, lang) })}
                </p>
                <Button size="sm" variant="ghost" className="mt-2" disabled={Boolean(busy)} onClick={() => setConfirm({ kind: "unpay" })}>
                  {t("admin.project.markUnpaid")}
                </Button>
              </>
            ) : (
              <>
                <p className="mt-2 text-xs text-slate-500">{t("admin.project.feeHelp")}</p>
                <Button variant="success" className="mt-3 w-full" loading={busy === "project"} disabled={Boolean(busy)} onClick={() => patchProject({ advisoryFeePaid: true }, t("admin.project.feeConfirmed"))}>
                  <CheckCircle2 className="size-4" /> {t("admin.project.markPaid")}
                </Button>
              </>
            )}
          </Card>

          <Card className="p-5">
            <h3 className="font-bold text-ink">{t("admin.project.statusTitle")}</h3>
            <div className="mt-3 grid gap-2">
              {project.status !== "COMPLETED" && project.status !== "CANCELLED" && (
                <Button
                  variant="secondary"
                  loading={busy === "project"}
                  disabled={Boolean(busy)}
                  onClick={() => patchProject({ status: "COMPLETED" }, t("common.saved"))}
                  className="justify-start"
                >
                  <CheckCircle2 className="size-4 text-emerald-600" /> {t("admin.project.markCompleted")}
                </Button>
              )}
              {(project.status === "COMPLETED" || project.status === "CANCELLED") && (
                <Button
                  variant="secondary"
                  loading={busy === "project"}
                  disabled={Boolean(busy)}
                  onClick={() => patchProject({ status: project.advisoryFeePaid ? "IN_PROGRESS" : "PENDING_FEE" }, t("common.saved"))}
                  className="justify-start"
                >
                  {t("admin.project.reopen")}
                </Button>
              )}
              {project.status !== "CANCELLED" && (
                <Button variant="danger-soft" disabled={Boolean(busy)} onClick={() => setConfirm({ kind: "cancel" })} className="justify-start">
                  {t("admin.project.cancel")}
                </Button>
              )}
              <Button variant="ghost" disabled={Boolean(busy)} className="justify-start text-red-600 hover:bg-red-50 hover:text-red-700" onClick={() => setConfirm({ kind: "deleteProject" })}>
                <Trash2 className="size-4" /> {t("admin.project.delete")}
              </Button>
            </div>
          </Card>
        </div>
      </div>

      <Modal
        open={editing}
        onClose={() => setEditing(false)}
        title={t("admin.project.edit")}
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditing(false)}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" form="edit-project" loading={busy === "edit"}>
              {t("common.save")}
            </Button>
          </>
        }
      >
        <form id="edit-project" onSubmit={saveProject}>
          <ProjectFormFields
            form={form}
            setForm={setForm}
            people={people}
            currentProject={project}
            feePercent={project.advisoryFeePercent ?? feePercent}
            feeLocked={project.advisoryFeePaid}
          />
        </form>
      </Modal>

      {phaseModal && (
        <MilestoneModal
          open
          key={phaseModal.milestone?._id || "new"}
          milestone={phaseModal.milestone}
          projectId={project._id}
          onClose={() => setPhaseModal(null)}
          onSaved={() => setPhaseModal(null)}
        />
      )}

      {scheduleFor && (
        <ScheduleModal milestone={scheduleFor} advisors={people.advisors} onClose={() => setScheduleFor(null)} />
      )}

      <ConfirmModal
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        onConfirm={doConfirm}
        loading={Boolean(busy)}
        title={confirm ? t(`admin.confirm.${confirm.kind}.title`) : ""}
        text={confirm ? t(`admin.confirm.${confirm.kind}.text`, { name: confirm.milestone?.title || project.title }) : ""}
        confirmLabel={confirm ? t(`admin.confirm.${confirm.kind}.button`) : ""}
        cancelLabel={t("common.cancel")}
      />
    </>
  );
}
