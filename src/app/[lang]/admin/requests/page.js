import { requirePageUser } from "@/lib/auth";
import { getDictionary } from "@/lib/dictionaries";
import { createT } from "@/lib/i18n";
import { listPeopleByRole, listProjectRequests } from "@/lib/data";
import { getSettings, phasesFor } from "@/lib/settings";
import { PageHeader } from "@/components/ui";
import RequestsClient from "./RequestsClient";

export async function generateMetadata({ params }) {
  const { lang } = await params;
  return { title: createT(await getDictionary(lang))("admin.requests.title") };
}

export default async function AdminRequestsPage({ params, searchParams }) {
  const { lang } = await params;
  const query = await searchParams;
  const user = await requirePageUser(lang, ["ADMIN"]);
  const t = createT(await getDictionary(lang));
  const [requests, people, settings] = await Promise.all([listProjectRequests(user), listPeopleByRole(), getSettings()]);
  const initialTab = ["PENDING", "APPROVED", "DECLINED", "ALL"].includes(query.tab) ? query.tab : "PENDING";
  // ?open=<id> reopens "Create project" for a request, e.g. after adding its workshop as a contractor.
  const openId = typeof query.open === "string" ? query.open : null;

  return (
    <>
      <PageHeader title={t("admin.requests.title")} subtitle={t("admin.requests.subtitle")} />
      <RequestsClient
        key={`${initialTab}:${openId || ""}`}
        requests={requests}
        people={people}
        feePercent={settings.advisoryFeePercent}
        defaultPhases={phasesFor(settings, lang)}
        initialTab={initialTab}
        openId={openId}
      />
    </>
  );
}
