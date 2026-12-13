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
  IN_PROGRESS: "teal",
  COMPLETED: "green",
  CANCELLED: "gray",
};

const ROLE = { ADMIN: "ink", CLIENT: "teal", CONTRACTOR: "amber", ADVISOR: "green" };

const REQUEST = {
  PENDING: { tone: "amber", icon: Hourglass },
  APPROVED: { tone: "green", icon: CheckCircle2 },
  DECLINED: { tone: "red", icon: XCircle },
};

export function RequestStatus({ status }) {
  const { t } = useT();
  const cfg = REQUEST[status] || REQUEST.PENDING;
  const Icon = cfg.icon;
  return (
    <Badge tone={cfg.tone}>
      <Icon className="size-3.5" />
      {t(`status.request.${status}`)}
    </Badge>
  );
}

// `notStarted`: a PENDING stage nobody is working on yet (a later stage, or the project isn't active).
export function MilestoneStatus({ status, notStarted }) {
  const { t } = useT();
  const idle = notStarted && status === "PENDING";
  const cfg = MILESTONE[status] || MILESTONE.PENDING;
  const Icon = idle ? Clock : cfg.icon;
  return (
    <Badge tone={cfg.tone}>
      <Icon className="size-3.5" />
      {t(idle ? "status.milestone.NOT_STARTED" : `status.milestone.${status}`)}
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
      <Badge tone="teal">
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
