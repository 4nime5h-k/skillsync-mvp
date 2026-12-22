"use client";

import { useEffect, useState } from "react";

export const AVATAR_COLORS: Record<string, string> = {
  "avatar-1": "bg-[#5E6AD2] text-white",
  "avatar-2": "bg-[#27A644] text-white",
  "avatar-3": "bg-[#F0BF00] text-[#08090A]",
  "avatar-4": "bg-[#38BDF8] text-[#08090A]",
  "avatar-5": "bg-[#D946EF] text-white",
};

interface UserAvatarProps {
  avatarId?: string | null;
  avatarUrl?: string | null;
  name?: string | null;
  username?: string | null;
  sizeClass?: string;
  textClass?: string;
  borderClass?: string;
}

export function UserAvatar({
  avatarId,
  avatarUrl,
  name,
  username,
  sizeClass = "h-9 w-9",
  textClass = "text-[11px]",
  borderClass = "border border-[var(--border)]",
}: UserAvatarProps) {
  const source = avatarUrl ?? avatarId;
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    queueMicrotask(() => setImgError(false));
  }, [source]);

  const isImage =
    !imgError &&
    typeof source === "string" &&
    (source.startsWith("data:image/") ||
      source.startsWith("http://") ||
      source.startsWith("https://"));

  const initials = (name || username || "U")
    .split(" ")
    .map((p) => p[0])
    .filter(Boolean)
    .join("")
    .slice(0, 2)
    .toUpperCase();

  if (isImage) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={source}
        alt={name || username || "User avatar"}
        onError={() => setImgError(true)}
        className={`${sizeClass} shrink-0 rounded-full object-cover ${borderClass}`}
      />
    );
  }

  const colorCls = AVATAR_COLORS[source || "avatar-1"] || AVATAR_COLORS["avatar-1"];

  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-full font-mono font-semibold ${sizeClass} ${textClass} ${colorCls} ${borderClass}`}
    >
      {initials || "U"}
    </div>
  );
}
