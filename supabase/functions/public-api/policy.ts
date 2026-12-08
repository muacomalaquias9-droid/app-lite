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
  "comment-audio": {
    bucket: "chat-media",
    scope: "write:comments",
    maxBytes: 20 * 1024 * 1024,
    mimeTypes: ["audio/mpeg", "audio/mp4", "audio/wav", "audio/ogg", "audio/webm", "audio/aac", "audio/x-m4a"],
  },
  "comment-image": {
    bucket: "chat-media",
    scope: "write:comments",
    maxBytes: 20 * 1024 * 1024,
    mimeTypes: ["image/jpeg", "image/png", "image/webp", "image/gif"],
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
  if (typeof purpose !== "string" || !Object.prototype.hasOwnProperty.call(uploadRules, purpose)) return null;
  if (typeof contentType !== "string") return null;

  const key = purpose as UploadPurpose;
  const type = contentType.split(";")[0].trim().toLowerCase();
  const rule = uploadRules[key];
  const size = typeof fileSize === "number" ? fileSize : Number(fileSize);

  if (!rule.mimeTypes.includes(type as never)) return null;
  if (!Number.isSafeInteger(size) || size <= 0 || size > rule.maxBytes) return null;

  return { ...rule, contentType: type, fileSize: size };
}

export type MediaKind = "text" | "image" | "video" | "audio";

function mediaKindFromMime(value: unknown): Exclude<MediaKind, "text"> | null {
  if (typeof value !== "string") return null;
  const mime = value.split(";")[0].trim().toLowerCase();
  if (mime.startsWith("image/")) return "image";
  if (mime.startsWith("video/")) return "video";
  if (mime.startsWith("audio/")) return "audio";
  return null;
}

function mediaKindFromUrl(value: unknown): Exclude<MediaKind, "text"> | null {
  if (typeof value !== "string") return null;
  try {
    const path = new URL(value).pathname.toLowerCase();
    const extension = path.slice(path.lastIndexOf(".") + 1);
    if (["jpg", "jpeg", "png", "webp", "gif", "avif"].includes(extension)) return "image";
    if (["mp4", "webm", "mov", "m4v"].includes(extension)) return "video";
    if (["mp3", "m4a", "wav", "ogg", "aac", "opus"].includes(extension)) return "audio";
  } catch {
    return null;
  }
  return null;
}

export function resolveMessageType(requested: unknown, contentType: unknown, mediaUrl: unknown): MediaKind | null {
  const inferred = mediaKindFromMime(contentType) || mediaKindFromUrl(mediaUrl);
  if (typeof requested === "string") {
    const value = requested.trim().toLowerCase();
    if (value === "photo") return inferred && inferred !== "image" ? null : "image";
    if (value === "image" || value === "video" || value === "audio") {
      return inferred && inferred !== value ? null : value;
    }
    if (value === "text" || value === "media") {
      if (mediaUrl) return inferred;
      return value === "text" ? "text" : null;
    }
    const requestedMimeKind = mediaKindFromMime(value);
    if (requestedMimeKind) return inferred && inferred !== requestedMimeKind ? null : requestedMimeKind;
  }
  if (inferred) return inferred;
  return mediaUrl ? null : "text";
}

export function resolveStoryMediaType(requested: unknown, contentType: unknown, mediaUrl: unknown): Exclude<MediaKind, "text"> | null {
  const inferred = mediaKindFromMime(contentType) || mediaKindFromUrl(mediaUrl);
  if (typeof requested === "string") {
    const value = requested.trim().toLowerCase();
    const alias = value === "photo" ? "image" : value;
    if (alias === "image" || alias === "video") return inferred && inferred !== alias ? null : alias;
    const requestedMimeKind = mediaKindFromMime(value);
    if (requestedMimeKind === "image" || requestedMimeKind === "video") {
      return inferred && inferred !== requestedMimeKind ? null : requestedMimeKind;
    }
  }
  return inferred === "image" || inferred === "video" ? inferred : null;
}

export function hasCommentPayload(content: unknown, mediaUrl: unknown, audioUrl: unknown): boolean {
  return (typeof content === "string" && content.trim().length > 0) ||
    (typeof mediaUrl === "string" && mediaUrl.trim().length > 0) ||
    (typeof audioUrl === "string" && audioUrl.trim().length > 0);
}

export function hasApiScope(scopes: unknown, required: string): boolean {
  if (!Array.isArray(scopes)) return false;
  if (scopes.includes(required)) return true;
  // Existing app keys predate dedicated comment/group upload scopes.
  return (required === "write:comments" || required === "write:groups") && scopes.includes("write:messages");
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

export function ownsPublicStorageUploadUrl(
  value: unknown,
  supabaseUrl: string,
  bucket: string,
  ownerId: string,
  purpose: string,
): boolean {
  if (!ownsPublicStorageUrl(value, supabaseUrl, bucket, ownerId)) return false;
  try {
    const url = new URL(value as string);
    const base = new URL(supabaseUrl);
    const basePath = base.pathname.replace(/\/$/, "");
    const expectedPrefix = `${basePath}/storage/v1/object/public/${bucket}/${ownerId}/${purpose}/`;
    return decodeURIComponent(url.pathname).startsWith(expectedPrefix);
  } catch {
    return false;
  }
}