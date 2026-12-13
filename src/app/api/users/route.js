import { ApiError, json, readJson, requireApiUser, route } from "@/lib/api";
import { userCreateSchema } from "@/lib/validation";
import { hashPassword } from "@/lib/auth";
import { listUsers } from "@/lib/data";
import { ROLES } from "@/lib/constants";
import User from "@/lib/models/User";

export const GET = route(async (request) => {
  await requireApiUser("ADMIN");
  const role = request.nextUrl.searchParams.get("role");
  return json({ users: await listUsers({ role: ROLES.includes(role) ? role : undefined }) });
});

export const POST = route(async (request) => {
  await requireApiUser("ADMIN");
  const data = userCreateSchema.parse(await readJson(request));
  if (await User.exists({ email: data.email })) {
    throw new ApiError(409, "EMAIL_TAKEN", "An account with this email already exists");
  }
  const { password, ...rest } = data;
  const user = await User.create({ ...rest, passwordHash: await hashPassword(password) });
  return json({ user: user.toJSON() }, { status: 201 });
});
