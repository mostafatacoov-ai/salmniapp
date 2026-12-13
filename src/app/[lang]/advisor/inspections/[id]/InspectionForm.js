"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Camera,
  Check,
  CheckCircle2,
  HardHat,
  ImagePlus,
  MapPin,
  MapPinned,
  MessageSquareText,
  UserRound,
  X,
  XCircle,
} from "lucide-react";
import { useT } from "@/components/TranslationProvider";
import { useToast } from "@/components/Toast";
import { ConfirmModal } from "@/components/Modal";
import { MilestoneStatus } from "@/components/StatusBadges";
import { ReportView } from "@/components/ReportView";
import { Alert, Button, Card, CardHeader, Field, Textarea, cn } from "@/components/ui";
import { api } from "@/lib/api-client";
import { compressImage } from "@/lib/image-compress";
import { errorMessage } from "@/lib/i18n";
import { IMAGE_TYPES, MAX_PHOTOS_PER_REPORT, MAX_PHOTO_BYTES } from "@/lib/constants";

const ACCEPTED_IMAGES = IMAGE_TYPES.join(",");

function PhotoPicker({ photos, setPhotos }) {
  const { t } = useT();
  const toast = useToast();
  const cameraRef = useRef(null);
  const galleryRef = useRef(null);
  const [working, setWorking] = useState(false);

  const add = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!files.length) return;
    const room = MAX_PHOTOS_PER_REPORT - photos.length;
    if (files.length > room) toast.error(t("advisor.form.maxPhotos", { max: MAX_PHOTOS_PER_REPORT }));
    setWorking(true);
    try {
      const added = [];
      for (const file of files.slice(0, Math.max(room, 0))) {
        if (!IMAGE_TYPES.includes(file.type)) {
          toast.error(t("errors.FILE_TYPE"));
          continue;
        }
        const small = await compressImage(file);
        if (!IMAGE_TYPES.includes(small.type)) {
          toast.error(t("errors.FILE_TYPE"));
          continue;
        }
        if (small.size > MAX_PHOTO_BYTES) {
          toast.error(t("errors.FILE_TOO_LARGE"));
          continue;
        }
        added.push({ id: `${Date.now()}-${Math.random()}`, file: small, url: URL.createObjectURL(small) });
      }
      if (added.length) setPhotos((list) => [...list, ...added]);
    } finally {
      setWorking(false);
    }
  };

  const remove = (id) =>
    setPhotos((list) => {
      const item = list.find((p) => p.id === id);
      if (item) URL.revokeObjectURL(item.url);
      return list.filter((p) => p.id !== id);
    });

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {photos.map((p) => (
          <div key={p.id} className="relative size-24 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 sm:size-28">
            <img src={p.url} alt="" className="size-full object-cover" />
            <button
              type="button"
              onClick={() => remove(p.id)}
              className="absolute end-1 top-1 rounded-full bg-black/60 p-1 text-white hover:bg-red-600"
              aria-label={t("common.delete")}
            >
              <X className="size-3.5" />
            </button>
          </div>
        ))}
        {photos.length < MAX_PHOTOS_PER_REPORT && (
          <>
            <button
              type="button"
              onClick={() => cameraRef.current?.click()}
              disabled={working}
              className="flex size-24 flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-slate-300 text-xs font-semibold text-slate-500 transition hover:border-primary hover:text-primary sm:size-28"
            >
              <Camera className="size-6" /> {t("advisor.form.takePhoto")}
            </button>
            <button
              type="button"
              onClick={() => galleryRef.current?.click()}
              disabled={working}
              className="flex size-24 flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-slate-300 text-xs font-semibold text-slate-500 transition hover:border-primary hover:text-primary sm:size-28"
            >
              <ImagePlus className="size-6" /> {working ? "…" : t("advisor.form.addPhotos")}
            </button>
          </>
        )}
      </div>
      <input ref={cameraRef} type="file" accept={ACCEPTED_IMAGES} capture="environment" className="hidden" onChange={add} />
      <input ref={galleryRef} type="file" accept={ACCEPTED_IMAGES} multiple className="hidden" onChange={add} />
      <p className="mt-2 text-xs text-slate-500">{t("advisor.form.photosHint", { max: MAX_PHOTOS_PER_REPORT })}</p>
    </div>
  );
}

