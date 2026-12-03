# Project architecture
- Keep direct and group messages in their existing separate tables and merge them only in the conversations view, because each has distinct membership and message rules.
- Use the existing follows relationship to populate group invitations, because followers and following are already the social graph of record.
- Route API media uploads through authenticated, short-lived signed Storage uploads instead of proxying file bytes through the Edge Function, so large files upload directly while server credentials stay private.