import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { supabaseClient } from "@/lib/supabase";
import { verifyAdminAccess } from "@/lib/admin-access.function";
import { LogIn } from "lucide-react";

export const Route = createFileRoute("/admin-login")({
  head: () => ({
    meta: [{ title: "Admin Login — DMHCA" }, { name: "description", content: "Admin panel login" }],
  }),
  component: AdminLogin,
});

function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const { data, error: authError } = await supabaseClient.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (authError) {
        setError(authError.message);
      } else if (!data.session?.access_token || !data.session.user) {
        setError("Sign-in did not create a session. Please try again.");
      } else {
        try {
          await verifyAdminAccess({ data: { accessToken: data.session.access_token } });
        } catch (accessError) {
          console.error("Admin access check failed:", accessError);
          const { error: signOutError } = await supabaseClient.auth.signOut({ scope: "local" });
          if (signOutError) console.error("Could not clear the rejected session:", signOutError);
          setError("Could not verify admin access. Check your permissions and try again.");
          return;
        }
        window.location.href = "/admin";
      }
    } catch (err) {
      console.error("Admin sign-in failed:", err);
      setError(err instanceof Error ? err.message : "An unexpected sign-in error occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0b1932] via-[#142541] to-[#37233d] flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl sm:p-10">
        <div className="mb-8">
          <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#800020] text-white">
            <LogIn className="h-6 w-6" />
          </div>
          <p className="mb-2 text-sm font-semibold text-[#9a3953]">DMHCA workspace</p>
          <h1 className="text-2xl font-bold text-navy-deep">Admin Login</h1>
          <p className="mt-2 text-sm text-slate-500">Sign in to manage your admin workspace.</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label htmlFor="admin-email" className="block text-sm font-medium text-navy-deep mb-2">
              Email
            </label>
            <input
              id="admin-email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 focus:border-[#800020] focus:ring-2 focus:ring-[#800020]/20 focus:outline-none"
              placeholder="admin@example.com"
              required
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-sm font-medium text-navy-deep mb-2"
            >
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 focus:border-[#800020] focus:ring-2 focus:ring-[#800020]/20 focus:outline-none"
              placeholder="••••••••"
              required
            />
          </div>

          {error && (
            <div role="alert" className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#800020] px-4 py-3 font-semibold text-white transition hover:bg-[#660019] disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <a
          href="/"
          className="mt-6 block text-center text-sm font-medium text-slate-500 hover:text-[#800020]"
        >
          Back to website
        </a>
      </div>
    </div>
  );
}
