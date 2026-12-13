"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, KeyRound, Pencil, Plus, Search, Trash2, Users } from "lucide-react";
import { useT } from "@/components/TranslationProvider";
import { useToast } from "@/components/Toast";
import { ConfirmModal, Modal } from "@/components/Modal";
import { RoleBadge } from "@/components/StatusBadges";
import { useAction } from "@/components/useAction";
import { Avatar, Badge, Button, Card, EmptyState, Field, Input, Select, cn } from "@/components/ui";
import { api } from "@/lib/api-client";
import { NEW_CLIENT_DAYS, ROLES } from "@/lib/constants";
import { formatDate } from "@/lib/format";

const TABS = ["ALL", ...ROLES];

function randomPassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

function UserModal({ user, defaultRole, prefill, isSelf, onClose, onCreated }) {
  const { t } = useT();
  const toast = useToast();
  const { busy, run } = useAction();
  const [copied, setCopied] = useState(false);
  const [form, setForm] = useState({
    name: user?.name || prefill?.name || "",
    email: user?.email || "",
    phone: user?.phone || prefill?.phone || "",
    company: user?.company || prefill?.company || "",
    role: user?.role || defaultRole || "CLIENT",
    password: "",
    isActive: user?.isActive ?? true,
  });
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const body = { ...form };
    if (user && !body.password) delete body.password;
    const ok = await run(
      "save",
      () => (user ? api(`/users/${user._id}`, { method: "PATCH", body }) : api("/users", { method: "POST", body })),
      user ? t("common.saved") : t("admin.users.created")
    );
    if (ok) (user ? onClose : onCreated || onClose)();
  };

  const copyPassword = async () => {
    if (!form.password) return;
    try {
      await navigator.clipboard.writeText(form.password);
      setCopied(true);
      toast.success(t("common.copied"));
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable in non-secure context
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={user ? t("admin.users.edit") : t("admin.users.add")}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form="user-form" loading={busy === "save"}>
            {t("common.save")}
          </Button>
        </>
      }
    >
      <form id="user-form" onSubmit={submit} className="space-y-4">
        <Field label={t("fields.fullName")} htmlFor="u-name">
          <Input id="u-name" required minLength={2} maxLength={120} value={form.name} onChange={set("name")} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("fields.email")} htmlFor="u-email">
            <Input id="u-email" type="email" required dir="ltr" value={form.email} onChange={set("email")} />
          </Field>
          <Field label={t("fields.phone")} htmlFor="u-phone">
            <Input id="u-phone" type="tel" dir="ltr" value={form.phone} onChange={set("phone")} />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("fields.role")} htmlFor="u-role">
            <Select id="u-role" value={form.role} onChange={set("role")} disabled={isSelf}>
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {t(`roles.${r}`)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t("fields.company")} htmlFor="u-company">
            <Input id="u-company" value={form.company} onChange={set("company")} />
          </Field>
        </div>
        <Field
          label={user ? t("admin.users.newPassword") : t("fields.password")}
          hint={user ? t("admin.users.newPasswordHint") : t("admin.users.passwordHint")}
          htmlFor="u-pass"
        >
          <div className="flex gap-2">
            <Input id="u-pass" dir="ltr" required={!user} minLength={8} value={form.password} onChange={set("password")} className="font-mono" />
            <Button
              variant="secondary"
              onClick={() => setForm({ ...form, password: randomPassword() })}
              title={t("admin.users.generate")}
              aria-label={t("admin.users.generate")}
            >
              <KeyRound className="size-4" />
            </Button>
            {form.password && (
              <Button variant="secondary" onClick={copyPassword} title={t("common.copy")} aria-label={t("common.copy")}>
                {copied ? <Check className="size-4 text-emerald-600" /> : <Copy className="size-4" />}
              </Button>
            )}
          </div>
        </Field>
        {user && !isSelf && (
          <label className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 text-sm">
            <input type="checkbox" className="size-4 accent-primary" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
            <span>
              <span className="font-semibold text-slate-800">{t("admin.users.active")}</span>
              <span className="block text-xs text-slate-500">{t("admin.users.activeHint")}</span>
            </span>
          </label>
        )}
      </form>
    </Modal>
  );
}

