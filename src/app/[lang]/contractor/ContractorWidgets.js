"use client";

import Link from "next/link";
import { AlertTriangle, ArrowRight, CalendarClock, CheckCircle2, ExternalLink, Hammer } from "lucide-react";
import { useT } from "@/components/TranslationProvider";
import { InspectionCard } from "@/components/InspectionCard";
import { RequestInspectionButton } from "@/components/RequestInspection";
import { ReportView } from "@/components/ReportView";
import { Button, Card, CardHeader, EmptyState } from "@/components/ui";

// "What should I do next?" — one line per active project.
export function NextSteps({ projects, milestones }) {
  const { t, lang } = useT();
  const items = projects
    .filter((p) => p.status === "IN_PROGRESS")
    .map((p) => {
      const ms = milestones.filter((m) => m.projectId?._id === p._id).sort((a, b) => a.orderIndex - b.orderIndex);
      const fix = ms.find((m) => m.status === "FIX_REQUIRED");
      const next = ms.find((m) => m.status === "PENDING");
      const waiting = ms.find((m) => m.status === "READY_FOR_INSPECTION");
      return { project: p, fix, next, waiting };
    })
    .filter((i) => i.fix || i.next || i.waiting);

  return (
    <Card>
      <CardHeader title={t("contractor.nextSteps")} icon={Hammer} />
      {items.length === 0 ? (
        <p className="px-5 py-6 text-sm text-slate-500">{t("contractor.nothingToDo")}</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {items.map(({ project, fix, next, waiting }) => (
            <li key={project._id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <Link href={`/${lang}/contractor/projects/${project._id}`} className="text-xs font-bold text-primary hover:underline">
                  {project.title}
                </Link>
                {fix ? (
                  <p className="mt-0.5 flex items-center gap-1.5 font-semibold text-red-700">
                    <AlertTriangle className="size-4 shrink-0" /> {t("contractor.fixNeeded", { phase: fix.title })}
                  </p>
                ) : next ? (
                  <p className="mt-0.5 font-semibold text-slate-800">{t("contractor.nextPhase", { phase: next.title })}</p>
                ) : (
                  <p className="mt-0.5 flex items-center gap-1.5 font-semibold text-amber-700">
                    <CalendarClock className="size-4 shrink-0" /> {t("contractor.waitingFor", { phase: waiting.title })}
                  </p>
                )}
              </div>
              {fix ? (
                <Button size="sm" variant="danger-soft" href={`/${lang}/contractor/defects`}>
                  {t("contractor.viewDefect")} <ArrowRight className="size-4 rtl:rotate-180" />
                </Button>
              ) : next ? (
                <RequestInspectionButton milestone={next} />
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function InspectionRequests({ milestones }) {
  const { t, lang } = useT();
  const active = milestones.filter((m) => m.projectId?.status === "IN_PROGRESS");
  const pending = active.filter((m) => m.status === "PENDING").sort((a, b) => a.orderIndex - b.orderIndex);
  const waiting = active.filter((m) => m.status === "READY_FOR_INSPECTION");

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <section className="lg:col-span-3">
        <h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-ink">
          <Hammer className="size-5 text-primary" /> {t("contractor.inProgress")} <span className="text-slate-400">({pending.length})</span>
        </h2>
        {pending.length ? (
          <div className="space-y-3">
            {pending.map((m) => (
              <InspectionCard key={m._id} milestone={m}>
                <RequestInspectionButton milestone={m} />
                <Button size="sm" variant="ghost" href={`/${lang}/contractor/projects/${m.projectId._id}`}>
                  <ExternalLink className="size-4" /> {t("admin.scheduler.openProject")}
                </Button>
              </InspectionCard>
            ))}
          </div>
        ) : (
          <Card>
            <EmptyState icon={CheckCircle2} title={t("contractor.noPendingTitle")} text={t("contractor.noPendingText")} />
          </Card>
        )}
      </section>
      <section className="lg:col-span-2">
        <h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-ink">
          <CalendarClock className="size-5 text-amber-500" /> {t("contractor.awaiting")} <span className="text-slate-400">({waiting.length})</span>
        </h2>
        {waiting.length ? (
          <div className="space-y-3">
            {waiting.map((m) => (
              <InspectionCard key={m._id} milestone={m}>
                <Button size="sm" variant="ghost" href={`/${lang}/contractor/projects/${m.projectId._id}`}>
                  <ExternalLink className="size-4" /> {t("admin.scheduler.openProject")}
                </Button>
              </InspectionCard>
            ))}
          </div>
        ) : (
          <Card className="p-6 text-center text-sm text-slate-500">{t("contractor.noWaiting")}</Card>
        )}
      </section>
    </div>
  );
}

export function DefectsList({ milestones, reports }) {
  const { t, lang } = useT();
  if (!milestones.length) {
    return (
      <Card>
        <EmptyState icon={CheckCircle2} title={t("contractor.noDefectsTitle")} text={t("contractor.noDefectsText")} />
      </Card>
    );
  }
  return (
    <div className="space-y-4">
      {milestones.map((m) => {
        const latest = reports.find((r) => r.milestoneId?._id === m._id);
        return (
          <Card key={m._id} className="overflow-hidden border-red-200">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-red-100 bg-red-50 px-5 py-3">
              <p className="flex items-center gap-2 font-bold text-red-800">
                <AlertTriangle className="size-5" /> {m.title}
              </p>
              <Link href={`/${lang}/contractor/projects/${m.projectId._id}`} className="text-sm font-semibold text-red-700 hover:underline">
                {m.projectId.title}
              </Link>
            </div>
            <div className="space-y-4 p-5">
              {latest ? <ReportView report={latest} /> : <p className="text-sm text-slate-500">{t("contractor.noReportDetails")}</p>}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <p className="text-sm text-slate-500">{t("contractor.afterFix")}</p>
                {m.projectId.status === "IN_PROGRESS" && <RequestInspectionButton milestone={m} size="md" />}
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
