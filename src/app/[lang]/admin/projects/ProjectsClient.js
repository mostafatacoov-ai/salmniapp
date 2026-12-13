"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Briefcase, MapPin, Plus, Search } from "lucide-react";
import { useT } from "@/components/TranslationProvider";
import { useToast } from "@/components/Toast";
import { Modal } from "@/components/Modal";
import { FeeBadge, ProjectStatus } from "@/components/StatusBadges";
import { Button, Card, EmptyState, Input, Progress, cn } from "@/components/ui";
import { api } from "@/lib/api-client";
import { errorMessage } from "@/lib/i18n";
import { formatMoney } from "@/lib/format";
import { ProjectFormFields, projectFormState, projectPayload, useProjectForm } from "./ProjectForm";

const TABS = ["ALL", "PENDING_FEE", "IN_PROGRESS", "COMPLETED", "CANCELLED", "NOTICES"];

export default function ProjectsClient({ projects, people, feePercent, defaultPhases, initialStatus, openNew }) {
  const { t, lang } = useT();
  const toast = useToast();
  const router = useRouter();
  const [tab, setTab] = useState(TABS.includes(initialStatus) ? initialStatus : "ALL");
  const [search, setSearch] = useState("");
  const [showNew, setShowNew] = useState(openNew);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useProjectForm(null, defaultPhases);

  const openNewModal = () => {
    setForm(projectFormState(null, defaultPhases));
    setShowNew(true);
  };

  const counts = useMemo(() => {
    const c = { ALL: projects.length, NOTICES: 0 };
    for (const p of projects) {
      c[p.status] = (c[p.status] || 0) + 1;
      if (!p.advisoryFeePaid && p.paymentNotifiedAt && p.status !== "CANCELLED") c.NOTICES += 1;
    }
    return c;
  }, [projects]);

  const filtered = projects.filter((p) => {
    if (tab === "NOTICES" && !(!p.advisoryFeePaid && p.paymentNotifiedAt && p.status !== "CANCELLED")) return false;
    if (!["ALL", "NOTICES"].includes(tab) && p.status !== tab) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return [p.title, p.location, p.clientId?.name, p.contractorId?.name].some((v) => v?.toLowerCase().includes(q));
  });

  const create = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { project } = await api("/projects", { method: "POST", body: projectPayload(form, { withPhases: true }) });
      toast.success(t("admin.projects.created"));
      router.push(`/${lang}/admin/projects/${project._id}`);
    } catch (err) {
      toast.error(errorMessage(err, t));
      setSaving(false);
    }
  };

  return (
    <>
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
          {TABS.map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={cn(
                "flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition",
                tab === key ? "bg-ink text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
              )}
            >
              {t(`admin.projects.tabs.${key}`)}
              <span className={cn("rounded-full px-1.5 text-xs", tab === key ? "bg-white/20" : "bg-slate-100")}>{counts[key] || 0}</span>
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <div className="relative flex-1 lg:w-72">
            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("admin.projects.search")} className="ps-9" />
          </div>
          <Button onClick={openNewModal} aria-label={t("admin.projects.new")}>
            <Plus className="size-4" /> <span className="hidden sm:inline">{t("admin.projects.new")}</span>
          </Button>
        </div>
      </div>

      <Card className="overflow-hidden">
        {filtered.length === 0 ? (
          <EmptyState
            icon={Briefcase}
            title={projects.length ? t("common.noResults") : t("admin.projects.emptyTitle")}
            text={projects.length ? null : t("admin.projects.emptyText")}
            action={!projects.length && <Button onClick={openNewModal}>{t("admin.projects.new")}</Button>}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3 text-start">{t("fields.project")}</th>
                  <th className="hidden px-5 py-3 text-start md:table-cell">{t("roles.CLIENT")}</th>
                  <th className="hidden px-5 py-3 text-start lg:table-cell">{t("roles.CONTRACTOR")}</th>
                  <th className="hidden px-5 py-3 text-start sm:table-cell">{t("project.progress")}</th>
                  <th className="hidden px-5 py-3 text-start xl:table-cell">{t("project.fee")}</th>
                  <th className="px-5 py-3 text-start">{t("common.status")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((p) => (
                  <tr
                    key={p._id}
                    className="group cursor-pointer transition hover:bg-primary-50/50"
                    onClick={() => {
                      if (window.getSelection()?.toString()) return;
                      router.push(`/${lang}/admin/projects/${p._id}`);
                    }}
                  >
                    <td className="px-5 py-3.5">
                      <Link href={`/${lang}/admin/projects/${p._id}`} className="font-semibold text-ink group-hover:text-primary" onClick={(e) => e.stopPropagation()}>
                        {p.title}
                      </Link>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                        {p.location && (
                          <>
                            <MapPin className="size-3" /> {p.location} ·{" "}
                          </>
                        )}
                        {formatMoney(p.totalContractValue, lang)}
                      </p>
                    </td>
                    <td className="hidden px-5 py-3.5 text-slate-700 md:table-cell">{p.clientId?.name || "—"}</td>
                    <td className="hidden px-5 py-3.5 lg:table-cell">
                      {p.contractorId?.name || <span className="text-amber-600">{t("common.notAssigned")}</span>}
                    </td>
                    <td className="hidden px-5 py-3.5 sm:table-cell">
                      <div className="w-32">
                        <Progress value={p.progress.approved} total={p.progress.total} />
                        <p className="mt-1 text-xs text-slate-500">{t("project.phasesDone", { done: p.progress.approved, total: p.progress.total })}</p>
                      </div>
                    </td>
                    <td className="hidden px-5 py-3.5 xl:table-cell">
                      <FeeBadge project={p} />
                    </td>
                    <td className="px-5 py-3.5">
                      <ProjectStatus status={p.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={showNew}
        onClose={() => setShowNew(false)}
        title={t("admin.projects.new")}
        subtitle={t("admin.projects.newSubtitle")}
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setShowNew(false)}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" form="new-project" loading={saving}>
              {t("admin.projects.create")}
            </Button>
          </>
        }
      >
        <form id="new-project" onSubmit={create}>
          <ProjectFormFields form={form} setForm={setForm} people={people} feePercent={feePercent} withPhases />
        </form>
      </Modal>
    </>
  );
}
