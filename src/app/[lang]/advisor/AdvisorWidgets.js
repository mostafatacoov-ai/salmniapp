"use client";

import { useState } from "react";
import { ClipboardCheck, MapPinned } from "lucide-react";
import { useT } from "@/components/TranslationProvider";
import { InspectionCard } from "@/components/InspectionCard";
import { Button, Card, EmptyState, cn } from "@/components/ui";

function mapsUrl(project) {
  const q = [project.address, project.location].filter(Boolean).join(", ");
  return q ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}` : null;
}

export function InspectionActions({ milestone }) {
  const { t, lang } = useT();
  const maps = mapsUrl(milestone.projectId || {});
  return (
    <>
      <Button size="sm" href={`/${lang}/advisor/inspections/${milestone._id}`}>
        <ClipboardCheck className="size-4" /> {t("advisor.startInspection")}
      </Button>
      {maps && (
        <Button size="sm" variant="secondary" href={maps} target="_blank" rel="noopener noreferrer">
          <MapPinned className="size-4" /> {t("advisor.directions")}
        </Button>
      )}
    </>
  );
}

export function VisitList({ milestones, emptyTitle, emptyText }) {
  if (!milestones.length) {
    return (
      <Card>
        <EmptyState icon={ClipboardCheck} title={emptyTitle} text={emptyText} />
      </Card>
    );
  }
  return (
    <div className="space-y-3">
      {milestones.map((m) => (
        <InspectionCard key={m._id} milestone={m}>
          <InspectionActions milestone={m} />
        </InspectionCard>
      ))}
    </div>
  );
}

export function QueueTabs({ milestones, meId, initialTab }) {
  const { t } = useT();
  const groups = {
    mine: milestones.filter((m) => m.advisorId?._id === meId),
    unassigned: milestones.filter((m) => !m.advisorId),
    all: milestones,
  };
  const validTab = ["mine", "unassigned", "all"].includes(initialTab) ? initialTab : null;
  const [tab, setTab] = useState(validTab || (groups.mine.length ? "mine" : "unassigned"));

  return (
    <>
      <div className="mb-4 flex gap-1 overflow-x-auto">
        {Object.keys(groups).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={cn(
              "flex shrink-0 items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold transition",
              tab === key ? "bg-ink text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
            )}
          >
            {t(`advisor.queue.${key}`)}
            <span className={cn("rounded-full px-1.5 text-xs", tab === key ? "bg-white/20" : "bg-slate-100")}>{groups[key].length}</span>
          </button>
        ))}
      </div>
      <VisitList milestones={groups[tab]} emptyTitle={t("advisor.queue.emptyTitle")} emptyText={t("advisor.queue.emptyText")} />
    </>
  );
}
