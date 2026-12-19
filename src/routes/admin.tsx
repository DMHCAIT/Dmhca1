import {
  createFileRoute,
  Outlet,
  Link,
  useNavigate,
  useLocation,
  useRouterState,
} from "@tanstack/react-router";
import { useAdminAuth, logout } from "@/hooks/useAdminAuth";
import { canAccessAdminPath } from "@/lib/admin-role";
import {
  LayoutDashboard,
  LogOut,
  MessageSquare,
  MessageCircle,
  Mail,
  Image,
  Settings,
  BookOpen,
  Users,
  ContactRound,
  CalendarDays,
  Menu,
  X,
  Award,
  FileText,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  ClipboardList,
} from "lucide-react";
import { useEffect, useState } from "react";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin Panel — DMHCA" },
      { name: "description", content: "DMHCA Admin Dashboard" },
    ],
  }),
  component: AdminLayout,
});

function AdminLayout() {
  const { isAuthed, isLoading, role } = useAdminAuth();
  const navigate = useNavigate();
  const pathname = useLocation({ select: (location) => location.pathname });
  const renderedPathname = useRouterState({
    select: (state) => state.matches[state.matches.length - 1]?.pathname,
  });
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const allowed = role !== null && canAccessAdminPath(role, pathname.replace(/\/+$/, "") || "/");
  const renderedAllowed =
    role !== null &&
    renderedPathname !== undefined &&
    canAccessAdminPath(role, renderedPathname.replace(/\/+$/, "") || "/");

  useEffect(() => {
    const narrowScreen = window.matchMedia("(max-width: 639px)");
    const collapseOnNarrowScreen = () => setSidebarOpen(!narrowScreen.matches);
    collapseOnNarrowScreen();
    narrowScreen.addEventListener("change", collapseOnNarrowScreen);
    return () => narrowScreen.removeEventListener("change", collapseOnNarrowScreen);
  }, []);

  useEffect(() => {
    if (!isLoading && !isAuthed) {
      void navigate({ to: "/admin-login", replace: true });
    } else if (!isLoading && role === "content" && !allowed) {
      void navigate({ to: "/admin/courses", replace: true });
    }
  }, [allowed, isAuthed, isLoading, navigate, role]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-gold border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthed) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Redirecting to login...</p>
        </div>
      </div>
    );
  }

  if (!allowed || !renderedAllowed) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <p className="text-gray-600">Redirecting to courses...</p>
      </div>
    );
  }

  const handleLogout = async () => {
    await logout();
    void navigate({ to: "/admin-login", replace: true });
  };

  const menuItems = [
    { icon: LayoutDashboard, label: "Dashboard", href: "/admin", key: "dashboard" },
    { icon: BookOpen, label: "Courses", href: "/admin/courses", key: "courses" },
    { icon: FileText, label: "Blogs", href: "/admin/blogs", key: "blogs" },
    { icon: Award, label: "Certificates", href: "/admin/certificates", key: "certificates" },
    { icon: Users, label: "Applications", href: "/admin/applications", key: "applications" },
    {
      icon: ClipboardList,
      label: "Admission Forms",
      href: "/admin/admission-forms",
      key: "admission-forms",
    },
    {
      icon: CalendarDays,
      label: "Event Registrations",
      href: "/admin/event-registrations",
      key: "event-registrations",
    },
    {
      icon: MessageCircle,
      label: "Chatbot Inquiries",
      href: "/admin/chatbot-inquiries",
      key: "chatbot-inquiries",
    },
    { icon: MessageSquare, label: "Event Comments", href: "/admin/comments", key: "comments" },
    { icon: Mail, label: "Contact Messages", href: "/admin/messages", key: "messages" },
    {
      icon: ContactRound,
      label: "Leads",
      href: "/admin/leads/cosmetology",
      key: "leads",
    },
    { icon: Image, label: "Media Manager", href: "/admin/media", key: "media" },
    { icon: Settings, label: "Settings", href: "/admin/settings", key: "settings" },
  ];

  const currentPage = menuItems.find((item) =>
    item.href === "/admin"
      ? pathname === "/admin" || pathname === "/admin/"
      : pathname === item.href,
  );

  return (
    <div className="admin-workspace flex h-[100dvh] overflow-hidden bg-[#f4f6fa] text-slate-900">
      <a
        href="#admin-content"
        className="sr-only fixed left-4 top-4 z-[60] rounded-lg bg-white px-4 py-2 text-slate-900 focus:not-sr-only"
      >
        Skip to content
      </a>
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          className="fixed inset-0 z-30 bg-slate-950/50 sm:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <aside
        className={`admin-sidebar fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col text-white shadow-xl transition-[width,transform] duration-200 sm:relative sm:translate-x-0 ${
          sidebarOpen
            ? "translate-x-0 sm:w-64"
            : "invisible -translate-x-full sm:visible sm:w-[76px]"
        }`}
      >
        <div
          className={`flex h-20 shrink-0 items-center border-b border-white/10 px-4 ${sidebarOpen ? "justify-between" : "justify-center"}`}
        >
          <Link
            to="/admin"
            aria-label="Admin dashboard"
            className={`flex min-w-0 items-center gap-3 ${sidebarOpen ? "" : "sm:hidden"}`}
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#800020] text-base font-bold text-white">
              D
            </span>
            <span className="min-w-0">
              <span className="block text-base font-bold tracking-wide">DMHCA</span>
              <span className="block text-[11px] font-medium text-slate-400">Admin workspace</span>
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
            aria-expanded={sidebarOpen}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            {sidebarOpen ? (
              <>
                <X className="sm:hidden" size={18} />
                <ChevronLeft className="hidden sm:block" size={18} />
              </>
            ) : (
              <ChevronRight size={18} />
            )}
          </button>
        </div>

        <nav
          aria-label="Admin navigation"
          className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 py-5"
        >
          {sidebarOpen && (
            <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
              Workspace
            </p>
          )}
          {menuItems
            .filter((item) => role && canAccessAdminPath(role, item.href))
            .map((item) =>
              item.key === "leads" && sidebarOpen ? (
                <div key={item.key}>
                  <div className="flex min-h-11 items-center gap-3 px-3 text-sm font-medium text-slate-300">
                    <item.icon size={18} className="shrink-0" />
                    <span>{item.label}</span>
                  </div>
                  <Link
                    to={item.href}
                    onClick={() => {
                      if (window.matchMedia("(max-width: 639px)").matches) setSidebarOpen(false);
                    }}
                    className="ml-6 block rounded-xl px-3 py-2 text-sm leading-5 text-slate-300 transition hover:bg-white/10 hover:text-white"
                    activeProps={{
                      className: "bg-white/10 text-white shadow-[inset_3px_0_0_#f7cbd7]",
                    }}
                  >
                    PG Diploma in Cosmetology and Aesthetic Medicine
                  </Link>
                </div>
              ) : (
                <Link
                  key={item.key}
                  to={item.href}
                  aria-label={item.label}
                  title={!sidebarOpen ? item.label : undefined}
                  onClick={() => {
                    if (window.matchMedia("(max-width: 639px)").matches) setSidebarOpen(false);
                  }}
                  className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white ${sidebarOpen ? "" : "justify-center"}`}
                  activeProps={{
                    className: "bg-white/10 text-white shadow-[inset_3px_0_0_#f7cbd7]",
                  }}
                  activeOptions={{ exact: item.href === "/admin" }}
                >
                  <item.icon size={18} className="shrink-0" />
                  {sidebarOpen && <span className="truncate">{item.label}</span>}
                </Link>
              ),
            )}
        </nav>

        <div className="border-t border-white/10 p-3">
          <a
            href="/"
            className={`mb-1 flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white ${sidebarOpen ? "" : "justify-center"}`}
            aria-label="View website"
            title={!sidebarOpen ? "View website" : undefined}
          >
            <ExternalLink size={18} className="shrink-0" />
            {sidebarOpen && <span>View website</span>}
          </a>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex h-20 shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              aria-expanded={sidebarOpen}
              className="rounded-lg border border-slate-200 p-2 text-slate-700 sm:hidden"
            >
              <Menu size={20} />
            </button>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                Admin workspace
              </p>
              <p className="truncate text-base font-bold text-[#0b1932]">
                {currentPage?.label ?? "Admin"}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold text-slate-800">
                {role === "content" ? "Content" : "Admin"}
              </p>
              <p className="text-xs text-slate-400">Signed in</p>
            </div>
            <span
              aria-hidden="true"
              className="hidden h-10 w-10 items-center justify-center rounded-full bg-[#f8e9ed] text-sm font-bold text-[#800020] sm:flex"
            >
              {role === "content" ? "C" : "A"}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 bg-[#ffffff] px-3 text-sm font-semibold text-[#334155] transition hover:bg-slate-50 hover:text-[#800020] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#800020]"
            >
              <LogOut size={17} aria-hidden="true" />
              Sign out
            </button>
          </div>
        </header>
        <div id="admin-content" tabIndex={-1} className="min-h-0 flex-1 overflow-auto">
          <div className="admin-content mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  );
}
