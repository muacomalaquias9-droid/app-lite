# Secure REST API updates

## What will change
- Add authenticated REST actions for direct and group messages, image/video/audio uploads, Stories, audio comments, and editing a user's name, username, biography, and avatar.
- Issue short-lived, user-owned upload URLs for the existing media buckets; validate purpose, file type, and declared size before issuing each URL.
- Enforce API-key scopes and bearer-session ownership on writes and private reads. Keep account data private and remove email/phone from public profile responses.
- Update the JavaScript SDK and API docs to use the public key plus the signed-in user's session; never ship the API secret in browser or mobile code.

## Validation
- Check the existing username restrictions and group membership rules remain enforced.
- Verify missing/invalid sessions, missing scopes, and cross-user message/profile access are rejected.
- Deploy the REST API function and confirm the preview reports a clean build.

## Technical details
- Extend the existing `public-api` Edge Function; keep direct messages in `messages` and group messages in `group_messages`.
- Use Supabase Storage signed upload URLs so large media uploads go directly to Storage rather than through the Edge Function.
- Keep `app-view-api`'s server-side secret flow separate from user-session API operations.