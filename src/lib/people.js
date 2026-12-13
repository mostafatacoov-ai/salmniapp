import "server-only";
import { ApiError } from "./api";
import User from "./models/User";

// Makes sure an id points to an active user with the expected role (e.g. the chosen contractor is a contractor).
export async function assertPersonRole(id, role) {
  if (!id) return;
  const user = await User.findById(id).select("role isActive").lean();
  if (!user || user.role !== role || !user.isActive) {
    throw new ApiError(400, "INVALID_PERSON", `The selected ${role.toLowerCase()} is not valid`);
  }
}

export function feeFor(value, percent) {
  return Math.round(((Number(value) || 0) * (Number(percent) || 0)) / 100 * 100) / 100;
}
