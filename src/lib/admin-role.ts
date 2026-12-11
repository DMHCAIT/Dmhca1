export type AdminRole = "full" | "content";

export function canAccessAdminPath(role: AdminRole, pathname: string): boolean {
  if (role === "full") return true;
  return pathname === "/admin/courses" || pathname === "/admin/blogs";
}
