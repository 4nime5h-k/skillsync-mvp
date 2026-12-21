"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Search, Send } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Profile, roleHomePath, roleLabel, UserRole } from "@/lib/types";

interface MessageRow {
  id: string;
  sender_id: string;
  recipient_id: string;
  body: string;
  is_read: boolean;
  created_at: string;
}

function formatDayLabel(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return d.toLocaleDateString();
}

export function MessagesInbox() {
  const [meId, setMeId] = useState<string>("");
  const [contacts, setContacts] = useState<Profile[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);

  const load = async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    setMeId(user.id);

    const [{ data: users }, { data: msgs }] = await Promise.all([
      supabase.from("profiles").select("*").neq("id", user.id).order("full_name"),
      supabase
        .from("messages")
        .select("*")
        .or(`sender_id.eq.${user.id},recipient_id.eq.${user.id}`)
        .order("created_at", { ascending: true }),
    ]);

    const userList = (users as Profile[]) || [];
    const msgList = (msgs as MessageRow[]) || [];
    setContacts(userList);
    setMessages(msgList);

    if (!selectedId && userList.length > 0) {
      const latestMsg = msgList[msgList.length - 1];
      if (latestMsg) {
        const partnerId = latestMsg.sender_id === user.id ? latestMsg.recipient_id : latestMsg.sender_id;
        setSelectedId(partnerId);
      } else {
        setSelectedId(userList[0].id);
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Mark unread messages in active thread as read
  useEffect(() => {
    if (!meId || !selectedId) return;
    const unread = messages.filter(
      (m) => m.sender_id === selectedId && m.recipient_id === meId && !m.is_read
    );
    if (unread.length === 0) return;

    const supabase = createClient();
    supabase
      .from("messages")
      .update({ is_read: true })
      .in("id", unread.map((u) => u.id))
      .then(() => {
        setMessages((prev) =>
          prev.map((m) => (unread.some((u) => u.id === m.id) ? { ...m, is_read: true } : m))
        );
      });
  }, [selectedId, meId, messages]);

  // Auto-scroll chat to newest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [selectedId, messages.length]);

  const sortedContacts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return contacts
      .map((c) => {
        const convMsgs = messages.filter(
          (m) =>
            (m.sender_id === meId && m.recipient_id === c.id) ||
            (m.sender_id === c.id && m.recipient_id === meId)
        );
        const last = convMsgs[convMsgs.length - 1] || null;
        const unreadCount = convMsgs.filter(
          (m) => m.sender_id === c.id && m.recipient_id === meId && !m.is_read
        ).length;
        return { contact: c, last, unreadCount };
      })
      .filter(({ contact }) => {
        if (!q) return true;
        return (
          (contact.full_name || "").toLowerCase().includes(q) ||
          contact.username.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const ta = a.last ? new Date(a.last.created_at).getTime() : 0;
        const tb = b.last ? new Date(b.last.created_at).getTime() : 0;
        if (ta !== tb) return tb - ta;
        return (a.contact.full_name || a.contact.username).localeCompare(
          b.contact.full_name || b.contact.username
        );
      });
  }, [contacts, messages, meId, searchQuery]);

  const selectedContact = contacts.find((c) => c.id === selectedId) || null;
  const thread = messages.filter(
    (m) =>
      (m.sender_id === meId && m.recipient_id === selectedId) ||
      (m.sender_id === selectedId && m.recipient_id === meId)
  );

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || !selectedContact || !meId) return;
    setSending(true);

    const bodyText = draft.trim();
    const supabase = createClient();
    await supabase.from("messages").insert({
      sender_id: meId,
      recipient_id: selectedContact.id,
      body: bodyText,
    });

    await supabase.from("notifications").insert({
      user_id: selectedContact.id,
      title: "New Direct Message",
      body: bodyText.slice(0, 80),
      target_url: `${roleHomePath(selectedContact.role as UserRole)}/messages`,
    });

    setDraft("");
    setSending(false);
    await load();
  };

  if (loading) return <p className="text-[13px] text-[var(--text-muted)]">Loading messages...</p>;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-[24px] font-semibold tracking-[-0.015em]">Messages</h1>
        <p className="mt-1 text-[13px] text-[var(--text-muted)]">
          Recent conversations appear at the top. Direct messaging across Candidates, Validators, and Recruiters.
        </p>
      </div>

      <div className="grid h-[560px] overflow-hidden rounded-[12px] border border-[var(--border)] bg-[var(--surface)] md:grid-cols-[290px_1fr]">
        {/* Left Pane: Recent-First WhatsApp-Style Chat List */}
        <aside className="flex min-h-0 flex-col border-b border-[var(--border)] bg-[var(--bg)] md:border-b-0 md:border-r">
          <div className="border-b border-[var(--border)] p-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[var(--text-faint)]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search chats..."
                className="h-8 w-full rounded-[6px] border border-[var(--border)] bg-[var(--surface)] pl-8 pr-2.5 text-[12px] outline-none"
              />
            </div>
          </div>

          <div className="flex-1 space-y-0.5 overflow-y-auto p-1.5">
            {sortedContacts.map(({ contact: c, last, unreadCount }) => {
              const initials = (c.full_name || c.username || "U")
                .split(" ")
                .map((x) => x[0])
                .join("")
                .slice(0, 2)
                .toUpperCase();
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedId(c.id)}
                  className={`flex w-full items-center gap-2.5 rounded-[8px] px-2.5 py-2.5 text-left transition ${
                    c.id === selectedId
                      ? "bg-[var(--surface-hover)]"
                      : "hover:bg-[var(--surface-hover)]/60"
                  }`}
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] font-mono text-[11px] font-semibold">
                    {initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="truncate text-[13px] font-medium text-[var(--text)]">
                        {c.full_name || c.username}
                      </span>
                      {last && (
                        <span className="shrink-0 font-mono text-[10px] text-[var(--text-faint)]">
                          {new Date(last.created_at).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 flex items-center justify-between gap-1">
                      <span className="truncate text-[11px] text-[var(--text-muted)]">
                        {last ? last.body : roleLabel(c.role)}
                      </span>
                      {unreadCount > 0 && (
                        <span className="inline-flex h-4 min-w-[16px] shrink-0 items-center justify-center rounded-full bg-[#27A644] px-1 font-mono text-[10px] font-semibold text-white">
                          {unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right Pane: Active Chat Thread */}
        <div className="flex min-h-0 flex-col justify-between">
          {selectedContact ? (
            <>
              <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-4 py-3">
                <div>
                  <p className="text-[14px] font-semibold">
                    {selectedContact.full_name || selectedContact.username}
                  </p>
                  <p className="font-mono text-[11px] text-[var(--text-muted)]">
                    @{selectedContact.username} · {roleLabel(selectedContact.role)}
                  </p>
                </div>
              </div>

              <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
                {thread.length === 0 ? (
                  <p className="py-12 text-center text-[12px] text-[var(--text-faint)]">
                    No messages yet. Say hello below.
                  </p>
                ) : (
                  thread.map((m, idx) => {
                    const isMe = m.sender_id === meId;
                    const dayLabel = formatDayLabel(m.created_at);
                    const prevDay = idx > 0 ? formatDayLabel(thread[idx - 1].created_at) : null;
                    const showDivider = idx === 0 || dayLabel !== prevDay;
                    return (
                      <div key={m.id}>
                        {showDivider && (
                          <div className="my-3 flex justify-center">
                            <span className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-2.5 py-0.5 font-mono text-[10px] text-[var(--text-faint)]">
                              {dayLabel}
                            </span>
                          </div>
                        )}
                        <div className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
                          <div
                            className={`max-w-[75%] rounded-[12px] px-3.5 py-2 text-[13px] ${
                              isMe
                                ? "rounded-br-[2px] bg-[var(--accent)] text-white"
                                : "rounded-bl-[2px] border border-[var(--border)] bg-[var(--bg)] text-[var(--text)]"
                            }`}
                          >
                            <p className="whitespace-pre-wrap">{m.body}</p>
                            <p
                              className={`mt-1 text-right font-mono text-[9px] ${
                                isMe ? "text-white/75" : "text-[var(--text-faint)]"
                              }`}
                            >
                              {new Date(m.created_at).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={bottomRef} />
              </div>

              <form onSubmit={sendMessage} className="flex gap-2 border-t border-[var(--border)] bg-[var(--surface)] p-3">
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={`Message ${selectedContact.full_name || selectedContact.username}...`}
                  className="h-9 flex-1 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[13px] outline-none focus:border-[var(--accent)]"
                />
                <button
                  type="submit"
                  disabled={sending}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-4 text-[12px] font-medium text-[var(--btn-primary-fg)] disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" /> Send
                </button>
              </form>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center p-6 text-[13px] text-[var(--text-muted)]">
              Select a conversation on the left to start chatting.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
