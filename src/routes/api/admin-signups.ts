import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const getAdminSignups = createServerFn({ method: "POST" })
  .validator(z.object({ accessToken: z.string().min(1) }))
  .handler(async ({ data }) => {
    const { getAdminClient } = await import("@/lib/admin-client.server");
    const db = await getAdminClient(data.accessToken);
    const { listSignupAccounts } = await import("@/lib/admin-signups.server");
    try {
      return await listSignupAccounts(db);
    } catch (error) {
      console.error("[Admin signups] Failed to load accounts:", error);
      throw new Error("Couldn't load signups. Please try again.");
    }
  });
