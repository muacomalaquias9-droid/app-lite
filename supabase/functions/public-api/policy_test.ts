import {
  canViewProfile,
  hasApiScope,
  hasCommentPayload,
  isUuid,
  ownsPublicStorageUploadUrl,
  ownsPublicStorageUrl,
  resolveMessageType,
  resolveStoryMediaType,
  resolveUploadSpec,
  safeUploadName,
} from "./policy.ts";

function assertEqual(actual: unknown, expected: unknown) {
  if (actual !== expected) throw new Error(`Expected ${String(expected)}, received ${String(actual)}`);
}

function assert(condition: boolean, message: string) {
  if (!condition) throw new Error(message);
}

Deno.test("upload policies accept supported chat images and enforce the file cap", () => {
  const valid = resolveUploadSpec("chat-image", "image/jpeg", 1024);
  assertEqual(valid?.bucket, "chat-media");
  assertEqual(valid?.scope, "write:messages");
  assertEqual(resolveUploadSpec("chat-image", "image/jpeg", 50 * 1024 * 1024 + 1), null);
  assertEqual(resolveUploadSpec("chat-image", "text/html", 1024), null);
});

Deno.test("story and profile uploads stay in their designated public buckets", () => {
  assertEqual(resolveUploadSpec("story-video", "video/mp4", 2048)?.bucket, "stories");
  assertEqual(resolveUploadSpec("story-audio", "audio/mpeg", 2048), null);
  assertEqual(resolveUploadSpec("profile-avatar", "image/webp", 2048)?.bucket, "avatars");
  assertEqual(resolveUploadSpec("profile-avatar", "image/gif", 2048), null);
  assertEqual(resolveUploadSpec("unknown", "image/jpeg", 10), null);
});

Deno.test("private profiles are visible only to the owner or a follower", () => {
  assertEqual(canViewProfile(false, null, "owner", false), false);
  assertEqual(canViewProfile(false, "owner", "owner", false), true);
  assertEqual(canViewProfile(false, "follower", "owner", true), true);
  assertEqual(canViewProfile(true, null, "owner", false), true);
});

Deno.test("media URLs must belong to the authenticated user's folder", () => {
  const base = "https://project.example";
  assert(ownsPublicStorageUrl(
    "https://project.example/storage/v1/object/public/chat-media/user-1/chat-audio/a.mp3",
    base,
    "chat-media",
    "user-1",
  ), "the owner's upload should be accepted");
  assertEqual(ownsPublicStorageUrl(
    "https://project.example/storage/v1/object/public/chat-media/user-2/chat-audio/a.mp3",
    base,
    "chat-media",
    "user-1",
  ), false);
  assertEqual(ownsPublicStorageUrl(
    "https://attacker.example/storage/v1/object/public/chat-media/user-1/a.mp3",
    base,
    "chat-media",
    "user-1",
  ), false);
});

Deno.test("media URLs must match the signed upload purpose", () => {
  const base = "https://project.example";
  assertEqual(ownsPublicStorageUploadUrl(
    "https://project.example/storage/v1/object/public/chat-media/user-1/chat-image/a.jpg",
    base,
    "chat-media",
    "user-1",
    "chat-image",
  ), true);
  assertEqual(ownsPublicStorageUploadUrl(
    "https://project.example/storage/v1/object/public/chat-media/user-1/chat-image/a.jpg",
    base,
    "chat-media",
    "user-1",
    "chat-audio",
  ), false);
});

Deno.test("profile fields and conversation identifiers receive strict validation", () => {
  assertEqual(isUuid("875c4b46-b89f-4d7f-9f2d-c2a46217d56a"), true);
  assertEqual(isUuid("875c4b46-b89f-4d7f-9f2d-not-a-uuid"), false);
  assertEqual(safeUploadName("../../photo one.png"), "photo_one.png");
});

Deno.test("chat API uses database message types and infers media aliases", () => {
  assertEqual(resolveMessageType("media", "video/mp4", "https://cdn.example/clip.mp4"), "video");
  assertEqual(resolveMessageType("photo", "image/jpeg", "https://cdn.example/photo.jpg"), "image");
  assertEqual(resolveMessageType("media", null, "https://cdn.example/voice.mp3"), "audio");
  assertEqual(resolveMessageType("text", null, null), "text");
  assertEqual(resolveMessageType("image", "video/mp4", "https://cdn.example/clip.mp4"), null);
});

Deno.test("Stories accept only database-supported image and video types", () => {
  assertEqual(resolveStoryMediaType(null, "image/jpeg", null), "image");
  assertEqual(resolveStoryMediaType("video", "video/mp4", null), "video");
  assertEqual(resolveStoryMediaType(null, null, "https://cdn.example/story.jpg"), "image");
  assertEqual(resolveStoryMediaType("photo", "image/jpeg", null), "image");
  assertEqual(resolveStoryMediaType("audio", "audio/mpeg", null), null);
});

Deno.test("comments accept media-only payloads and existing keys keep comment/group access", () => {
  assertEqual(hasCommentPayload("", "https://cdn.example/photo.jpg", null), true);
  assertEqual(hasCommentPayload("", null, "https://cdn.example/audio.mp3"), true);
  assertEqual(hasCommentPayload("  ", null, null), false);
  assertEqual(hasApiScope(["write:messages"], "write:comments"), true);
  assertEqual(hasApiScope(["write:messages"], "write:groups"), true);
});