export default function InspectionForm({ milestone, reports, checklist, meId }) {
  const { t, lang } = useT();
  const toast = useToast();
  const router = useRouter();
  const project = milestone.projectId;
  const [answers, setAnswers] = useState(() => checklist.map(() => null));
  const [notes, setNotes] = useState("");
  const [photos, setPhotos] = useState([]);
  const [submitting, setSubmitting] = useState(null);
  const [confirmApprove, setConfirmApprove] = useState(false);
  const [error, setError] = useState("");
  const photosRef = useRef([]);

  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);

  useEffect(() => {
    return () => {
      photosRef.current.forEach((p) => URL.revokeObjectURL(p.url));
    };
  }, []);

  const waiting = milestone.status === "READY_FOR_INSPECTION" && project.status === "IN_PROGRESS";
  // Another advisor owns this inspection: show who, and don't offer a form the server would refuse.
  const otherAdvisor = waiting && milestone.advisorId && milestone.advisorId._id !== meId ? milestone.advisorId : null;
  const open = waiting && !otherAdvisor;
  const failed = answers.filter((a) => a === false).length;
  const answered = answers.filter((a) => a !== null).length;
  const maps = [project.address, project.location].filter(Boolean).join(", ");

  const submit = async (status, { bypassConfirm = false } = {}) => {
    setError("");
    if (answered < checklist.length) return setError(t("advisor.form.answerAll"));
    if (status === "REJECTED" && notes.trim().length < 3) return setError(t("errors.NOTES_REQUIRED"));
    if (status === "APPROVED" && failed > 0 && !bypassConfirm) {
      setConfirmApprove(true);
      return;
    }
    setConfirmApprove(false);
    setSubmitting(status);
    try {
      const fd = new FormData();
      fd.append("milestoneId", milestone._id);
      fd.append("status", status);
      fd.append("notes", notes.trim());
      fd.append("checklist", JSON.stringify(checklist.map((label, i) => ({ label, passed: answers[i] === true }))));
      photos.forEach((p) => fd.append("photos", p.file, p.file.name));
      await api("/reports", { method: "POST", formData: fd });
      photos.forEach((p) => URL.revokeObjectURL(p.url));
      toast.success(status === "APPROVED" ? t("advisor.form.approvedToast") : t("advisor.form.rejectedToast"));
      router.push(`/${lang}/advisor/inspections`);
      router.refresh();
    } catch (err) {
      setError(errorMessage(err, t));
      setSubmitting(null);
    }
  };

  return (
    <div className="mx-auto max-w-4xl">
      <Link href={`/${lang}/advisor/inspections`} className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-primary">
        <ArrowLeft className="size-4 rtl:rotate-180" /> {t("nav.inspectionQueue")}
      </Link>

      <Card className="overflow-hidden">
        <div className="bg-brand-gradient p-5 text-white sm:p-6">
          <Link href={`/${lang}/advisor/projects/${project._id}`} className="text-sm font-semibold text-white/80 hover:text-white hover:underline">
            {project.title}
          </Link>
          <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-2xl font-extrabold">{milestone.title}</h1>
            <span className="rounded-full bg-white p-0.5">
              <MilestoneStatus status={milestone.status} />
            </span>
          </div>
          {milestone.description && <p className="mt-2 text-sm text-white/85">{milestone.description}</p>}
        </div>
        <div className="grid gap-3 p-5 text-sm sm:grid-cols-3 sm:p-6">
          <div className="flex items-start gap-2">
            <MapPin className="mt-0.5 size-4 shrink-0 text-slate-400" />
            <div>
              <p className="text-slate-700">{maps || "—"}</p>
              {maps && (
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(maps)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                >
                  <MapPinned className="size-3.5" /> {t("advisor.directions")}
                </a>
              )}
            </div>
          </div>
          <div className="flex items-start gap-2">
            <HardHat className="mt-0.5 size-4 shrink-0 text-slate-400" />
            <div>
              <p className="text-slate-700">{project.contractorId?.name || "—"}</p>
              {project.contractorId?.phone && (
                <a href={`tel:${project.contractorId.phone}`} className="text-xs text-primary hover:underline" dir="ltr">
                  {project.contractorId.phone}
                </a>
              )}
            </div>
          </div>
          <div className="flex items-start gap-2">
            <UserRound className="mt-0.5 size-4 shrink-0 text-slate-400" />
            <div>
              <p className="text-slate-700">{project.clientId?.name || "—"}</p>
              {project.clientId?.phone && (
                <a href={`tel:${project.clientId.phone}`} className="text-xs text-primary hover:underline" dir="ltr">
                  {project.clientId.phone}
                </a>
              )}
            </div>
          </div>
        </div>
        {milestone.contractorNote && (
          <p className="mx-5 mb-5 flex gap-2 rounded-xl bg-slate-50 p-3 text-sm text-slate-600 sm:mx-6">
            <MessageSquareText className="mt-0.5 size-4 shrink-0 text-slate-400" />
            <span>
              <span className="font-semibold text-slate-700">{t("timeline.contractorNote")}: </span>
              {milestone.contractorNote}
            </span>
          </p>
        )}
      </Card>

      {reports.length > 0 && (
        <Card className="mt-6">
          <CardHeader title={t("advisor.form.previous")} subtitle={t("advisor.form.previousHint")} />
          <div className="space-y-3 p-5">
            {reports.map((r) => (
              <ReportView key={r._id} report={r} compact />
            ))}
          </div>
        </Card>
      )}

      {otherAdvisor ? (
        <Alert tone="amber" className="mt-6" title={t("advisor.form.otherAdvisorTitle")}>
          {t("advisor.form.otherAdvisorText", { name: otherAdvisor.name })}
        </Alert>
      ) : !open ? (
        <Alert tone="amber" className="mt-6" title={t("advisor.form.notOpenTitle")}>
          {t("advisor.form.notOpenText")}
        </Alert>
      ) : (
        <>
          <Card className="mt-6">
            <CardHeader
              title={t("advisor.form.checklist")}
              subtitle={t("advisor.form.checklistProgress", { done: answered, total: checklist.length })}
              action={
                <Button size="sm" variant="secondary" onClick={() => setAnswers(checklist.map(() => true))}>
                  <Check className="size-4" /> {t("advisor.form.allPassed")}
                </Button>
              }
            />
            <ul className="divide-y divide-slate-100">
              {checklist.map((label, i) => (
                <li key={i} className="flex flex-col gap-2 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <span className="text-sm font-semibold text-slate-700">{label}</span>
                  <div className="flex shrink-0 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setAnswers((a) => a.map((v, j) => (j === i ? true : v)))}
                      className={cn(
                        "flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm font-semibold ring-1 transition",
                        answers[i] === true ? "bg-emerald-600 text-white ring-emerald-600" : "text-slate-600 ring-slate-200 hover:bg-emerald-50"
                      )}
                    >
                      <Check className="size-4" /> {t("advisor.form.pass")}
                    </button>
                    <button
                      type="button"
                      onClick={() => setAnswers((a) => a.map((v, j) => (j === i ? false : v)))}
                      className={cn(
                        "flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm font-semibold ring-1 transition",
                        answers[i] === false ? "bg-red-600 text-white ring-red-600" : "text-slate-600 ring-slate-200 hover:bg-red-50"
                      )}
                    >
                      <X className="size-4" /> {t("advisor.form.fail")}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="mt-6 space-y-5 p-5 sm:p-6">
            <Field label={t("advisor.form.notes")} hint={t("advisor.form.notesHint")} htmlFor="notes">
              <Textarea id="notes" rows={5} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={5000} />
            </Field>
            <div>
              <p className="label">{t("advisor.form.photos")}</p>
              <PhotoPicker photos={photos} setPhotos={setPhotos} />
            </div>
          </Card>

          {error && (
            <Alert tone="red" className="mt-6">
              {error}
            </Alert>
          )}
          {failed > 0 && !error && (
            <Alert tone="amber" className="mt-6">
              {t("advisor.form.failedWarning", { count: failed })}
            </Alert>
          )}

          <div className="sticky bottom-20 z-10 mt-6 grid gap-3 rounded-2xl bg-white/90 p-3 shadow-lg ring-1 ring-slate-200 backdrop-blur sm:grid-cols-2 md:bottom-4">
            <Button size="lg" variant="success" loading={submitting === "APPROVED"} disabled={Boolean(submitting)} onClick={() => submit("APPROVED")}>
              <CheckCircle2 className="size-5" /> {t("advisor.form.approve")}
            </Button>
            <Button size="lg" variant="danger" loading={submitting === "REJECTED"} disabled={Boolean(submitting)} onClick={() => submit("REJECTED")}>
              <XCircle className="size-5" /> {t("advisor.form.reject")}
            </Button>
          </div>
        </>
      )}

      <ConfirmModal
        open={confirmApprove}
        onClose={() => setConfirmApprove(false)}
        onConfirm={() => submit("APPROVED", { bypassConfirm: true })}
        loading={submitting === "APPROVED"}
        tone="primary"
        title={t("advisor.form.approveWithFailsTitle")}
        text={t("advisor.form.approveWithFailsText", { count: failed })}
        confirmLabel={t("advisor.form.approve")}
        cancelLabel={t("common.cancel")}
      />
    </div>
  );
}