export default function UsersClient({ users, meId, newRole, initialTab = "ALL", prefill, back }) {
  const { t, lang } = useT();
  const { busy, run } = useAction();
  const router = useRouter();
  const [tab, setTab] = useState(TABS.includes(initialTab) ? initialTab : "ALL");
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState(newRole ? { user: null, role: newRole, prefill } : null);
  const [newSince] = useState(() => Date.now() - NEW_CLIENT_DAYS * 24 * 60 * 60 * 1000);
  const [deleting, setDeleting] = useState(null);

  const counts = users.reduce((acc, u) => ({ ...acc, [u.role]: (acc[u.role] || 0) + 1 }), { ALL: users.length });
  const q = search.trim().toLowerCase();
  const filtered = users.filter(
    (u) => (tab === "ALL" || u.role === tab) && (!q || [u.name, u.email, u.phone, u.company].some((v) => v?.toLowerCase().includes(q)))
  );

  const remove = async () => {
    const ok = await run("delete", () => api(`/users/${deleting._id}`, { method: "DELETE" }), t("admin.users.deleted"));
    if (ok) setDeleting(null);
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
              {key === "ALL" ? t("common.all") : t(`roles.plural.${key}`)}
              <span className={cn("rounded-full px-1.5 text-xs", tab === key ? "bg-white/20" : "bg-slate-100")}>{counts[key] || 0}</span>
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <div className="relative flex-1 lg:w-72">
            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("admin.users.search")} className="ps-9" />
          </div>
          <Button onClick={() => setModal({ user: null, role: tab === "ALL" ? "CLIENT" : tab })} aria-label={t("admin.users.add")}>
            <Plus className="size-4" /> <span className="hidden sm:inline">{t("admin.users.add")}</span>
          </Button>
        </div>
      </div>

      <Card className="overflow-hidden">
        {filtered.length === 0 ? (
          <EmptyState icon={Users} title={t("common.noResults")} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3 text-start">{t("fields.name")}</th>
                  <th className="px-5 py-3 text-start">{t("fields.role")}</th>
                  <th className="hidden px-5 py-3 text-start md:table-cell">{t("fields.phone")}</th>
                  <th className="hidden px-5 py-3 text-start lg:table-cell">{t("admin.users.lastLogin")}</th>
                  <th className="px-5 py-3 text-end">{t("common.actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((u) => (
                  <tr key={u._id} className={cn("transition hover:bg-slate-50", !u.isActive && "opacity-60")}>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={u.name} />
                        <div className="min-w-0">
                          <p className="flex items-center gap-2 font-semibold text-slate-800">
                            <span className="truncate">{u.name}</span>
                            {u._id === meId && <Badge tone="teal">{t("admin.users.you")}</Badge>}
                            {u.role === "CLIENT" && new Date(u.createdAt).getTime() > newSince && <Badge tone="amber">{t("admin.users.new")}</Badge>}
                            {!u.isActive && <Badge tone="gray">{t("admin.users.disabled")}</Badge>}
                          </p>
                          <p className="truncate text-xs text-slate-500" dir="ltr">
                            {u.email}
                          </p>
                          {u.company && <p className="truncate text-xs text-slate-400">{u.company}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <RoleBadge role={u.role} />
                    </td>
                    <td className="hidden px-5 py-3 text-slate-600 md:table-cell" dir="ltr">
                      {u.phone || "—"}
                    </td>
                    <td className="hidden px-5 py-3 text-slate-500 lg:table-cell">{u.lastLoginAt ? formatDate(u.lastLoginAt, lang) : t("admin.users.never")}</td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-1">
                        <Button size="sm" variant="ghost" onClick={() => setModal({ user: u })} aria-label={t("common.edit")}>
                          <Pencil className="size-4" />
                        </Button>
                        {u._id !== meId && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-red-600 hover:bg-red-50 hover:text-red-700"
                            onClick={() => setDeleting(u)}
                            aria-label={t("common.delete")}
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {modal && (
        <UserModal
          key={modal.user?._id || "new"}
          user={modal.user}
          defaultRole={modal.role}
          prefill={modal.prefill}
          isSelf={modal.user?._id === meId}
          onClose={() => setModal(null)}
          onCreated={back ? () => router.push(back) : () => setModal(null)}
        />
      )}

      <ConfirmModal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={remove}
        loading={busy === "delete"}
        title={t("admin.users.deleteTitle")}
        text={t("admin.users.deleteText", { name: deleting?.name || "" })}
        confirmLabel={t("common.delete")}
        cancelLabel={t("common.cancel")}
      />
    </>
  );
}
