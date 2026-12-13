"use client";

import { useState } from "react";
import { CalendarClock, CalendarDays, Check, MessageSquareText } from "lucide-react";
import { useT } from "./TranslationProvider";
import { MilestoneStatus } from "./StatusBadges";
import { ReportView } from "./ReportView";
import { formatDate, formatDateTime } from "@/lib/format";
import { cn } from "./ui";

const DOT = {
  APPROVED: "bg-emerald-500 text-white border-emerald-500",
  READY_FOR_INSPECTION: "bg-amber-400 text-ink border-amber-400",
  FIX_REQUIRED: "bg-red-500 text-white border-red-500",
  PENDING: "bg-white text-slate-500 border-slate-300",
};

function MilestoneReports({ reports }) {
  const { t } = useT();
  const [showAll, setShowAll] = useState(false);
  if (!reports.length) return null;
  const [latest, ...older] = reports;
  return (
    <div className="mt-3 space-y-2">
      <ReportView report={latest} />
      {older.length > 0 && (
        <>
          <button type="button" onClick={() => setShowAll((s) => !s)} className="text-xs font-semibold text-primary hover:underline">
            {showAll ? t("timeline.hideOlder") : t("timeline.showOlder", { count: older.length })}
          </button>
          {showAll && older.map((r) => <ReportView key={r._id} report={r} compact />)}
        </>
      )}
    </div>
  );
}

// Vertical list of a project's phases with their inspection results.
// `actions(milestone)` lets a page add role-specific buttons to each phase.
export function ProjectTimeline({ milestones, reports = [], actions, emptyText, projectStatus }) {
  const { t, lang } = useT();
  const currentId = milestones.find((m) => m.status !== "APPROVED")?._id;

  if (!milestones.length) {
    return <p className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">{emptyText || t("timeline.empty")}</p>;
  }

  return (
    <ol className="relative space-y-4">
      {milestones.map((m, i) => {
        const mReports = reports.filter((r) => (r.milestoneId?._id || r.milestoneId) === m._id);
        const isCurrent = m._id === currentId;
        return (
          <li key={m._id} className="relative flex gap-4">
            <div className="flex flex-col items-center">
              <span className={cn("z-10 grid size-9 shrink-0 place-items-center rounded-full border-2 text-sm font-bold", DOT[m.status])}>
                {m.status === "APPROVED" ? <Check className="size-4" strokeWidth={3} /> : i + 1}
              </span>
              {i < milestones.length - 1 && <span className="mt-1 w-0.5 flex-1 rounded bg-slate-200" />}
            </div>

            <div
              className={cn(
                "mb-1 min-w-0 flex-1 rounded-2xl border bg-white p-4 transition",
                isCurrent ? "border-primary/40 shadow-md shadow-primary/5 ring-1 ring-primary/20" : "border-slate-200"
              )}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  {isCurrent && <p className="mb-0.5 text-xs font-bold uppercase tracking-wide text-primary">{t("timeline.current")}</p>}
                  <h3 className="font-bold text-ink">{m.title}</h3>
                </div>
                <MilestoneStatus status={m.status} notStarted={!isCurrent || (projectStatus && projectStatus !== "IN_PROGRESS")} />
              </div>

              {m.description && <p className="mt-1.5 whitespace-pre-wrap text-sm text-slate-600">{m.description}</p>}

              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                {m.dueDate && (
                  <span className="flex items-center gap-1">
                    <CalendarDays className="size-3.5" /> {t("timeline.due", { date: formatDate(m.dueDate, lang) })}
                  </span>
                )}
                {m.status === "READY_FOR_INSPECTION" && m.scheduledFor && (
                  <span className="flex items-center gap-1 font-semibold text-amber-700">
                    <CalendarClock className="size-3.5" />
                    {t("timeline.scheduled", { date: formatDateTime(m.scheduledFor, lang) })}
                    {m.advisorId?.name ? ` · ${m.advisorId.name}` : ""}
                  </span>
                )}
                {m.status === "READY_FOR_INSPECTION" && !m.scheduledFor && m.requestedAt && (
                  <span className="flex items-center gap-1">
                    <CalendarClock className="size-3.5" /> {t("timeline.requested", { date: formatDate(m.requestedAt, lang) })}
                  </span>
                )}
                {m.status === "APPROVED" && m.approvedAt && (
                  <span className="flex items-center gap-1 text-emerald-700">
                    <Check className="size-3.5" /> {t("timeline.approvedOn", { date: formatDate(m.approvedAt, lang) })}
                  </span>
                )}
              </div>

              {m.contractorNote && ["READY_FOR_INSPECTION", "FIX_REQUIRED"].includes(m.status) && (
                <p className="mt-2 flex gap-2 rounded-xl bg-slate-50 p-2.5 text-sm text-slate-600">
                  <MessageSquareText className="mt-0.5 size-4 shrink-0 text-slate-400" />
                  <span>
                    <span className="font-semibold text-slate-700">{t("timeline.contractorNote")}: </span>
                    {m.contractorNote}
                  </span>
                </p>
              )}

              <MilestoneReports reports={mReports} />

              {actions && <div className="mt-3 flex flex-wrap gap-2 empty:hidden">{actions(m)}</div>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
