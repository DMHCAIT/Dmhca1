import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Trash2, Calendar, Mail, Phone, CheckCircle2 } from "lucide-react";
import type { ContactMessage } from "@/lib/supabase";
import { CrmDeliveryDetails } from "@/components/CrmDeliveryDetails";
import { getAdminAccessToken } from "@/lib/admin-token";
import {
  deleteAdminMessage,
  getAdminMessages,
  updateAdminMessage,
} from "@/lib/admin-messages.function";

export const Route = createFileRoute("/admin/messages")({
  head: () => ({
    meta: [
      { title: "Contact Messages — Admin" },
      { name: "description", content: "Manage contact form submissions" },
    ],
  }),
  component: AdminMessages,
});

type MessageCursor = { id: string; createdAt: string | null };

function AdminMessages() {
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [updating, setUpdating] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "new" | "reviewed" | "responded">("all");
  const [loadError, setLoadError] = useState("");
  const [nextCursor, setNextCursor] = useState<MessageCursor | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const requestId = useRef(0);

  const loadMessages = async (cursor: MessageCursor | null) => {
    const request = ++requestId.current;
    if (cursor) setLoadingMore(true);
    else setLoading(true);
    try {
      setLoadError("");
      const accessToken = await getAdminAccessToken();
      const data = await getAdminMessages({
        data: {
          accessToken,
          status: filter === "all" ? undefined : filter,
          cursor: cursor ?? undefined,
        },
      });
      if (request !== requestId.current) return;
      setMessages((current) => (cursor ? [...current, ...data.items] : data.items));
      setNextCursor(data.nextCursor);
    } catch (error) {
      console.error("Error loading messages:", error);
      if (request === requestId.current) {
        setLoadError(error instanceof Error ? error.message : "Unable to load messages.");
      }
    } finally {
      if (request === requestId.current) {
        setLoading(false);
        setLoadingMore(false);
      }
    }
  };

  useEffect(() => {
    setMessages([]);
    setNextCursor(null);
    setLoadingMore(false);
    void loadMessages(null);
    return () => {
      requestId.current++;
    };
  }, [filter]);

  const deleteMessage = async (id: string) => {
    if (!confirm("Delete this message?")) return;

    setDeleting(id);
    try {
      const accessToken = await getAdminAccessToken();
      await deleteAdminMessage({ data: { accessToken, id } });
      setMessages((current) => current.filter((m) => m.id !== id));
    } catch (error) {
      alert("Error deleting message: " + (error as any).message);
    } finally {
      setDeleting(null);
    }
  };

  const updateStatus = async (id: string, status: ContactMessage["status"]) => {
    setUpdating(id);
    try {
      const accessToken = await getAdminAccessToken();
      await updateAdminMessage({ data: { accessToken, id, status } });

      setMessages((current) => current.map((m) => (m.id === id ? { ...m, status } : m)));
    } catch (error) {
      alert("Error updating status: " + (error as any).message);
    } finally {
      setUpdating(null);
    }
  };

  const getStatusColor = (status: ContactMessage["status"]) => {
    switch (status) {
      case "new":
        return "bg-blue-100 text-blue-800";
      case "reviewed":
        return "bg-yellow-100 text-yellow-800";
      case "responded":
        return "bg-green-100 text-green-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-gold border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading messages...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between gap-3">
        <div>
          <p className="mb-2 text-sm font-semibold text-[#800020]">Inbox</p>
          <h1 className="text-3xl font-bold text-navy-deep">Contact Messages</h1>
          <p className="text-gray-600 mt-2">Review and manage contact form enquiries.</p>
        </div>
        <span className="self-start rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600">
          {messages.length} {messages.length === 1 ? "message" : "messages"} shown
        </span>
      </div>

      <div aria-label="Filter messages" className="flex gap-2 flex-wrap">
        {(["all", "new", "reviewed", "responded"] as const).map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition ${
              filter === f
                ? "bg-[#800020] text-white"
                : "bg-white text-gray-700 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {loadError ? (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-800">
          {loadError}
          <button
            type="button"
            className="ml-3 underline"
            onClick={() => void loadMessages(nextCursor)}
          >
            Try again
          </button>
        </div>
      ) : null}
      {!loadError && messages.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-sm">
          <p className="text-gray-600">No messages found</p>
        </div>
      ) : messages.length > 0 ? (
        <div className="space-y-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm transition hover:shadow-md sm:p-6"
            >
              <div className="flex justify-between items-start gap-3 mb-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-3 mb-1">
                    <h3 className="font-semibold text-navy-deep">{message.name}</h3>
                    <span
                      className={`text-xs px-2 py-1 rounded-full font-medium ${getStatusColor(message.status)}`}
                    >
                      {message.status}
                    </span>
                  </div>
                  <div className="flex items-center gap-x-4 gap-y-2 mt-2 text-sm text-gray-600 flex-wrap">
                    <div className="flex min-w-0 items-center gap-1.5 break-all">
                      <Mail className="w-4 h-4 shrink-0" />
                      {message.email}
                    </div>
                    <div className="flex items-center gap-1">
                      <Phone className="w-4 h-4" />
                      {message.phone}
                    </div>
                    <div className="flex items-center gap-1">
                      <Calendar className="w-4 h-4" />
                      {new Date(message.created_at).toLocaleDateString()}
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => deleteMessage(message.id)}
                  disabled={deleting === message.id}
                  aria-label={`Delete message from ${message.name}`}
                  className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition disabled:opacity-50"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>

              <div className="mb-4 p-4 bg-slate-50 rounded-xl">
                <p className="whitespace-pre-wrap break-words text-gray-700">{message.message}</p>
                {message.course && (
                  <p className="text-sm text-gray-600 mt-2">Course: {message.course}</p>
                )}
              </div>

              <CrmDeliveryDetails enquiry={message} />
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => updateStatus(message.id, "reviewed")}
                  disabled={updating === message.id || message.status === "reviewed"}
                  className="px-3 py-1 text-sm bg-yellow-100 text-yellow-800 rounded hover:bg-yellow-200 transition disabled:opacity-50"
                >
                  Mark Reviewed
                </button>
                <button
                  onClick={() => updateStatus(message.id, "responded")}
                  disabled={updating === message.id || message.status === "responded"}
                  className="px-3 py-1 text-sm bg-green-100 text-green-800 rounded hover:bg-green-200 transition disabled:opacity-50 flex items-center gap-1"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Mark Responded
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : null}
      {nextCursor && !loadError && (
        <button
          type="button"
          onClick={() => void loadMessages(nextCursor)}
          disabled={loadingMore}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-50"
        >
          {loadingMore ? "Loading more..." : "Load more messages"}
        </button>
      )}
    </div>
  );
}
