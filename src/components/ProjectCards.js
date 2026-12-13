"use client";

import Link from "next/link";
import { ArrowRight, CalendarDays, Download, ExternalLink, FileText, HardHat, MapPin, ShieldCheck, UserRound } from "lucide-react";
import { useT } from "./TranslationProvider";
import { FeeBadge, MilestoneStatus, ProjectStatus } from "./StatusBadges";
import { fileUrl } from "./Photos";
import { formatDate, formatMoney } from "@/lib/format";
import { Card, InfoRow, Progress } from "./ui";

function Party({ icon: Icon, label, person }) {
  const { t } = useT();
  return (
    <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-3">
      <Icon className="mt-0.5 size-4 shrink-0 text-slate-400" />
      <div className="min-w-0 text-sm">
        <p className="text-xs text-slate-500">{label}</p>
        {person ? (
          <>
            <p className="truncate font-semibold text-slate-800">{person.name}</p>
            {person.company && <p className="truncate text-xs text-slate-500">{person.company}</p>}
            {person.phone && (
              <a href={`tel:${person.phone}`} className="text-xs text-primary hover:underline" dir="ltr">
                {person.phone}
              </a>
            )}
          </>
        ) : (
          <p className="text-slate-400">{t("common.notAssigned")}</p>
        )}
      </div>
    </div>
  );
}

// Overview of one project: parties, money, dates, contract and progress.
export function ProjectSummary({ project, showParties = true }) {
  const { t, lang } = useT();
  const p = project.progress || { total: 0, approved: 0 };

  return (
    <Card className="overflow-hidden">
      <div className="bg-brand-gradient px-5 py-5 text-white sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-xl font-extrabold sm:text-2xl">{project.title}</h2>
            {(project.location || project.address) && (
              <p className="mt-1 flex items-center gap-1.5 text-sm text-white/80">
                <MapPin className="size-4 shrink-0" />
                {[project.location, project.address].filter(Boolean).join(" — ")}
              </p>
            )}
          </div>
          <span className="rounded-full bg-white px-0.5 py-0.5">
            <ProjectStatus status={project.status} />
          </span>
        </div>
        <div className="mt-4">
          <div className="mb-1.5 flex justify-between text-sm text-white/85">
            <span>{t("project.progress")}</span>
            <span className="font-bold text-white">{t("project.phasesDone", { done: p.approved, total: p.total })}</span>
          </div>
          <Progress value={p.approved} total={p.total} className="bg-white/25 [&>div]:bg-accent" />
        </div>
      </div>

      <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-2">
        <div>
          {project.description && <p className="mb-4 whitespace-pre-wrap text-sm leading-relaxed text-slate-600">{project.description}</p>}
          <dl className="divide-y divide-slate-100">
            <InfoRow label={t("project.contractValue")}>{formatMoney(project.totalContractValue, lang)}</InfoRow>
            <InfoRow label={t("project.advisoryFee", { percent: project.advisoryFeePercent })}>
              <span className="flex flex-wrap items-center justify-end gap-2">
                {formatMoney(project.advisoryFee, lang)} <FeeBadge project={project} />
              </span>
            </InfoRow>
            {project.startDate && <InfoRow label={t("project.startDate")}>{formatDate(project.startDate, lang)}</InfoRow>}
            {project.expectedEndDate && <InfoRow label={t("project.expectedEnd")}>{formatDate(project.expectedEndDate, lang)}</InfoRow>}
            {project.completedAt && <InfoRow label={t("project.completedOn")}>{formatDate(project.completedAt, lang)}</InfoRow>}
          </dl>
          {project.contract?.fileId ? (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-slate-200 p-3 text-sm">
              <a
                href={fileUrl(project.contract.fileId)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-w-0 flex-1 items-center gap-3 text-slate-700 transition hover:text-primary"
              >
                <FileText className="size-5 shrink-0 text-primary" />
                <span className="min-w-0 flex-1 truncate font-semibold">{project.contract.name || t("project.contract")}</span>
                <ExternalLink className="size-4 shrink-0 text-slate-400" aria-label={t("common.view")} />
              </a>
              <a
                href={fileUrl(project.contract.fileId, true)}
                className="rounded-lg p-1.5 text-slate-500 transition hover:bg-primary-50 hover:text-primary"
                aria-label={t("common.download")}
                title={t("common.download")}
              >
                <Download className="size-4" />
              </a>
            </div>
          ) : (
            <p className="mt-4 flex items-center gap-2 text-sm text-slate-400">
              <FileText className="size-4" /> {t("project.noContract")}
            </p>
          )}
        </div>
        {showParties && (
          <div className="grid content-start gap-3">
            <Party icon={UserRound} label={t("roles.CLIENT")} person={project.clientId} />
            <Party icon={HardHat} label={t("roles.CONTRACTOR")} person={project.contractorId} />
            <Party icon={ShieldCheck} label={t("project.leadAdvisor")} person={project.advisorId} />
          </div>
        )}
      </div>
    </Card>
  );
}

// Compact card used in project lists.
export function ProjectListCard({ project, href }) {
  const { t, lang } = useT();
  const p = project.progress || { total: 0, approved: 0 };
  return (
    <Link href={href} className="card group flex flex-col p-5 transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-lg font-bold text-ink group-hover:text-primary">{project.title}</h3>
          {project.location && (
            <p className="mt-0.5 flex items-center gap-1 text-sm text-slate-500">
              <MapPin className="size-3.5" /> {project.location}
            </p>
          )}
        </div>
        <ProjectStatus status={project.status} />
      </div>

      <div className="mt-4 space-y-1.5">
        <div className="flex justify-between text-xs text-slate-500">
          <span>{t("project.progress")}</span>
          <span className="font-semibold text-slate-700">{t("project.phasesDone", { done: p.approved, total: p.total })}</span>
        </div>
        <Progress value={p.approved} total={p.total} />
      </div>

      {p.current && (
        <div className="mt-4 flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2">
          <div className="min-w-0">
            <p className="text-xs text-slate-500">{t("project.currentPhase")}</p>
            <p className="truncate text-sm font-semibold text-slate-800">{p.current.title}</p>
          </div>
          <MilestoneStatus status={p.current.status} notStarted={project.status !== "IN_PROGRESS"} />
        </div>
      )}

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-sm">
        <span className="flex items-center gap-1.5 text-slate-500">
          <CalendarDays className="size-4" />
          {formatDate(project.createdAt, lang)}
        </span>
        <span className="flex items-center gap-1 font-semibold text-primary">
          {t("common.open")} <ArrowRight className="size-4 transition group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" />
        </span>
      </div>
    </Link>
  );
}
