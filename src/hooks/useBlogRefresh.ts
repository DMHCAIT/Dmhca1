import { useEffect } from "react";
import { useRouter } from "@tanstack/react-router";

export function useBlogRefresh() {
  const router = useRouter();

  useEffect(() => {
    let refreshing = false;
    const refresh = () => {
      if (document.visibilityState !== "visible" || refreshing) return;
      refreshing = true;
      void router
        .invalidate({ filter: (match) => match.routeId.startsWith("/blog/") })
        .catch((error: unknown) => console.error("Could not refresh blog content:", error))
        .finally(() => {
          refreshing = false;
        });
    };
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [router]);
}
