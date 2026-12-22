"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Download,
  FileText,
  Image as ImageIcon,
  Mic,
  Paperclip,
  Search,
  Send,
  Smile,
  Square,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Profile, roleHomePath, roleLabel, UserRole } from "@/lib/types";
import { UserAvatar } from "./user-avatar";
import { useUserProfile } from "./user-profile-provider";

interface MessageRow {
  id: string;
  sender_id: string;
  recipient_id: string;
  body: string;
  is_read: boolean;
  created_at: string;
}

interface MediaPayload {
  kind: "image" | "file" | "audio";
  name: string;
  mime: string;
  dataUrl: string;
  text?: string;
}

const MEDIA_PREFIX = "__SK_MEDIA__:";
const MAX_FILE_BYTES = 1.5 * 1024 * 1024;
const EMOJIS = [
  "😊",
  "🚀",
  "👍",
  "🔥",
  "🎉",
  "💡",
  "✅",
  "👏",
  "❤️",
  "🎯",
  "👀",
  "🙌",
  "⚡",
  "💻",
  "🎨",
  "📎",
];

function parseMessageBody(body: string): { media: MediaPayload | null; text: string } {
  if (!body.startsWith(MEDIA_PREFIX)) {
    return { media: null, text: body };
  }
  try {
    const parsed = JSON.parse(body.slice(MEDIA_PREFIX.length)) as MediaPayload;
    return { media: parsed, text: parsed.text || "" };
  } catch {
    return { media: null, text: body };
  }
}

