"use client";

import { useState } from "react";
import Link from "next/link";
import { useT } from "./TranslationProvider";
import { Modal } from "./Modal";
import { useAction } from "./useAction";
import { Button, Field, Input, Select } from "./ui";
import { api } from "@/lib/api-client";
import { cairoLocalToISO, toDateTimeInput } from "@/lib/format";

// Admin assigns (or unassigns) an advisor and a visit time to a phase that is ready for inspection.
export function ScheduleModal({ milestone, advisors, onClose }) {
  const { t, lang } = useT();
  const { busy, run } = useAction();
  const [advisorId, setAdvisorId] = useState(milestone?.advisorId?._id || "");
  const [when, setWhen] = useState(toDateTimeInput(milestone?.scheduledFor));

  const currentAdvisor = milestone?.advisorId;
  const options =
    currentAdvisor && !advisors.some((a) => a._id === currentAdvisor._id)
      ? [{ _id: currentAdvisor._id, name: `${currentAdvisor.name} (${t("admin.users.disabled")})` }, ...advisors]
      : advisors;

  const submit = async (e) => {
    e.preventDefault();
    const ok = await run(
      "schedule",
      () =>
        api(`/milestones/${milestone._id}`, {
          method: "PATCH",
          body: {
            advisorId: advisorId || null,
            scheduledFor: advisorId && when ? cairoLocalToISO(when) : null,
          },
        }),
      t("admin.schedule.saved")
    );
    if (ok) onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={t("admin.schedule.title")}
      subtitle={`${milestone.projectId?.title ? `${milestone.projectId.title} · ` : ""}${milestone.title}`}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form="schedule-form" loading={busy === "schedule"}>
            {t("admin.schedule.save")}
          </Button>
        </>
      }
    >
      <form id="schedule-form" onSubmit={submit} className="space-y-4">
        <Field label={t("roles.ADVISOR")} htmlFor="s-advisor">
          <Select id="s-advisor" value={advisorId} onChange={(e) => setAdvisorId(e.target.value)}>
            <option value="">{t("common.notAssigned")}</option>
            {options.map((a) => (
              <option key={a._id} value={a._id}>
                {a.name}
              </option>
            ))}
          </Select>
          {advisors.length === 0 && (
            <Link href={`/${lang}/admin/users?new=ADVISOR`} className="mt-1 inline-block text-xs font-semibold text-primary hover:underline">
              {t("admin.schedule.addAdvisorFirst")}
            </Link>
          )}
        </Field>
        <Field label={t("admin.schedule.when")} hint={t("admin.schedule.whenHint")} htmlFor="s-when">
          <Input id="s-when" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} disabled={!advisorId} />
        </Field>
      </form>
    </Modal>
  );
}
