# ZIATA — Contractor Push Notifications and Targeted Announcements

## Contractor portal
- `contractor-portal.html` shows a notification card with browser push opt-in and a private inbox, rendered by `ziata-contractor-notifications.js`.
- Browser push uses the existing ZIATA service worker `/ZIATA/sw.js`, the public VAPID key from `ziata-push-config.js`, and the existing `ziata_push_subscriptions` table.
- A new INSERT RLS policy allows an authenticated user with an enabled membership at an active contractor company to subscribe; employee policies are unchanged.
- `ziata_contractor_notices()` is a security-invoker RPC (authenticated only), limited to `auth.uid()`, enabled membership and active company, which returns only the calling user's announcement recipients. Existing RLS also applies.
- Inbox supports refresh, unread counts, mark read, archive. User must opt in to browser push; messages still appear in the inbox if push is denied/unavailable.
- `notification.html` now allows company members to view their own announcement detail using the existing recipient RLS; the back link returns to the contractor portal.

## Admin targeting
- Original announcement editor in `admin.html` now includes:
  - `all`: approved employees (existing scope)
  - `selected`: selected approved employees
  - `contractors_all`: all users with enabled company membership and an active company
  - `contractors_selected`: members of explicitly selected company IDs, validated on the server
  - `everyone`: approved employees plus enabled contractor members
- `ziata-v58-admin.js` fetches selectable companies and account counts from the existing `ziata-announcements` function, and submits the company IDs.
- Edge Function `ziata-announcements` was expanded in place (v21), preserving original privilege checks for administrators and delegated notification senders, existing web-push/VAPID delivery and original announcement tables.
- Server expands company IDs to user IDs from the membership table, checks company `active` and membership `enabled`, validates requested IDs are actual active companies, deduplicates recipients, and creates per-user announcement recipient rows. Client-supplied user IDs cannot be used to target unapproved or unrelated recipients.
- Contractor approval is defined by membership plus active company; their `profiles.status` need not equal `approved` because contractor accounts use the separate company approval workflow.

## Verification checklist
1. Admin selects **all companies** and sees only current enabled company members in recipient count.
2. Admin selects one company and confirms other companies get no inbox item.
3. Contractor registers push from HTTPS/PWA, grants permission, and receives a push upon an admin send.
4. Contractor inbox shows message even when notification permission was denied.
5. Contractor opens browser notification and sees its detail; unauthorized account cannot open it.
6. Existing employee all/selected targeting and employee push still work.
7. On iOS, web push requires adding the site to Home Screen; supported devices/browsers and notification permission are necessary.

No live announcement was sent by implementation or verification.
