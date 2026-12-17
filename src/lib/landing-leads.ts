import type { z } from "zod";
import type { ContactFormSchema } from "./api/enquiry-schema";
import type { ContactMessage } from "./supabase";

export const COSMETOLOGY_LEAD_SOURCE = "pg-diploma-cosmetology-aesthetic-medicine";

export interface LandingLead extends ContactMessage {
  landing_details: z.infer<typeof ContactFormSchema>["landing"] | null;
}

export type LeadDateFilter = "all" | "today" | "thisMonth" | "thisYear" | "month" | "range";

export function parseLeadDate(value: string) {
  const timestamp = /(?:z|[+-]\d{2}:?\d{2})$/i.test(value) ? value : `${value}Z`;
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) throw new Error("A lead has an invalid submission date.");
  return date;
}

export function getLeadDateRange(
  filter: LeadDateFilter,
  month: string,
  from: string,
  to: string,
  now = new Date(),
) {
  if (filter === "all") return {};
  let start: Date;
  let end: Date;
  if (filter === "today") {
    start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  } else if (filter === "thisMonth") {
    start = new Date(now.getFullYear(), now.getMonth(), 1);
    end = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  } else if (filter === "thisYear") {
    start = new Date(now.getFullYear(), 0, 1);
    end = new Date(now.getFullYear() + 1, 0, 1);
  } else if (filter === "month") {
    const match = /^(\d{4})-(\d{2})$/.exec(month);
    if (!match || Number(match[1]) < 100 || Number(match[2]) < 1 || Number(match[2]) > 12) {
      throw new Error("Choose a valid month.");
    }
    start = new Date(Number(match[1]), Number(match[2]) - 1, 1);
    end = new Date(Number(match[1]), Number(match[2]), 1);
  } else {
    const parseDate = (value: string) => {
      const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
      if (!match) throw new Error("Choose valid start and end dates.");
      const year = Number(match[1]);
      const monthIndex = Number(match[2]) - 1;
      const day = Number(match[3]);
      const date = new Date(year, monthIndex, day);
      if (
        year < 100 ||
        date.getFullYear() !== year ||
        date.getMonth() !== monthIndex ||
        date.getDate() !== day
      ) {
        throw new Error("Choose valid start and end dates.");
      }
      return date;
    };
    start = parseDate(from);
    end = parseDate(to);
    if (end < start) throw new Error("End date must be on or after the start date.");
    end.setDate(end.getDate() + 1);
  }
  return { start: start.toISOString(), end: end.toISOString() };
}
