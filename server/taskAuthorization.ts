export type TaskForAuthorization = {
  staffId?: unknown;
  staffName?: unknown;
};

export type SessionForAuthorization = {
  id?: unknown;
  openId?: unknown;
  name?: unknown;
};

export type ProfileForAuthorization = {
  id?: unknown;
  userId?: unknown;
  personId?: unknown;
  personName?: unknown;
  accessCode?: unknown;
};

function normalize(value: unknown): string {
  return String(value ?? "").trim().toLowerCase();
}

/**
 * Tasks imported from CSV or created in the portal historically stored
 * different staff identifiers. Accept every stable identifier belonging to
 * the authenticated staff profile, then use the same legacy name fallback as
 * listTasks for older imported assignments.
 */
export function isTaskAssignedToStaff(
  task: TaskForAuthorization,
  session: SessionForAuthorization,
  profile?: ProfileForAuthorization | null,
): boolean {
  const storedStaffId = normalize(task.staffId);
  const candidateIds = [
    session.id,
    session.openId,
    profile?.userId,
    profile?.id,
    profile?.personId,
    profile?.accessCode,
  ].map(normalize).filter(Boolean);

  if (storedStaffId && candidateIds.includes(storedStaffId)) return true;

  const storedName = normalize(task.staffName);
  const candidateNames = [profile?.personName, session.name].map(normalize).filter(Boolean);
  if (!storedName || candidateNames.length === 0) return false;

  return candidateNames.some((candidate) =>
    candidate === storedName || candidate.includes(storedName) || storedName.includes(candidate),
  );
}