function previewMessageBody(body: string): string {
  const { media, text } = parseMessageBody(body);
  if (!media) return text;
  if (media.kind === "image") return text ? `📷 ${text}` : `📷 Photo · ${media.name}`;
  if (media.kind === "audio") return "🎤 Voice note";
  return `📎 ${media.name}`;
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
  const { profile: liveProfile } = useUserProfile();
  const [meId, setMeId] = useState<string>("");
  const [contacts, setContacts] = useState<Profile[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [draft, setDraft] = useState("");
  const [pendingMedia, setPendingMedia] = useState<MediaPayload | null>(null);
  const [mediaError, setMediaError] = useState("");
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [attachOpen, setAttachOpen] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);

  const bottomRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const emojiRef = useRef<HTMLDivElement>(null);
  const attachRef = useRef<HTMLDivElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const load = async () => {
    const supabase = createClient();
    let uid = liveProfile?.id || "";
    let viewerRole = liveProfile?.role;
    if (!uid) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      uid = user.id;
      const { data: myProf } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", uid)
        .single();
      viewerRole = myProf?.role as UserRole | undefined;
    }
    setMeId(uid);

    const [{ data: users }, { data: msgs }] = await Promise.all([
      supabase
        .from("profiles")
        .select("id, role, full_name, username, avatar_id")
        .neq("id", uid)
        .order("full_name"),
      supabase
        .from("messages")
        .select("*")
        .or(`sender_id.eq.${uid},recipient_id.eq.${uid}`)
        .order("created_at", { ascending: true }),
    ]);

    const viewerIsRecruiter = viewerRole === "recruiter";
    const userList = ((users as Profile[]) || []).map((u) =>
      !viewerIsRecruiter && u.role === "recruiter"
        ? { ...u, full_name: "Hiring Partner", username: "hiring_partner", avatar_id: "avatar-3" }
        : u
    );
    const msgList = (msgs as MessageRow[]) || [];
    setContacts(userList);
    setMessages(msgList);

    if (!selectedId && userList.length > 0) {
      const latestMsg = msgList[msgList.length - 1];
      if (latestMsg) {
        const partnerId =
          latestMsg.sender_id === uid ? latestMsg.recipient_id : latestMsg.sender_id;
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

  // Close emoji & attach popovers on outside click
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (emojiRef.current && !emojiRef.current.contains(e.target as Node)) {
        setEmojiOpen(false);
      }
      if (attachRef.current && !attachRef.current.contains(e.target as Node)) {
        setAttachOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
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

  const handleFilePick = (file: File | undefined, kind: "image" | "file") => {
    setMediaError("");
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      setMediaError("Attachment exceeds 1.5 MB limit for instant chat delivery.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPendingMedia({
          kind,
          name: file.name,
          mime: file.type || "application/octet-stream",
          dataUrl: reader.result,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const startRecording = async () => {
    setMediaError("");
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setMediaError("Voice recording is not supported in this browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || "audio/webm" });
        if (blob.size > MAX_FILE_BYTES) {
          setMediaError("Voice note exceeded 1.5 MB. Try a shorter recording.");
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === "string") {
            setPendingMedia({
              kind: "audio",
              name: `voice-note-${Date.now()}.webm`,
              mime: blob.type || "audio/webm",
              dataUrl: reader.result,
            });
          }
        };
        reader.readAsDataURL(blob);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setRecordSeconds(0);
      recordTimerRef.current = setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setMediaError("Microphone permission denied.");
    }
  };

  const stopRecording = () => {
    if (recordTimerRef.current) {
      clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    setRecording(false);
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!draft.trim() && !pendingMedia) || !selectedContact || !meId) return;
    setSending(true);
    setMediaError("");

    const trimmed = draft.trim();
    const bodyPayload = pendingMedia
      ? `${MEDIA_PREFIX}${JSON.stringify({ ...pendingMedia, text: trimmed || undefined })}`
      : trimmed;

    const supabase = createClient();
    const { error: sendError } = await supabase.from("messages").insert({
      sender_id: meId,
      recipient_id: selectedContact.id,
      body: bodyPayload,
    });

    if (sendError) {
      setMediaError(`Failed to send message: ${sendError.message}`);
      setSending(false);
      return;
    }

    await supabase.from("notifications").insert({
      user_id: selectedContact.id,
      title: "New Direct Message",
      body: previewMessageBody(bodyPayload).slice(0, 80),
      target_url: `${roleHomePath(selectedContact.role as UserRole)}/messages`,
    });

    setDraft("");
    setPendingMedia(null);
    setEmojiOpen(false);
    setSending(false);
    await load();
  };

  if (loading) return <p className="text-[13px] text-[var(--text-muted)]">Loading messages...</p>;

  return (
    <div className="flex h-[calc(100vh-8.5rem)] min-h-[540px] flex-col">
      <div className="grid min-h-0 flex-1 overflow-hidden rounded-[10px] border border-[var(--border)] bg-[var(--surface)] md:grid-cols-[310px_1fr]">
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
                  <UserAvatar
                    avatarId={c.avatar_id}
                    name={c.full_name}
                    username={c.username}
                    sizeClass="h-9 w-9"
                    textClass="text-[11px]"
                  />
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
                        {last ? previewMessageBody(last.body) : roleLabel(c.role)}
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
              <div className="flex items-center gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-4 py-3">
                <UserAvatar
                  avatarId={selectedContact.avatar_id}
                  name={selectedContact.full_name}
                  username={selectedContact.username}
                  sizeClass="h-9 w-9"
                  textClass="text-[11px]"
                />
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
                    No messages yet. Say hello below or attach a project screenshot/voice note.
                  </p>
                ) : (
                  thread.map((m, idx) => {
                    const isMe = m.sender_id === meId;
                    const dayLabel = formatDayLabel(m.created_at);
                    const prevDay = idx > 0 ? formatDayLabel(thread[idx - 1].created_at) : null;
                    const showDivider = idx === 0 || dayLabel !== prevDay;
                    const { media, text } = parseMessageBody(m.body);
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
                            {media?.kind === "image" && (
                              <div className="mb-1.5 overflow-hidden rounded-[8px] border border-black/15">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={media.dataUrl}
                                  alt={media.name}
                                  className="max-h-56 w-auto max-w-full object-contain"
                                />
                              </div>
                            )}

                            {media?.kind === "file" && (
                              <a
                                href={media.dataUrl}
                                download={media.name}
                                className={`mb-1.5 flex items-center gap-2 rounded-[8px] border px-2.5 py-1.5 text-[12px] ${
                                  isMe
                                    ? "border-white/25 bg-white/10 text-white hover:bg-white/20"
                                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-hover)]"
                                }`}
                              >
                                <FileText className="h-4 w-4 shrink-0" />
                                <span className="max-w-[180px] truncate font-medium">
                                  {media.name}
                                </span>
                                <Download className="ml-auto h-3.5 w-3.5 shrink-0 opacity-80" />
                              </a>
                            )}

                            {media?.kind === "audio" && (
                              <div className="mb-1.5">
                                <p className="mb-1 font-mono text-[10px] opacity-80">
                                  🎤 Voice note
                                </p>
                                <audio
                                  controls
                                  src={media.dataUrl}
                                  className="h-8 max-w-[230px]"
                                />
                              </div>
                            )}

                            {text && <p className="whitespace-pre-wrap">{text}</p>}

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

              {/* Attachment & Error Preview Strip */}
              {(pendingMedia || mediaError) && (
                <div className="border-t border-[var(--border)] bg-[var(--bg)] px-3 py-2">
                  {mediaError && (
                    <p className="text-[11px] text-[#EF4444]">{mediaError}</p>
                  )}
                  {pendingMedia && (
                    <div className="flex items-center justify-between gap-2 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-[12px]">
                      <div className="flex items-center gap-2 truncate">
                        {pendingMedia.kind === "image" && (
                          <ImageIcon className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                        )}
                        {pendingMedia.kind === "file" && (
                          <FileText className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                        )}
                        {pendingMedia.kind === "audio" && (
                          <Mic className="h-3.5 w-3.5 shrink-0 text-[#27A644]" />
                        )}
                        <span className="truncate font-medium">{pendingMedia.name}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPendingMedia(null)}
                        className="rounded p-0.5 text-[var(--text-muted)] hover:text-[var(--text)]"
                        title="Remove attachment"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Composer */}
              <form
                onSubmit={sendMessage}
                className="relative flex items-center gap-1.5 border-t border-[var(--border)] bg-[var(--surface)] p-2.5"
              >
                {/* Hidden File Inputs */}
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    handleFilePick(e.target.files?.[0], "image");
                    e.target.value = "";
                  }}
                />
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  onChange={(e) => {
                    handleFilePick(e.target.files?.[0], "file");
                    e.target.value = "";
                  }}
                />

                {/* Emoji Picker */}
                <div className="relative" ref={emojiRef}>
                  <button
                    type="button"
                    onClick={() => setEmojiOpen((v) => !v)}
                    title="Insert emoji"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-[6px] border border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)] hover:text-[var(--text)]"
                  >
                    <Smile className="h-4 w-4" />
                  </button>
                  {emojiOpen && (
                    <div className="absolute bottom-11 left-0 z-30 grid w-56 grid-cols-8 gap-1 rounded-[8px] border border-[var(--border)] bg-[var(--surface)] p-2 shadow-lg">
                      {EMOJIS.map((em) => (
                        <button
                          key={em}
                          type="button"
                          onClick={() => setDraft((d) => `${d}${em}`)}
                          className="flex h-7 w-7 items-center justify-center rounded hover:bg-[var(--surface-hover)]"
                        >
                          {em}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Attach Files Menu (Image + Document) */}
                <div className="relative" ref={attachRef}>
                  <button
                    type="button"
                    onClick={() => setAttachOpen((v) => !v)}
                    title="Attach image or file"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-[6px] border border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)] hover:text-[var(--text)]"
                  >
                    <Paperclip className="h-4 w-4" />
                  </button>
                  {attachOpen && (
                    <div className="absolute bottom-11 left-0 z-30 w-44 rounded-[8px] border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-lg">
                      <button
                        type="button"
                        onClick={() => {
                          setAttachOpen(false);
                          imageInputRef.current?.click();
                        }}
                        className="flex w-full items-center gap-2 rounded-[6px] px-2.5 py-2 text-left text-[12px] hover:bg-[var(--surface-hover)]"
                      >
                        <ImageIcon className="h-3.5 w-3.5 text-[#38BDF8]" />
                        <span>Attach Image</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAttachOpen(false);
                          fileInputRef.current?.click();
                        }}
                        className="flex w-full items-center gap-2 rounded-[6px] px-2.5 py-2 text-left text-[12px] hover:bg-[var(--surface-hover)]"
                      >
                        <FileText className="h-3.5 w-3.5 text-[var(--accent)]" />
                        <span>Attach Document</span>
                      </button>
                    </div>
                  )}
                </div>

                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={`Message ${selectedContact.full_name || selectedContact.username}...`}
                  className="h-9 min-w-0 flex-1 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[13px] outline-none focus:border-[var(--accent)]"
                />

                {/* Audio Voice Note (on right side near Send) */}
                <button
                  type="button"
                  onClick={recording ? stopRecording : startRecording}
                  title={recording ? "Stop recording" : "Record voice note"}
                  className={`inline-flex h-9 items-center justify-center gap-1 rounded-[6px] border px-2.5 text-[11px] font-medium transition ${
                    recording
                      ? "border-[#EF4444]/40 bg-[#EF4444]/15 text-[#EF4444]"
                      : "border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)] hover:text-[var(--text)]"
                  }`}
                >
                  {recording ? (
                    <>
                      <Square className="h-3.5 w-3.5 fill-current" />
                      <span className="font-mono">{recordSeconds}s</span>
                    </>
                  ) : (
                    <Mic className="h-4 w-4" />
                  )}
                </button>

                <button
                  type="submit"
                  disabled={sending || (!draft.trim() && !pendingMedia)}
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
