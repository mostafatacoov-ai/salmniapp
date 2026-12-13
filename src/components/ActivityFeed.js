"use client";

import {
  Ban,
  BadgeCheck,
  CalendarClock,
  CheckCircle2,
  FilePlus2,
  FileText,
  Hourglass,
  PartyPopper,
  RotateCcw,
  Wallet,
  XCircle,
} from "lucide-react";
import { useT } from "./TranslationProvider";
import { formatDateTime } from "@/lib/format";
import { cn } from "./ui";

const ICONS = {
  PROJECT_CREATED: [FilePlus2, "bg-primary-50 text-primary"],
  FEE_PAID: [Wallet, "bg-emerald-50 text-emerald-600"],
  PAYMENT_NOTICE: [Wallet, "bg-sky-50 text-sky-600"],
  CONTRACT_UPLOADED: [FileText, "bg-slate-100 text-slate-600"],
  INSPECTION_REQUESTED: [Hourglass, "bg-amber-50 text-amber-600"],
  REINSPECTION_REQUESTED: [RotateCcw, "bg-amber-50 text-amber-600"],
  INSPECTION_SCHEDULED: [CalendarClock, "bg-violet-50 text-violet-600"],
  INSPECTION_APPROVED: [CheckCircle2, "bg-emerald-50 text-emerald-600"],
  INSPECTION_REJECTED: [XCircle, "bg-red-50 text-red-600"],
  PROJECT_COMPLETED: [PartyPopper, "bg-emerald-50 text-emerald-600"],
  PROJECT_CANCELLED: [Ban, "bg-slate-100 text-slate-500"],
};

export function ActivityFeed({ items }) {
  const { t, lang } = useT();
  if (!items.length) return <p className="px-5 py-8 text-center text-sm text-slate-500">{t("activity.empty")}</p>;

  return (
    <ul className="divide-y divide-slate-100">
      {items.map((item) => {
        const [Icon, tone] = ICONS[item.type] || [BadgeCheck, "bg-slate-100 text-slate-500"];
        return (
          <li key={item._id} className="flex gap-3 px-5 py-3.5">
            <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", tone)}>
              <Icon className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="text-sm text-slate-700">
                {t(`activity.${item.type}`, {
                  project: item.meta?.project || "—",
                  milestone: item.meta?.milestone || "—",
                  actor: item.meta?.actor || "—",
                })}
              </p>
              <p className="mt-0.5 text-xs text-slate-400">{formatDateTime(item.createdAt, lang)}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
