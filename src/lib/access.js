import "server-only";
import { sameId } from "./serialize";

// Admins and advisors (Salimni staff) can see every project.
// Clients see their own projects; contractors see the projects they are assigned to.
export function projectScope(user) {
  switch (user.role) {
    case "ADMIN":
    case "ADVISOR":
      return {};
    case "CLIENT":
      return { clientId: user._id };
    case "CONTRACTOR":
      return { contractorId: user._id };
    default:
      return { _id: null };
  }
}

export function canReadProject(user, project) {
  if (!user || !project) return false;
  if (user.role === "ADMIN" || user.role === "ADVISOR") return true;
  if (user.role === "CLIENT") return sameId(project.clientId, user._id);
  if (user.role === "CONTRACTOR") return sameId(project.contractorId, user._id);
  return false;
}
