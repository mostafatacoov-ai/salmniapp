"use client";

import { AlertTriangle, CheckCircle2, CircleDashed, Clock, Hourglass, XCircle } from "lucide-react";
import { useT } from "./TranslationProvider";
import { Badge } from "./ui";

const MILESTONE = {
  PENDING: { tone: "gray", icon: CircleDashed },
  READY_FOR_INSPECTION: { tone: "amber", icon: Hourglass },
  FIX_REQUIRED: { tone: "red", icon: AlertTriangle },
  APPROVED: { tone: "green", icon: CheckCircle2 },
};

const PROJECT = {
  PENDING_FEE: "amber",
  IN_PROGRESS: "blue",
  COMPLETED: "green",
  CANCELLED: "gray",
};

const ROLE = { ADMIN: "violet", CLIENT: "blue", CONTRACTOR: "amber", ADVISOR: "teal" };

export function MilestoneStatus({ status }) {
  const { t } = useT();
  const cfg = MILESTONE[status] || MILESTONE.PENDING;
  const Icon = cfg.icon;
  return (
    <Badge tone={cfg.tone}>
      <Icon className="size-3.5" />
      {t(`status.milestone.${status}`)}
    </Badge>
  );
}

export function ProjectStatus({ status }) {
  const { t } = useT();
  return <Badge tone={PROJECT[status] || "gray"}>{t(`status.project.${status}`)}</Badge>;
}

export function ReportStatus({ status }) {
  const { t } = useT();
  return (
    <Badge tone={status === "APPROVED" ? "green" : "red"}>
      {status === "APPROVED" ? <CheckCircle2 className="size-3.5" /> : <XCircle className="size-3.5" />}
      {t(`status.report.${status}`)}
    </Badge>
  );
}

export function RoleBadge({ role }) {
  const { t } = useT();
  return <Badge tone={ROLE[role] || "gray"}>{t(`roles.${role}`)}</Badge>;
}

export function FeeBadge({ project }) {
  const { t } = useT();
  if (project.advisoryFeePaid) {
    return (
      <Badge tone="green">
        <CheckCircle2 className="size-3.5" /> {t("fee.paid")}
      </Badge>
    );
  }
  if (project.paymentNotifiedAt) {
    return (
      <Badge tone="blue">
        <Clock className="size-3.5" /> {t("fee.awaitingConfirmation")}
      </Badge>
    );
  }
  return (
    <Badge tone="amber">
      <AlertTriangle className="size-3.5" /> {t("fee.unpaid")}
    </Badge>
  );
}
