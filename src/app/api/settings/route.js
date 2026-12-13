import { json, readJson, requireApiUser, route } from "@/lib/api";
import { settingsSchema } from "@/lib/validation";
import { getSettings } from "@/lib/settings";
import { toPlain } from "@/lib/serialize";
import Setting from "@/lib/models/Setting";

function cleanSettings(doc) {
  const plain = toPlain(doc);
  delete plain.__v;
  return plain;
}

export const GET = route(async () => {
  const user = await requireApiUser();
  const settings = cleanSettings(await getSettings());
  if (user.role === "ADMIN") return json({ settings });
  return json({
    settings: {
      advisoryFeePercent: settings.advisoryFeePercent,
      supportEmail: settings.supportEmail,
      supportPhone: settings.supportPhone,
      paymentInstructions: settings.paymentInstructions,
    },
  });
});

export const PATCH = route(async (request) => {
  await requireApiUser("ADMIN");
  const data = settingsSchema.parse(await readJson(request));
  const current = await getSettings(); // make sure the document exists
  const patch = Object.fromEntries(Object.entries(data).filter(([, v]) => v !== undefined));
  if (!Object.keys(patch).length) return json({ settings: cleanSettings(current) });
  const updated = await Setting.findOneAndUpdate(
    { key: "platform" },
    { $set: patch },
    { returnDocument: "after", lean: true }
  );
  return json({ settings: cleanSettings(updated) });
});
