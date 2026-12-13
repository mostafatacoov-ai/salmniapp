"use client";

import { useState } from "react";
import Link from "next/link";
import { useT } from "@/components/TranslationProvider";
import { Field, Input, Select, Textarea } from "@/components/ui";
import { formatMoney, toDateInput } from "@/lib/format";

// Shared form for creating and editing a project. `withPhases` shows the phase list (create only).
export function useProjectForm(project, defaultPhases) {
  return useState(() => projectFormState(project, defaultPhases));
}

export function projectFormState(project, defaultPhases) {
  return {
    title: project?.title || "",
    description: project?.description || "",
    location: project?.location || "",
    address: project?.address || "",
    clientId: project?.clientId?._id || project?.clientId || "",
    contractorId: project?.contractorId?._id || project?.contractorId || "",
    advisorId: project?.advisorId?._id || project?.advisorId || "",
    totalContractValue: project?.totalContractValue ?? "",
    startDate: toDateInput(project?.startDate),
    expectedEndDate: toDateInput(project?.expectedEndDate),
    phases: (defaultPhases || []).join("\n"),
  };
}

export function projectPayload(form, { withPhases }) {
  const body = {
    title: form.title,
    description: form.description,
    location: form.location,
    address: form.address,
    clientId: form.clientId,
    contractorId: form.contractorId || null,
    advisorId: form.advisorId || null,
    totalContractValue: Number(form.totalContractValue),
    startDate: form.startDate || null,
    expectedEndDate: form.expectedEndDate || null,
  };
  if (withPhases) {
    body.phases = form.phases
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return body;
}

export function ProjectFormFields({ form, setForm, people, feePercent, withPhases, feeLocked }) {
  const { t, lang } = useT();
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const value = Number(form.totalContractValue) || 0;

  return (
    <div className="space-y-4">
      <Field label={t("fields.projectTitle")} htmlFor="p-title">
        <Input id="p-title" required value={form.title} onChange={set("title")} placeholder={t("admin.projects.titlePlaceholder")} />
      </Field>
      <Field label={t("fields.description")} htmlFor="p-desc">
        <Textarea id="p-desc" rows={3} value={form.description} onChange={set("description")} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("fields.location")} htmlFor="p-loc">
          <Input id="p-loc" value={form.location} onChange={set("location")} placeholder={t("admin.projects.locationPlaceholder")} />
        </Field>
        <Field label={t("fields.address")} htmlFor="p-addr">
          <Input id="p-addr" value={form.address} onChange={set("address")} />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field
          label={t("roles.CLIENT")}
          htmlFor="p-client"
          hint={
            !people.clients.length ? (
              <Link href={`/${lang}/admin/users?new=CLIENT`} className="text-primary hover:underline">
                {t("admin.projects.addClientFirst")}
              </Link>
            ) : null
          }
        >
          <Select id="p-client" required value={form.clientId} onChange={set("clientId")}>
            <option value="">{t("common.select")}</option>
            {people.clients.map((u) => (
              <option key={u._id} value={u._id}>
                {u.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t("roles.CONTRACTOR")} htmlFor="p-contractor">
          <Select id="p-contractor" value={form.contractorId} onChange={set("contractorId")}>
            <option value="">{t("common.notAssigned")}</option>
            {people.contractors.map((u) => (
              <option key={u._id} value={u._id}>
                {u.company ? `${u.name} — ${u.company}` : u.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t("project.leadAdvisor")} htmlFor="p-advisor">
          <Select id="p-advisor" value={form.advisorId} onChange={set("advisorId")}>
            <option value="">{t("common.notAssigned")}</option>
            {people.advisors.map((u) => (
              <option key={u._id} value={u._id}>
                {u.name}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field
          label={t("fields.contractValue")}
          htmlFor="p-value"
          hint={
            feeLocked
              ? t("admin.projects.feeLocked")
              : value > 0
                ? t("admin.projects.feePreview", { percent: feePercent, amount: formatMoney((value * feePercent) / 100, lang) })
                : null
          }
        >
          <Input id="p-value" type="number" min="0" step="1" required dir="ltr" value={form.totalContractValue} onChange={set("totalContractValue")} />
        </Field>
        <Field label={t("project.startDate")} htmlFor="p-start">
          <Input id="p-start" type="date" value={form.startDate} onChange={set("startDate")} />
        </Field>
        <Field label={t("project.expectedEnd")} htmlFor="p-end">
          <Input id="p-end" type="date" value={form.expectedEndDate} onChange={set("expectedEndDate")} />
        </Field>
      </div>

      {withPhases && (
        <Field label={t("admin.projects.phases")} hint={t("admin.projects.phasesHint")} htmlFor="p-phases">
          <Textarea id="p-phases" rows={6} value={form.phases} onChange={set("phases")} />
        </Field>
      )}
    </div>
  );
}
