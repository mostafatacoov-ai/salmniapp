"use client";

import { useState } from "react";
import { RotateCcw, Send } from "lucide-react";
import { useT } from "./TranslationProvider";
import { Modal } from "./Modal";
import { useAction } from "./useAction";
import { Button, Field, Textarea } from "./ui";
import { api } from "@/lib/api-client";

// Contractor: "this phase is finished / fixed — please inspect it".
export function RequestInspectionButton({ milestone, size = "sm", className }) {
  const { t } = useT();
  const { busy, run } = useAction();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const isFix = milestone.status === "FIX_REQUIRED";

  const submit = async (e) => {
    e.preventDefault();
    const ok = await run(
      "request",
      () => api(`/milestones/${milestone._id}/request-inspection`, { method: "POST", body: { note } }),
      t("contractor.requestSent")
    );
    if (ok) {
      setOpen(false);
      setNote("");
    }
  };

  return (
    <>
      <Button size={size} variant={isFix ? "danger" : "primary"} onClick={() => setOpen(true)} className={className}>
        {isFix ? <RotateCcw className="size-4" /> : <Send className="size-4 rtl:-scale-x-100" />}
        {isFix ? t("contractor.requestReinspection") : t("contractor.requestInspection")}
      </Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={isFix ? t("contractor.requestReinspection") : t("contractor.requestInspection")}
        subtitle={milestone.title}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" form={`req-${milestone._id}`} loading={busy === "request"}>
              {t("contractor.send")}
            </Button>
          </>
        }
      >
        <form id={`req-${milestone._id}`} onSubmit={submit}>
          <p className="mb-4 text-sm text-slate-600">{isFix ? t("contractor.reinspectionText") : t("contractor.requestText")}</p>
          <Field label={t("contractor.noteLabel")} hint={t("contractor.noteHint")} htmlFor={`note-${milestone._id}`}>
            <Textarea id={`note-${milestone._id}`} rows={3} value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} />
          </Field>
        </form>
      </Modal>
    </>
  );
}
