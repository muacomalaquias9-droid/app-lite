export const uploadRules = {
  "chat-image": {
    bucket: "chat-media",
    scope: "write:messages",
    maxBytes: 50 * 1024 * 1024,
    mimeTypes: ["image/jpeg", "image/png", "image/webp", "image/gif"],
  },
  "chat-video": {
    bucket: "chat-media",
    scope: "write:messages",
    maxBytes: 50 * 1024 * 1024,
    mimeTypes: ["video/mp4", "video/webm", "video/quicktime"],
  },
  "chat-audio": {
    bucket: "chat-media",
    scope: "write:messages",
    maxBytes: 50 * 1024 * 1024,
    mimeTypes: ["audio/mpeg", "audio/mp4", "audio/wav", "audio/ogg", "audio/webm", "audio/aac", "audio/x-m4a"],
  },
  "group-image": {
    bucket: "chat-media",
    scope: "write:groups",
    maxBytes: 50 * 1024 * 1024,
    mimeTypes: ["image/jpeg", "image/png", "image/webp", "image/gif"],
  },
  "group-video": {
    bucket: "chat-media",
    scope: "write:groups",
    maxBytes: 50 * 1024 * 1024,
    mimeTypes: ["video/mp4", "video/webm", "video/quicktime"],
  },
  "group-audio": {
    bucket: "chat-media",
    scope: "write:groups",
    maxBytes: 50 * 1024 * 1024,
    mimeTypes: ["audio/mpeg", "audio/mp4", "audio/wav", "audio/ogg", "audio/webm", "audio/aac", "audio/x-m4a"],
  },
  "story-image": {
    bucket: "stories",
    scope: "write:stories",
    maxBytes: 50 * 1024 * 1024,
    mimeTypes: ["image/jpeg", "image/png", "image/webp", "image/gif"],
  },
  "story-video": {
    bucket: "stories",
    scope: "write:stories",
    maxBytes: 50 * 1024 * 1024,
    mimeTypes: ["video/mp4", "video/webm", "video/quicktime"],
  },
  "story-audio": {
    bucket: "stories",
    scope: "write:stories",
    maxBytes: 50 * 1024 * 1024,
    mimeTypes: ["audio/mpeg", "audio/mp4", "audio/wav", "audio/ogg", "audio/webm", "audio/aac", "audio/x-m4a"],
  },
  "comment-audio": {
    bucket: "chat-media",
    scope: "write:comments",
    maxBytes: 20 * 1024 * 1024,
    mimeTypes: ["audio/mpeg", "audio/mp4", "audio/wav", "audio/ogg", "audio/webm", "audio/aac", "audio/x-m4a"],
  },
  "profile-avatar": {
    bucket: "avatars",
    scope: "write:profile",
    maxBytes: 10 * 1024 * 1024,
    mimeTypes: ["image/jpeg", "image/png", "image/webp"],
  },
} as const;

export type UploadPurpose = keyof typeof uploadRules;

export function resolveUploadSpec(purpose: unknown, contentType: unknown, fileSize: unknown) {
  if (typeof purpose !== "string" || !(purpose in uploadRules)) return null;
  if (typeof contentType !== "string") return null;

  const key = purpose as UploadPurpose;
  const type = contentType.split(";")[0].trim().toLowerCase();
  const rule = uploadRules[key];
  const size = typeof fileSize === "number" ? fileSize : Number(fileSize);

  if (!rule.mimeTypes.includes(type as never)) return null;
  if (!Number.isSafeInteger(size) || size <= 0 || size > rule.maxBytes) return null;

  return { ...rule, contentType: type, fileSize: size };
}

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export function safeUploadName(value: unknown): string {
  const name = typeof value === "string" ? value : "upload";
  const safe = name.normalize("NFKC").replace(/[^a-zA-Z0-9._-]/g, "_").replace(/^\.+/, "").slice(-80);
  return safe || "upload";
}

export function canViewProfile(
  isPublic: boolean | null | undefined,
  viewerId: string | null,
  ownerId: string,
  followsOwner: boolean,
): boolean {
  return viewerId === ownerId || isPublic !== false || followsOwner;
}

export function ownsPublicStorageUrl(
  value: unknown,
  supabaseUrl: string,
  bucket: string,
  ownerId: string,
): boolean {
  if (typeof value !== "string" || value.length > 2048) return false;
  try {
    const url = new URL(value);
    const base = new URL(supabaseUrl);
    if (url.origin !== base.origin || url.search || url.hash) return false;
    const path = decodeURIComponent(url.pathname);
    if (path.split("/").some((part) => part === "." || part === "..")) return false;
    const basePath = base.pathname.replace(/\/$/, "");
    const prefix = `${basePath}/storage/v1/object/public/${bucket}/${ownerId}/`;
    return path.startsWith(prefix) && path.length > prefix.length;
  } catch {
    return false;
  }
}