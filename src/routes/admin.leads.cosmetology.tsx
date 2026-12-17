import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import { getAdminAccessToken } from "@/lib/admin-token";
import { getCosmetologyLeads } from "@/lib/admin-messages.function";
import {
  getLeadDateRange,
  parseLeadDate,
  type LandingLead,
  type LeadDateFilter,
} from "@/lib/landing-leads";
import { downloadLeadsWorkbook } from "@/lib/landing-leads-export";

export const Route = createFileRoute("/admin/leads/cosmetology")({
  head: () => ({ meta: [{ title: "Cosmetology Leads — Admin" }] }),
  component: CosmetologyLeads,
});

const inputClass = "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900";

function CosmetologyLeads() {
  const [leads, setLeads] = useState<LandingLead[]>([]);
  const [filter, setFilter] = useState<LeadDateFilter>("all");
  const [month, setMonth] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [applied, setApplied] = useState<{ start?: string; end?: string }>({});
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [filterDirty, setFilterDirty] = useState(false);
  const [error, setError] = useState("");
  const [filterError, setFilterError] = useState("");
  const [exportError, setExportError] = useState("");
  const requestId = useRef(0);

  const loadLeads = useCallback(async (range: { start?: string; end?: string }) => {
    const request = ++requestId.current;
    setLoading(true);
    setError("");
    try {
      const accessToken = await getAdminAccessToken();
      const results = await getCosmetologyLeads({ data: { accessToken, ...range } });
      if (request === requestId.current) setLeads(results);
    } catch (loadError) {
      console.error("Unable to load cosmetology leads:", loadError);
      if (request === requestId.current) {
        setError(loadError instanceof Error ? loadError.message : "Unable to load leads.");
      }
    } finally {
      if (request === requestId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLeads(applied);
    return () => {
      requestId.current++;
    };
  }, [applied, loadLeads]);

  function applyFilter() {
    try {
      const range = getLeadDateRange(filter, month, from, to);
      setFilterError("");
      setFilterDirty(false);
      setLoading(true);
      setApplied(range);
    } catch (filterError) {
      setFilterError(filterError instanceof Error ? filterError.message : "Invalid date filter.");
    }
  }

  async function exportLeads() {
    setExporting(true);
    setExportError("");
    try {
      await downloadLeadsWorkbook(leads);
    } catch (exportError) {
      console.error("Unable to export cosmetology leads:", exportError);
      setExportError("Unable to create the Excel file. Please try again.");
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="mb-2 text-sm font-semibold text-[#800020]">Leads</p>
          <h1 className="text-2xl font-bold text-navy-deep sm:text-3xl">
            PG Diploma in Cosmetology and Aesthetic Medicine
          </h1>
          <p className="mt-2 text-gray-600">Landing-page enquiries and admission details.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void loadLeads(applied)}
            disabled={loading}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold disabled:opacity-50"
          >
            <RefreshCw className="h-4 w-4" /> Refresh
          </button>
          <button
            type="button"
            onClick={() => void exportLeads()}
            disabled={loading || exporting || filterDirty || Boolean(error) || leads.length === 0}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#800020] px-4 text-sm font-semibold text-white disabled:opacity-50"
          >
            <Download className="h-4 w-4" /> {exporting ? "Creating Excel…" : "Download Excel"}
          </button>
        </div>
      </header>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-end gap-3">
          <label className="grid gap-1 text-sm font-medium text-slate-700">
            Date filter
            <select
              className={inputClass}
              value={filter}
              onChange={(event) => {
                setFilter(event.target.value as LeadDateFilter);
                setFilterDirty(true);
              }}
            >
              <option value="all">All leads</option>
              <option value="today">Today</option>
              <option value="thisMonth">This month</option>
              <option value="thisYear">This year</option>
              <option value="month">Custom month</option>
              <option value="range">Custom date range</option>
            </select>
          </label>
          {filter === "month" && (
            <label className="grid gap-1 text-sm font-medium text-slate-700">
              Month{" "}
              <input
                className={inputClass}
                type="month"
                value={month}
                onChange={(e) => {
                  setMonth(e.target.value);
                  setFilterDirty(true);
                }}
              />
            </label>
          )}
          {filter === "range" && (
            <>
              <label className="grid gap-1 text-sm font-medium text-slate-700">
                From{" "}
                <input
                  className={inputClass}
                  type="date"
                  value={from}
                  onChange={(e) => {
                    setFrom(e.target.value);
                    setFilterDirty(true);
                  }}
                />
              </label>
              <label className="grid gap-1 text-sm font-medium text-slate-700">
                To{" "}
                <input
                  className={inputClass}
                  type="date"
                  value={to}
                  onChange={(e) => {
                    setTo(e.target.value);
                    setFilterDirty(true);
                  }}
                />
              </label>
            </>
          )}
          <button
            type="button"
            onClick={applyFilter}
            className="min-h-10 rounded-lg bg-slate-800 px-4 text-sm font-semibold text-white"
          >
            Apply filter
          </button>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          Dates use your device's time zone. Apply the filter to update the list and Excel export.
        </p>
        {filterError && (
          <p role="alert" className="mt-2 text-sm text-red-700">
            {filterError}
          </p>
        )}
      </section>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-800">
          {error}
        </div>
      )}
      {exportError && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-800">
          {exportError}
        </div>
      )}
      {loading ? (
        <div className="rounded-xl bg-white p-10 text-center text-slate-600">Loading leads…</div>
      ) : !error && leads.length === 0 ? (
        <div className="rounded-xl bg-white p-10 text-center text-slate-600">
          No leads found for this filter.
        </div>
      ) : (
        !error && (
          <>
            <p className="text-sm font-medium text-slate-600">
              {leads.length} {leads.length === 1 ? "lead" : "leads"} shown
            </p>
            <div className="space-y-3">
              {leads.map((lead) => (
                <article
                  key={lead.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="break-words text-lg font-semibold text-navy-deep">
                        {lead.name}
                      </h2>
                      <p className="break-all text-sm text-slate-600">
                        {lead.email} · {lead.phone}
                      </p>
                    </div>
                    <time className="text-sm text-slate-500" dateTime={lead.created_at}>
                      {parseLeadDate(lead.created_at).toLocaleString()}
                    </time>
                  </div>
                  <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <dt className="text-slate-500">Country / code</dt>
                      <dd className="break-words font-medium">
                        {lead.landing_details
                          ? `${lead.landing_details.country} (${lead.landing_details.callingCode})`
                          : "Not recorded separately"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Mobile number entered</dt>
                      <dd className="break-words font-medium">
                        {lead.landing_details?.nationalPhone || "Not recorded separately"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Qualification</dt>
                      <dd className="break-words font-medium">
                        {lead.landing_details?.qualification || "See original enquiry"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">City</dt>
                      <dd className="break-words font-medium">
                        {lead.landing_details?.city || "See original enquiry"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Preferred contact time</dt>
                      <dd className="break-words font-medium">
                        {lead.landing_details?.contactTime || "See original enquiry"}
                      </dd>
                    </div>
                  </dl>
                  <p className="mt-4 whitespace-pre-wrap break-words rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
                    {lead.message}
                  </p>
                </article>
              ))}
            </div>
          </>
        )
      )}
    </div>
  );
}
