import { createClient } from "@supabase/supabase-js";
import type { AdminRole } from "./admin-role";

export async function getAdminIdentity(accessToken: string) {
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    throw new Error("Admin access is not configured on the server.");
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey);
  const authClient = createClient(supabaseUrl, anonKey);
  const { data: authData, error: authError } = await authClient.auth.getUser(accessToken);
  if (authError || !authData.user?.email || !authData.user.email_confirmed_at) {
    throw new Error("Your admin session has expired. Please sign in again.");
  }

  const { data: admins, error: adminError } = await adminClient
    .from("admin_users")
    .select("email, role");

  if (adminError) {
    console.error("[Admin access] Admin role lookup failed.", adminError);
    throw new Error("We couldn't verify admin access. Please try again.");
  }
  const email = authData.user.email.toLowerCase();
  const admin = admins?.find((entry) => entry.email?.toLowerCase() === email);
  let role: AdminRole;
  if (admin?.role === "admin" || admin?.role === "moderator") {
    role = "full";
  } else if (admin?.role === "content") {
    role = "content";
  } else {
    throw new Error("You don't have permission to perform this admin operation.");
  }
  return { adminClient, role };
}

export async function getAdminClient(accessToken: string) {
  const { adminClient, role } = await getAdminIdentity(accessToken);
  if (role !== "full") {
    throw new Error("You don't have permission to perform this admin operation.");
  }
  return adminClient;
}
