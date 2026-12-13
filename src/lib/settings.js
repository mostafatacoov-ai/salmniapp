import "server-only";
import Setting from "./models/Setting";
import { DEFAULT_CHECKLIST, DEFAULT_FEE_PERCENT, DEFAULT_PHASES } from "./constants";
import { toPlain } from "./serialize";

export async function getSettings() {
  const doc = await Setting.findOneAndUpdate(
    { key: "platform" },
    { $setOnInsert: { key: "platform", advisoryFeePercent: DEFAULT_FEE_PERCENT } },
    { upsert: true, returnDocument: "after", lean: true }
  );
  return toPlain(doc);
}

export function phasesFor(settings, lang) {
  return settings?.defaultPhases?.length ? settings.defaultPhases : DEFAULT_PHASES[lang] || DEFAULT_PHASES.en;
}

export function checklistFor(settings, lang) {
  return settings?.checklistItems?.length ? settings.checklistItems : DEFAULT_CHECKLIST[lang] || DEFAULT_CHECKLIST.en;
}
