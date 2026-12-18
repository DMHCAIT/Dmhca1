import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { ContactMessage } from "./supabase";

const access = z.object({ accessToken: z.string().min(1) });
const status = z.enum(["new", "reviewed", "responded"]);
const cursor = z.object({
  id: z.string().uuid(),
  createdAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})?$/)
    .nullable(),
});
const messagesPageSize = 25;

export const getAdminMessages = createServerFn({ method: "POST" })
  .validator(access.extend({ status: status.optional(), cursor: cursor.optional() }))
  .handler(async ({ data }) => {
    const { getAdminClient } = await import("./admin-client.server");
    const db = await getAdminClient(data.accessToken);
    let query = db
      .from("contact_messages")
      .select("*")
      .order("created_at", { ascending: false, nullsFirst: false })
      .order("id", { ascending: false })
      .limit(messagesPageSize + 1);
    if (data.status) query = query.eq("status", data.status);
    if (data.cursor) {
      const { createdAt, id } = data.cursor;
      query =
        createdAt === null
          ? query.is("created_at", null).lt("id", id)
          : query.or(
              `created_at.lt.${createdAt},and(created_at.eq.${createdAt},id.lt.${id}),created_at.is.null`,
            );
    }
    const { data: messages, error } = await query;
    if (error || !messages) {
      console.error("[Admin messages] Query failed:", error);
      throw new Error("Unable to load contact messages.");
    }
    const page = messages as ContactMessage[];
    const items = page.slice(0, messagesPageSize);
    const last = items[items.length - 1];
    return {
      items,
      nextCursor:
        page.length > messagesPageSize && last ? { id: last.id, createdAt: last.created_at } : null,
    };
  });

export const updateAdminMessage = createServerFn({ method: "POST" })
  .validator(access.extend({ id: z.string().uuid(), status }))
  .handler(async ({ data }) => {
    const { getAdminClient } = await import("./admin-client.server");
    const db = await getAdminClient(data.accessToken);
    const { error } = await db
      .from("contact_messages")
      .update({ status: data.status, updated_at: new Date().toISOString() })
      .eq("id", data.id);
    if (error) {
      console.error("[Admin messages] Update failed:", error);
      throw new Error("Unable to update the message.");
    }
  });

export const deleteAdminMessage = createServerFn({ method: "POST" })
  .validator(access.extend({ id: z.string().uuid() }))
  .handler(async ({ data }) => {
    const { getAdminClient } = await import("./admin-client.server");
    const db = await getAdminClient(data.accessToken);
    const { error } = await db.from("contact_messages").delete().eq("id", data.id);
    if (error) {
      console.error("[Admin messages] Delete failed:", error);
      throw new Error("Unable to delete the message.");
    }
  });

export const getAdminMessageCounts = createServerFn({ method: "POST" })
  .validator(access)
  .handler(async ({ data }) => {
    const { getAdminClient } = await import("./admin-client.server");
    const db = await getAdminClient(data.accessToken);
    const [all, pending] = await Promise.all([
      db.from("contact_messages").select("id", { count: "exact", head: true }),
      db.from("contact_messages").select("id", { count: "exact", head: true }).eq("status", "new"),
    ]);
    if (all.error || pending.error) {
      console.error("[Admin messages] Count failed:", all.error || pending.error);
      throw new Error("Unable to load contact message counts.");
    }
    return { total: all.count ?? 0, pending: pending.count ?? 0 };
  });

export const getCosmetologyLeads = createServerFn({ method: "POST" })
  .validator(
    access
      .extend({ start: z.string().datetime().optional(), end: z.string().datetime().optional() })
      .refine((value) => !value.start || !value.end || value.start < value.end, {
        message: "Invalid date range.",
      }),
  )
  .handler(async ({ data }) => {
    const { getAdminClient } = await import("./admin-client.server");
    const db = await getAdminClient(data.accessToken);
    const { loadCosmetologyLeads } = await import("./admin-leads.server");
    return loadCosmetologyLeads(db, data);
  });
