# ZIATA — Unified employee and contractor authentication

## Live entrypoints
- Shared sign in: https://zakhoapp.github.io/ZIATA/login.html
- Shared registration: https://zakhoapp.github.io/ZIATA/register.html
- Old contractor sign in / registration URLs redirect to the shared pages; the contractor register redirect preselects contractor type.
- Existing employees retain their profile approval and `user_permissions` authorization model.

## New registration flow
1. User picks **فەرمانبەر** (employee) or **کومپانیا بەلێندەراتی** (contractor).
2. Contractors must enter their company name (2–200 characters). Client validation and the `handle_new_user()` trigger both enforce this.
3. `auth.signUp()` creates the identity. The existing profile creation trigger is preserved; if contractor was selected it also creates one `ziata_contractor_registration_requests` row with the requested name.
4. Request table has RLS; only the requester and admins can read the record. A requested name alone never authorizes project access.
5. In `contractor-management.html`, admins see pending requests and verify the company against the project catalogue. Assigning an account via `ziata_contractor_memberships` remains an admin-only operation.

## Unified sign-in routing
`ziata_account_destination()` is a SECURITY DEFINER RPC callable by authenticated users only, always evaluated for `auth.uid()`:
1. **Enabled membership + active company** → `contractor-portal.html`.
2. **Contractor registration request but no active membership** → `contractor-pending.html`.
3. **Approved employee profile** → `index.html` (employee modules still determined by existing permissions).
4. Otherwise → `pending.html`.

`ziata-auth.js` uses this RPC after sign in and for existing sessions on the shared login. The employee dashboard redirects contractor members to the contractor portal. No authority is derived from account type stored in user-editable metadata.

## Validation
- Confirm registration shows contractor name input only for contractor, and requires it.
- Confirm employee sign-in goes to the original dashboard with the same permissions.
- Confirm active contractor membership leads to contractor portal.
- Confirm newly registered contractor without admin-approved membership sees the pending page and cannot see projects.
- Confirm admin sees the requested company name before assigning a verified company.
- Confirm old contractor-login and contractor-register links redirect correctly.

## Security notes
- Contractor registration requests do not insert into `ziata_contractor_memberships`.
- Contractor projects are still isolated by existing `ziata_contractor_my_projects_v2()` and the user's approved membership.
- `ziata_account_destination()` is revoked for anonymous users.
- No old user accounts or permission assignments are modified by this release.
