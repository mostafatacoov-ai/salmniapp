"use client";

import { useState } from "react";
import { FileCheck2 } from "lucide-react";
import { useT } from "./TranslationProvider";
import { ReportView } from "./ReportView";
import { Card, EmptyState, Select, cn } from "./ui";

// Filterable list of inspection reports (by project and result).
export default function ReportsList({ reports, emptyText, projectBaseHref }) {
  const { t } = useT();
  const [project, setProject] = useState("");
  const [result, setResult] = useState("ALL");

  const projects = [...new Map(reports.filter((r) => r.projectId).map((r) => [r.projectId._id, r.projectId.title])).entries()];
  const filtered = reports.filter((r) => (!project || r.projectId?._id === project) && (result === "ALL" || r.status === result));

  if (!reports.length) {
    return (
      <Card>
        <EmptyState icon={FileCheck2} title={t("reports.emptyTitle")} text={emptyText} />
      </Card>
    );
  }

  return (
    <>
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1">
          {["ALL", "APPROVED", "REJECTED"].map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setResult(key)}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-sm font-semibold transition",
                result === key ? "bg-ink text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
              )}
            >
              {key === "ALL" ? t("common.all") : t(`status.report.${key}`)}
            </button>
          ))}
        </div>
        {projects.length > 1 && (
          <Select value={project} onChange={(e) => setProject(e.target.value)} className="sm:w-64">
            <option value="">{t("reports.allProjects")}</option>
            {projects.map(([id, title]) => (
              <option key={id} value={id}>
                {title}
              </option>
            ))}
          </Select>
        )}
      </div>
      {filtered.length ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {filtered.map((r) => (
            <ReportView key={r._id} report={r} showPhase projectBaseHref={projectBaseHref} />
          ))}
        </div>
      ) : (
        <Card>
          <EmptyState icon={FileCheck2} title={t("common.noResults")} />
        </Card>
      )}
    </>
  );
}
