"use client";

import { useEffect, useState } from "react";
import { Send } from "lucide-react";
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

export function MessagesInbox() {
  const [meId, setMeId] = useState<string>("");
  const [contacts, setContacts] = useState<Profile[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);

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
    setContacts(userList);
    setMessages((msgs as MessageRow[]) || []);
    if (!selectedId && userList[0]) {
      setSelectedId(userList[0].id);
    }
    setLoading(false);
  };

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

    const supabase = createClient();
    await supabase.from("messages").insert({
      sender_id: meId,
      recipient_id: selectedContact.id,
      body: draft.trim(),
    });

    await supabase.from("notifications").insert({
      user_id: selectedContact.id,
      title: "New Direct Message",
      body: draft.trim().slice(0, 80),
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
          Direct 1-on-1 conversations across Candidates, Validators, and Recruiters.
        </p>
      </div>

      <div className="grid min-h-[420px] overflow-hidden rounded-[12px] border border-[var(--border)] bg-[var(--surface)] md:grid-cols-[240px_1fr]">
        {/* Contact List */}
        <aside className="border-b border-[var(--border)] bg-[var(--bg)] p-2 md:border-b-0 md:border-r">
          <p className="px-2 py-1.5 text-[11px] font-medium uppercase tracking-wider text-[var(--text-faint)]">
            People
          </p>
          <div className="space-y-1">
            {contacts.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedId(c.id)}
                className={`flex w-full items-center justify-between rounded-[6px] px-2.5 py-2 text-left text-[12px] transition ${
                  c.id === selectedId
                    ? "bg-[var(--surface-hover)] text-[var(--text)]"
                    : "text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"
                }`}
              >
                <span className="truncate font-medium">{c.full_name || c.username}</span>
                <span className="font-mono text-[10px] text-[var(--text-faint)]">
                  {roleLabel(c.role)}
                </span>
              </button>
            ))}
          </div>
        </aside>

        {/* Thread */}
        <div className="flex flex-col justify-between p-4">
          {selectedContact ? (
            <>
              <div className="border-b border-[var(--border)] pb-3">
                <p className="text-[14px] font-semibold">
                  {selectedContact.full_name || selectedContact.username}
                </p>
                <p className="font-mono text-[11px] text-[var(--text-muted)]">
                  @{selectedContact.username} · {roleLabel(selectedContact.role)}
                </p>
              </div>

              <div className="my-4 flex-1 space-y-2.5 overflow-y-auto max-h-72">
                {thread.length === 0 ? (
                  <p className="py-10 text-center text-[12px] text-[var(--text-faint)]">
                    No messages yet. Say hello below.
                  </p>
                ) : (
                  thread.map((m) => {
                    const isMe = m.sender_id === meId;
                    return (
                      <div
                        key={m.id}
                        className={`flex ${isMe ? "justify-end" : "justify-start"}`}
                      >
                        <div
                          className={`max-w-[75%] rounded-[8px] px-3 py-2 text-[13px] ${
                            isMe
                              ? "bg-[var(--accent)] text-white"
                              : "border border-[var(--border)] bg-[var(--bg)] text-[var(--text)]"
                          }`}
                        >
                          {m.body}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <form onSubmit={sendMessage} className="flex gap-2 border-t border-[var(--border)] pt-3">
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
                  className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-3.5 text-[12px] font-medium text-[var(--btn-primary-fg)] disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" /> Send
                </button>
              </form>
            </>
          ) : (
            <p className="text-[13px] text-[var(--text-muted)]">Select a person to message.</p>
          )}
        </div>
      </div>
    </div>
  );
}
