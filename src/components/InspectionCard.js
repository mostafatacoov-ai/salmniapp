"use client";

import { CalendarClock, HardHat, MapPin, MessageSquareText, ShieldCheck, UserRound } from "lucide-react";
import { useT } from "./TranslationProvider";
import { MilestoneStatus } from "./StatusBadges";
import { formatDate, formatDateTime } from "@/lib/format";
import { cn } from "./ui";

// One phase waiting for (or failing) an inspection, with who/where/when. `children` = action buttons.
export function InspectionCard({ milestone, children, highlight }) {
  const { t, lang } = useT();
  const project = milestone.projectId || {};
  return (
    <div
      className={cn(
        "card flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between",
        highlight && "border-s-4 border-s-amber-400"
      )}
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-primary-50 px-2 py-0.5 text-xs font-bold text-primary-dark">{project.title}</span>
          <MilestoneStatus status={milestone.status} />
        </div>
        <h3 className="mt-2 text-lg font-bold text-ink">{milestone.title}</h3>

        <div className="mt-2 grid gap-x-5 gap-y-1.5 text-sm text-slate-600 sm:grid-cols-2">
          {(project.location || project.address) && (
            <span className="flex items-center gap-1.5">
              <MapPin className="size-4 shrink-0 text-slate-400" />
              <span className="truncate">{[project.location, project.address].filter(Boolean).join(" — ")}</span>
            </span>
          )}
          {project.contractorId && (
            <span className="flex items-center gap-1.5">
              <HardHat className="size-4 shrink-0 text-slate-400" />
              <span className="truncate">
                {project.contractorId.name}
                {project.contractorId.phone && (
                  <a href={`tel:${project.contractorId.phone}`} className="ms-1.5 text-primary hover:underline" dir="ltr">
                    {project.contractorId.phone}
                  </a>
                )}
              </span>
            </span>
          )}
          {project.clientId && (
            <span className="flex items-center gap-1.5">
              <UserRound className="size-4 shrink-0 text-slate-400" />
              <span className="truncate">{project.clientId.name}</span>
            </span>
          )}
          {milestone.requestedAt && milestone.status === "READY_FOR_INSPECTION" && (
            <span className="flex items-center gap-1.5">
              <CalendarClock className="size-4 shrink-0 text-slate-400" />
              {t("timeline.requested", { date: formatDate(milestone.requestedAt, lang) })}
            </span>
          )}
        </div>

        {milestone.contractorNote && milestone.status === "READY_FOR_INSPECTION" && (
          <p className="mt-3 flex gap-2 rounded-xl bg-slate-50 p-2.5 text-sm text-slate-600">
            <MessageSquareText className="mt-0.5 size-4 shrink-0 text-slate-400" />
            {milestone.contractorNote}
          </p>
        )}

        {milestone.status === "READY_FOR_INSPECTION" && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
            {milestone.advisorId ? (
              <span className="flex items-center gap-1.5 rounded-full bg-violet-50 px-3 py-1 font-semibold text-violet-700">
                <ShieldCheck className="size-4" />
                {milestone.advisorId.name}
                {milestone.scheduledFor && ` · ${formatDateTime(milestone.scheduledFor, lang)}`}
              </span>
            ) : (
              <span className="rounded-full bg-amber-50 px-3 py-1 font-semibold text-amber-700">{t("admin.scheduler.unassigned")}</span>
            )}
          </div>
        )}
      </div>
      {children && <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col sm:items-stretch">{children}</div>}
    </div>
  );
}
