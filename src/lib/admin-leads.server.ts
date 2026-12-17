import type { SupabaseClient } from "@supabase/supabase-js";
import { COSMETOLOGY_LEAD_SOURCE, type LandingLead } from "./landing-leads.ts";

export async function loadCosmetologyLeads(
  db: SupabaseClient,
  range: { start?: string; end?: string },
) {
  const leads: LandingLead[] = [];
  let total: number;
  do {
    let query = db
      .from("contact_messages")
      .select("*", { count: "exact" })
      .eq("lead_source", COSMETOLOGY_LEAD_SOURCE)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(leads.length, leads.length + 499);
    if (range.start) query = query.gte("created_at", range.start);
    if (range.end) query = query.lt("created_at", range.end);
    const { data: rows, error, count } = await query;
    if (error || count === null || !rows) {
      console.error("[Admin leads] Query failed:", error);
      throw new Error("Unable to load leads. Check that migration 033 has been applied.");
    }
    total = count;
    if (!rows.length && leads.length < total) {
      throw new Error("Unable to load all leads. Please try again.");
    }
    leads.push(...(rows as LandingLead[]));
  } while (leads.length < total);
  return leads;
}
