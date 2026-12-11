import { useEffect, useState } from "react";
import { supabaseClient } from "@/lib/supabase";
import { verifyAdminAccess } from "@/lib/admin-access.function";
import type { AdminRole } from "@/lib/admin-role";

async function verifySessionWithServer() {
  const { data: sessionData, error } = await supabaseClient.auth.getSession();
  if (error) throw error;
  const accessToken = sessionData.session?.access_token;
  if (!accessToken) return null;
  const { role } = await verifyAdminAccess({ data: { accessToken } });
  return role;
}

export function useAdminAuth() {
  const [role, setRole] = useState<AdminRole | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    let verification = 0;

    const checkAuth = async () => {
      const request = ++verification;
      try {
        const verifiedRole = await verifySessionWithServer();
        if (active && request === verification) setRole(verifiedRole);
      } catch (error) {
        console.error("Auth check failed:", error);
        if (active && request === verification) setRole(null);
      } finally {
        if (active && request === verification) setIsLoading(false);
      }
    };
    const { data } = supabaseClient.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      verification++;
      setRole(null);
      if (!session?.user || !session.access_token) {
        setIsLoading(false);
      } else {
        setIsLoading(true);
        setTimeout(() => {
          if (active) void checkAuth();
        }, 0);
      }
    });
    void checkAuth();

    const recheckWhenVisible = () => {
      if (document.visibilityState === "visible") void checkAuth();
    };
    document.addEventListener("visibilitychange", recheckWhenVisible);
    window.addEventListener("focus", recheckWhenVisible);

    return () => {
      active = false;
      data.subscription.unsubscribe();
      document.removeEventListener("visibilitychange", recheckWhenVisible);
      window.removeEventListener("focus", recheckWhenVisible);
    };
  }, []);

  return { role, isAuthed: role !== null, isLoading };
}

export async function logout() {
  await supabaseClient.auth.signOut();
}
