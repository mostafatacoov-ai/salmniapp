"use client";

import Link from "next/link";
import { ArrowLeft, ClipboardCheck, ListChecks, Wallet } from "lucide-react";
import { useT } from "./TranslationProvider";
import { ProjectSummary } from "./ProjectCards";
import { ProjectTimeline } from "./ProjectTimeline";
import { RequestInspectionButton } from "./RequestInspection";
import { Alert, Button, Card, CardHeader } from "./ui";

// Read-mostly project page for clients, contractors and advisors.
export function ProjectDetailView({ detail, role, backHref, backLabel }) {
  const { t, lang } = useT();
  const { project, milestones, reports } = detail;
  const active = project.status === "IN_PROGRESS";

  const actions = (m) => {
    if (role === "CONTRACTOR" && active && ["PENDING", "FIX_REQUIRED"].includes(m.status)) {
      return <RequestInspectionButton milestone={m} />;
    }
    if (role === "ADVISOR" && active && m.status === "READY_FOR_INSPECTION") {
      return (
        <Button size="sm" href={`/${lang}/advisor/inspections/${m._id}`}>
          <ClipboardCheck className="size-4" /> {t("advisor.startInspection")}
        </Button>
      );
    }
    return null;
  };

  return (
    <>
      <Link href={backHref} className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-primary">
        <ArrowLeft className="size-4 rtl:rotate-180" /> {backLabel}
      </Link>

      {project.status === "PENDING_FEE" && role === "CLIENT" && (
        <Alert tone="amber" icon={Wallet} title={t("client.feeDueTitle")} className="mb-4">
          <p>{project.paymentNotifiedAt ? t("client.feeNotified") : t("client.feeDueText")}</p>
          {!project.paymentNotifiedAt && (
            <Button href={`/${lang}/client/billing`} size="sm" variant="accent" className="mt-3">
              {t("client.goToBilling")}
            </Button>
          )}
        </Alert>
      )}
      {project.status === "PENDING_FEE" && role === "CONTRACTOR" && (
        <Alert tone="amber" icon={Wallet} title={t("contractor.notActiveTitle")} className="mb-4">
          {t("contractor.notActiveText")}
        </Alert>
      )}

      <div className="space-y-6">
        <ProjectSummary project={project} />
        <Card>
          <CardHeader title={t("project.phases")} subtitle={t(`project.phasesSubtitle.${role}`)} icon={ListChecks} />
          <div className="p-5">
            <ProjectTimeline milestones={milestones} reports={reports} actions={actions} projectStatus={project.status} />
          </div>
        </Card>
      </div>
    </>
  );
}
