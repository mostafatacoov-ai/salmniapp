import "server-only";
import Activity from "./models/Activity";

export async function logActivity({ type, project, milestone, actor, detail }) {
  try {
    await Activity.create({
      type,
      projectId: project?._id,
      milestoneId: milestone?._id,
      actorId: actor?._id,
      meta: { project: project?.title, milestone: milestone?.title, actor: actor?.name, detail },
    });
  } catch (err) {
    // Activity is informational only; never fail the main action because of it.
    console.error("[activity]", err);
  }
}
