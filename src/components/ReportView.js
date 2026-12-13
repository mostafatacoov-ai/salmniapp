"use client";

import Link from "next/link";
import { Check, X, UserRound } from "lucide-react";
import { useT } from "./TranslationProvider";
import { ReportStatus } from "./StatusBadges";
import { PhotoGrid } from "./Photos";
import { formatDateTime } from "@/lib/format";
import { cn } from "./ui";

export function ReportView({ report, showPhase = false, compact = false, projectBaseHref }) {
  const { t, lang } = useT();
  const failed = report.checklist?.filter((c) => !c.passed).length || 0;
  const projectHref = projectBaseHref && report.projectId?._id ? `${projectBaseHref}/${report.projectId._id}` : null;

  return (
    <div
      className={cn(
        "rounded-2xl border p-4",
        report.status === "APPROVED" ? "border-emerald-200 bg-emerald-50/40" : "border-red-200 bg-red-50/40"
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <ReportStatus status={report.status} />
          {showPhase && report.milestoneId?.title && (
            <span className="text-sm font-bold text-slate-800">{report.milestoneId.title}</span>
          )}
        </div>
        <span className="text-xs text-slate-500">{formatDateTime(report.createdAt, lang)}</span>
      </div>

      {showPhase &&
        report.projectId?.title &&
        (projectHref ? (
          <Link href={projectHref} className="mt-1 inline-block text-xs font-semibold text-primary hover:underline">
            {report.projectId.title}
          </Link>
        ) : (
          <p className="mt-1 text-xs font-semibold text-primary">{report.projectId.title}</p>
        ))}

      <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
        <UserRound className="size-3.5" />
        {t("reports.inspectedBy", { name: report.advisorId?.name || "—" })}
      </p>

      {report.notes && <p dir="auto" className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{report.notes}</p>}

      {!compact && report.checklist?.length > 0 && (
        <div className="mt-3">
          <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">
            {t("reports.checklistResult", { passed: report.checklist.length - failed, total: report.checklist.length })}
          </p>
          <ul className="grid gap-1 sm:grid-cols-2">
            {report.checklist.map((item, i) => (
              <li key={i} className="flex items-start gap-2 text-sm">
                {item.passed ? (
                  <Check className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                ) : (
                  <X className="mt-0.5 size-4 shrink-0 text-red-600" />
                )}
                <span className={item.passed ? "text-slate-600" : "font-semibold text-red-800"}>{item.label}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {report.photos?.length > 0 && (
        <div className="mt-3">
          <PhotoGrid photos={report.photos} size={compact ? "sm" : "md"} />
        </div>
      )}
    </div>
  );
}
