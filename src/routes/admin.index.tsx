import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabaseClient } from "@/lib/supabase";
import { MessageSquare, Mail, FileText, TrendingUp, BookOpen, Users } from "lucide-react";
import { getAdminAccessToken } from "@/lib/admin-token";
import { getAdminMessageCounts } from "@/lib/admin-messages.function";

function requireCount(result: { count: number | null; error: { message: string } | null }) {
  if (result.error)
    throw new Error("Unable to load dashboard statistics.", { cause: result.error });
  if (result.count === null) throw new Error("Unable to load dashboard statistics.");
  return result.count;
}

export const Route = createFileRoute("/admin/")({
  head: () => ({
    meta: [
      { title: "Dashboard — Admin" },
      { name: "description", content: "Admin Dashboard Overview" },
    ],
  }),
  component: AdminDashboard,
});

function AdminDashboard() {
  const [stats, setStats] = useState({
    commentCount: 0,
    messageCount: 0,
    pendingMessages: 0,
    applicationCount: 0,
    newApplications: 0,
    courseCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const [comments, messageCounts, applications, newApplications, courses] = await Promise.all([
        supabaseClient.from("event_comments").select("id", { count: "exact", head: true }),
        getAdminAccessToken().then((accessToken) =>
          getAdminMessageCounts({ data: { accessToken } }),
        ),
        supabaseClient.from("applications").select("id", { count: "exact", head: true }),
        supabaseClient
          .from("applications")
          .select("id", { count: "exact", head: true })
          .eq("status", "new"),
        supabaseClient.from("courses").select("id", { count: "exact", head: true }),
      ]);
      setStats({
        commentCount: requireCount(comments),
        messageCount: messageCounts.total,
        pendingMessages: messageCounts.pending,
        applicationCount: requireCount(applications),
        newApplications: requireCount(newApplications),
        courseCount: requireCount(courses),
      });
    } catch (error) {
      console.error("Error loading stats:", error);
      setError(error instanceof Error ? error.message : "Unable to load dashboard statistics.");
    } finally {
      setLoading(false);
    }
  };

  const StatCard = ({ icon: Icon, title, value, subtitle }: any) => (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-gray-600 text-sm font-medium">{title}</p>
          <p className="text-3xl font-bold text-navy-deep mt-2">{value}</p>
          {subtitle && <p className="text-xs text-gray-500 mt-1">{subtitle}</p>}
        </div>
        <div className="rounded-xl bg-[#f8e9ed] p-3 text-[#800020]">
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-gold border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="mb-2 text-sm font-semibold text-[#800020]">Overview</p>
        <h1 className="text-3xl font-bold text-navy-deep">Admin Dashboard</h1>
        <p className="text-gray-600 mt-2">Your workspace at a glance.</p>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-800">
          {error}
        </div>
      )}
      {!error && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            <StatCard
              icon={BookOpen}
              title="Total Courses"
              value={stats.courseCount}
              subtitle="Courses in system"
            />
            <StatCard
              icon={Users}
              title="Applications"
              value={stats.applicationCount}
              subtitle="All course applications"
            />
            <StatCard
              icon={FileText}
              title="New Applications"
              value={stats.newApplications}
              subtitle="Awaiting review"
            />
            <StatCard
              icon={Mail}
              title="Contact Messages"
              value={stats.messageCount}
              subtitle="All inquiries"
            />
            <StatCard
              icon={FileText}
              title="Pending Messages"
              value={stats.pendingMessages}
              subtitle="Awaiting response"
            />
            <StatCard
              icon={MessageSquare}
              title="Event Comments"
              value={stats.commentCount}
              subtitle="Comments received"
            />
            <StatCard icon={TrendingUp} title="Active" value="3" subtitle="Admin tools available" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
              <h2 className="text-lg font-semibold text-navy-deep mb-4">Quick Stats</h2>
              <div className="space-y-3">
                <div className="flex justify-between items-center py-2 border-b">
                  <span className="text-gray-600">Total Comments</span>
                  <span className="font-semibold text-navy-deep">{stats.commentCount}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b">
                  <span className="text-gray-600">Total Messages</span>
                  <span className="font-semibold text-navy-deep">{stats.messageCount}</span>
                </div>
                <div className="flex justify-between items-center py-2">
                  <span className="text-gray-600">Pending Action</span>
                  <span className="font-semibold text-orange-600">{stats.pendingMessages}</span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
              <h2 className="text-lg font-semibold text-navy-deep mb-4">Features</h2>
              <ul className="space-y-2 text-sm text-gray-600">
                <li className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-gold rounded-full"></span>
                  Review and manage event comments
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-gold rounded-full"></span>
                  Track contact form submissions
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-gold rounded-full"></span>
                  Upload and manage media files
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-gold rounded-full"></span>
                  Configure admin settings
                </li>
              </ul>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
