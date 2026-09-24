export function hasOwnerLikeAdminScope(isOwner: boolean, isSuperAdmin: boolean): boolean {
  return isOwner || isSuperAdmin;
}
