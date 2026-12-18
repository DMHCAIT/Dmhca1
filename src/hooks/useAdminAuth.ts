import { useEffect, useState } from "react";
import { supabaseClient } from "@/lib/supabase";
import { verifyAdminAccess } from "@/lib/admin-access.function";
import type { AdminRole } from "@/lib/admin-role";

async function verifySessionWithServer() {
  const { data: sessionData, error } = await supabaseClient.auth.getSession();
  if (error) throw error;
  const session = sessionData.session;
  const accessToken = session?.access_token;
  if (!accessToken || !session.user) return null;
  const { role } = await verifyAdminAccess({ data: { accessToken } });
  return { role, userId: session.user.id };
}

export function useAdminAuth() {
  const [role, setRole] = useState<AdminRole | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    let verification = 0;
    let verifiedUserId: string | null = null;

    const checkAuth = async () => {
      const request = ++verification;
      try {
        const verified = await verifySessionWithServer();
        if (active && request === verification) {
          verifiedUserId = verified?.userId ?? null;
          setRole(verified?.role ?? null);
        }
      } catch (error) {
        console.error("Auth check failed:", error);
        if (active && request === verification) {
          verifiedUserId = null;
          setRole(null);
        }
      } finally {
        if (active && request === verification) setIsLoading(false);
      }
    };
    const { data } = supabaseClient.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      const request = ++verification;
      if (!session?.user || !session.access_token) {
        verifiedUserId = null;
        setRole(null);
        setIsLoading(false);
      } else {
        if (session.user.id !== verifiedUserId) {
          verifiedUserId = null;
          setRole(null);
          setIsLoading(true);
        }
        setTimeout(() => {
          if (active && request === verification) void checkAuth();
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
