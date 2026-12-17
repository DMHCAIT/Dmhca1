import { supabaseClient } from "./supabase";

export async function getAdminAccessToken() {
  const { data, error } = await supabaseClient.auth.getSession();
  if (error) throw error;
  const token = data.session?.access_token;
  if (!token) throw new Error("Your admin session has expired. Please sign in again.");
  return token;
}
