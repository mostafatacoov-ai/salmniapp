"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CalendarClock, CheckCircle2, ExternalLink, ShieldCheck } from "lucide-react";
import { useT } from "@/components/TranslationProvider";
import { InspectionCard } from "@/components/InspectionCard";
import { Button, Card, CardHeader, EmptyState, cn } from "@/components/ui";
import { formatNumber } from "@/lib/format";
import { ScheduleModal } from "@/components/ScheduleModal";

export default function SchedulerClient({ milestones, advisors, initialTab }) {
  const { t, lang } = useT();
  const [tab, setTab] = useState(initialTab);
  const [scheduling, setScheduling] = useState(null);

  const ready = useMemo(() => {
    const list = milestones.filter((m) => m.status === "READY_FOR_INSPECTION");
    // Unassigned first, then by scheduled date.
    return list.sort((a, b) => {
      if (!a.advisorId !== !b.advisorId) return a.advisorId ? 1 : -1;
      return new Date(a.scheduledFor || a.requestedAt || 0) - new Date(b.scheduledFor || b.requestedAt || 0);
    });
  }, [milestones]);
  const fix = milestones.filter((m) => m.status === "FIX_REQUIRED");
  const list = tab === "ready" ? ready : fix;

  const workload = advisors.map((a) => ({
    ...a,
    count: ready.filter((m) => m.advisorId?._id === a._id).length,
  }));

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2">
        <div className="mb-4 flex gap-1">
          {[
            ["ready", ready.length],
            ["fix", fix.length],
          ].map(([key, count]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={cn(
                "flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold transition",
                tab === key ? "bg-ink text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
              )}
            >
              {t(`admin.scheduler.tabs.${key}`)}
              <span className={cn("rounded-full px-1.5 text-xs", tab === key ? "bg-white/20" : "bg-slate-100")}>{count}</span>
            </button>
          ))}
        </div>

        {list.length === 0 ? (
          <Card>
            <EmptyState
              icon={CheckCircle2}
              title={t(tab === "ready" ? "admin.scheduler.emptyReady" : "admin.scheduler.emptyFix")}
              text={t("admin.scheduler.emptyText")}
            />
          </Card>
        ) : (
          <div className="space-y-3">
            {list.map((m) => (
              <InspectionCard key={m._id} milestone={m} highlight={tab === "ready" && !m.advisorId}>
                {tab === "ready" && (
                  <Button size="sm" variant={m.advisorId ? "secondary" : "accent"} onClick={() => setScheduling(m)}>
                    <CalendarClock className="size-4" />
                    {m.advisorId ? t("admin.schedule.change") : t("admin.schedule.assign")}
                  </Button>
                )}
                <Button size="sm" variant="ghost" href={`/${lang}/admin/projects/${m.projectId._id}`}>
                  <ExternalLink className="size-4" /> {t("admin.scheduler.openProject")}
                </Button>
              </InspectionCard>
            ))}
          </div>
        )}
      </div>

      <Card className="h-fit">
        <CardHeader title={t("admin.scheduler.workload")} subtitle={t("admin.scheduler.workloadHint")} icon={ShieldCheck} />
        {workload.length ? (
          <ul className="divide-y divide-slate-100">
            {workload.map((a) => (
              <li key={a._id} className="flex items-center justify-between px-5 py-3 text-sm">
                <span className="font-semibold text-slate-700">{a.name}</span>
                <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-bold", a.count ? "bg-slate-100 text-ink" : "bg-slate-100 text-slate-500")}>
                  {formatNumber(a.count, lang)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="px-5 py-6 text-sm text-slate-500">
            {t("admin.scheduler.noAdvisors")}{" "}
            <Link href={`/${lang}/admin/users?new=ADVISOR`} className="font-semibold text-primary hover:underline">
              {t("admin.users.add")}
            </Link>
          </div>
        )}
      </Card>

      {scheduling && (
        <ScheduleModal milestone={scheduling} advisors={advisors} onClose={() => setScheduling(null)} />
      )}
    </div>
  );
}
