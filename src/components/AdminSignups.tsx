import { useCallback, useEffect, useState } from "react";
import { supabaseClient } from "@/lib/supabase";
import type { SignupAccount } from "@/lib/admin-signups.server";
import { getAdminSignups } from "@/routes/api/admin-signups";

function formatDate(value: string | null) {
  return value ? new Date(value).toLocaleString() : "Not recorded";
}

export function AdminSignups() {
  const [accounts, setAccounts] = useState<SignupAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const loadAccounts = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data, error: sessionError } = await supabaseClient.auth.getSession();
      if (sessionError) throw sessionError;
      const accessToken = data.session?.access_token;
      if (!accessToken) throw new Error("Your admin session has expired. Please sign in again.");
      setAccounts(await getAdminSignups({ data: { accessToken } }));
    } catch (loadError) {
      console.error("Error loading signups:", loadError);
      setError(loadError instanceof Error ? loadError.message : "Couldn't load signups.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAccounts();
  }, [loadAccounts]);

  const term = search.trim().toLowerCase();
  const visible = accounts.filter(
    (account) =>
      account.name.toLowerCase().includes(term) || account.email.toLowerCase().includes(term),
  );

  return (
    <section aria-labelledby="signup-heading">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="signup-heading" className="text-2xl font-bold text-navy-deep">
            Signups and sign-ins
          </h2>
          <p className="mt-1 text-sm text-gray-600">
            Accounts may include people who started signup but have not verified their email.
            Sign-ins are recorded from this update onward.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadAccounts()}
          disabled={loading}
          className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium disabled:opacity-50"
        >
          Refresh
        </button>
      </div>
      <label htmlFor="signup-search" className="sr-only">
        Search signups by name or email
      </label>
      <input
        id="signup-search"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Search by name or email..."
        className="mb-4 w-full rounded-lg border border-gray-300 bg-white px-4 py-2 focus:border-gold focus:outline-none"
      />
      {loading ? (
        <p role="status" className="py-8 text-center text-gray-600">
          Loading signups...
        </p>
      ) : error ? (
        <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-700">
          {error}
        </p>
      ) : visible.length === 0 ? (
        <p className="rounded-lg bg-white p-8 text-center text-gray-500">No signups found</p>
      ) : (
        <div className="overflow-x-auto rounded-lg bg-white shadow-md">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-gray-50 text-gray-700">
              <tr>
                <th scope="col" className="px-4 py-3">
                  Name
                </th>
                <th scope="col" className="px-4 py-3">
                  Email
                </th>
                <th scope="col" className="px-4 py-3">
                  Phone
                </th>
                <th scope="col" className="px-4 py-3">
                  Interests
                </th>
                <th scope="col" className="px-4 py-3">
                  Account created
                </th>
                <th scope="col" className="px-4 py-3">
                  Latest sign-in
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {visible.map((account) => (
                <tr key={account.id}>
                  <td className="px-4 py-3 font-medium">{account.name || "Not provided"}</td>
                  <td className="px-4 py-3">{account.email}</td>
                  <td className="px-4 py-3">{account.phone || "Not provided"}</td>
                  <td className="px-4 py-3">{account.interests || "Not provided"}</td>
                  <td className="px-4 py-3">{formatDate(account.createdAt)}</td>
                  <td className="px-4 py-3">{formatDate(account.lastLogin)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
