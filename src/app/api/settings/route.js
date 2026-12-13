import { json, readJson, requireApiUser, route } from "@/lib/api";
import { settingsSchema } from "@/lib/validation";
import { getSettings } from "@/lib/settings";
import Setting from "@/lib/models/Setting";

export const GET = route(async () => {
  await requireApiUser();
  return json({ settings: await getSettings() });
});

export const PATCH = route(async (request) => {
  await requireApiUser("ADMIN");
  const data = settingsSchema.parse(await readJson(request));
  await getSettings(); // make sure the document exists
  const updated = await Setting.findOneAndUpdate({ key: "platform" }, { $set: Object.fromEntries(Object.entries(data).filter(([, v]) => v !== undefined)) }, { returnDocument: "after", lean: true });
  return json({ settings: updated });
});
