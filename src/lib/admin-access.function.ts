import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const verifyAdminAccess = createServerFn({ method: "POST" })
  .validator(z.object({ accessToken: z.string().min(1) }))
  .handler(async ({ data }) => {
    const { getAdminIdentity } = await import("./admin-client.server");
    const { role } = await getAdminIdentity(data.accessToken);
    return { role };
  });
