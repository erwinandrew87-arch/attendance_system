export function isStaffPortalRoute(location: string): boolean {
  return location === "/staff" || location === "/mockup/staff";
}

export function isStaffSessionUser(user: { role?: string } | null | undefined): boolean {
  return user?.role === "user";
}
