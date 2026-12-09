# Tahanan Rentals — Apartment Rental Management System

A calm, readable web app that replaces a handwritten rental notebook for a small
apartment business of 11–20 rooms. It keeps rooms, tenants, rental agreements and
monthly rent payments in one place, and does the arithmetic for you.

Built for an elderly owner: large type, plain labels, few steps, clear statuses and
Philippine peso formatting.

## What it does

- **Dashboard** — rooms, occupancy, active tenants, money collected this month,
  outstanding balances, rent due soon, tenants with balances, recent payments.
- **Rooms** — add and edit rooms, set monthly rent, see who is staying, filter by
  status, assign a tenant, view details. One active tenant per room is enforced.
- **Tenants** — register tenants (optionally assigning a room immediately), search,
  separate active and former tenants, full profile with payment history and
  agreement history, and end an agreement without deleting anything.
- **Payments** — rent due per month, record full or partial payments, derive the
  status from the records, keep every transaction, and browse all transactions.
- **Reports** — monthly rent charged, collected, outstanding, paid and unpaid tenant
  lists, occupancy summary and the month's payment record. Printable / save as PDF.
- **Settings** — administrator profile, data source status, sample data reset.

## Tech stack

- React 18 + TypeScript + Vite
- Tailwind CSS with a custom palette; shadcn-style components built on Radix UI
- Lucide icons
- Supabase (PostgreSQL + Auth) for the real backend
- Row Level Security policies in `supabase/schema.sql`

## Running it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # type-check + production build
npm run typecheck  # types only
```

### Optional sample data (no database needed)

Sample records are development fixtures and are only used when they are requested
explicitly with `VITE_USE_SAMPLE_DATA=true` in `.env.local`. They are generated in the
browser and stored in `localStorage`, so every button, form and filter can be tried
without touching a real database, and they are labelled as sample data throughout
(banner, settings, login screen).

Without Supabase settings and without this flag the app shows a setup screen with the
steps for connecting a project, instead of pretending to have records.

Sample login:

```
Email:    admin@tahanan.ph
Password: tahanan123
```

Sample data is clearly separated from real data: it lives in
`src/lib/sample-data.ts` + `src/data/sampleRepository.ts` and is never sent anywhere.

### Connecting the real Supabase database

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run `supabase/schema.sql`. It creates:
   - `users`, `rooms`, `tenants`, `rental_contracts`, `rental_periods`, `payments`
   - primary/foreign keys, check constraints, unique indexes
   - a partial unique index preventing two active tenants in one room
   - triggers for `updated_at`, room-occupancy sync and auth user profiles
   - the `rental_period_balances` view that derives paid / partial / unpaid / overdue
   - Row Level Security policies for every table
3. Create the administrator login under **Authentication → Users** (email + password).
   The `on_auth_user_created` trigger creates the matching profile row with
   `is_admin = false`. Promote it once in the SQL editor:

   ```sql
   update public.users
      set is_admin = true
    where email = 'owner@example.com';
   ```

   Until an account is promoted it can sign in but sees nothing: RLS refuses every
   rental record, and the app sends it back to the login screen with an explanatory
   message. Public sign-ups can be left on without risk — a new account is never an
   administrator — but turning them off under **Authentication → Providers → Email**
   is still recommended.
4. Copy `.env.example` to `.env` and fill in the Project URL and the publishable key
   (older projects call it the "anon" key). Both are in the project's **Connect**
   dialog, or under **Settings → API Keys** — the older **Settings → API** page no
   longer exists:

   ```
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your-key
   ```

   New projects show a **publishable key** (`sb_publishable_…`). Supabase retires the
   older "anon" key in early 2027, so the app reads `VITE_SUPABASE_PUBLISHABLE_KEY`
   first and falls back to `VITE_SUPABASE_ANON_KEY` for existing projects. Set one of
   them; if both are set, the publishable key wins.

5. Restart `npm run dev` (or rebuild). The app switches to the real database, the
   sample banner disappears and payment history is now persistent.
6. In **Authentication → URL Configuration**, set the Site URL to the deployed app and
   add `https://your-domain/reset-password` (plus `http://localhost:3000/reset-password`
   for local work) to the Redirect URLs. Password recovery emails link back to this
   page, and Supabase refuses redirects that are not allowlisted.

Only the **publishable key** (or the legacy **anon key**) belongs in the browser. The
**secret** / **service-role** key must never be added to this project; RLS protects the
records instead.

## Database schema and relationships

Six tables in the `public` schema, plus one derived view. `public.users` is a profile
for an account in Supabase's `auth.users`; the rest hold the rental records.

```mermaid
erDiagram
  AUTH_USERS ||--|| USERS : "has profile"
  ROOMS ||--o{ RENTAL_CONTRACTS : "is rented through"
  TENANTS ||--o{ RENTAL_CONTRACTS : "signs"
  RENTAL_CONTRACTS ||--o{ RENTAL_PERIODS : "bills monthly"
  RENTAL_PERIODS ||--o{ PAYMENTS : "is settled by"
```

- `rental_contracts.tenant_id → tenants.id` and `room_id → rooms.id` use
  `on delete restrict`, so a tenant or room with history cannot be deleted by accident.
- `rental_periods.rental_contract_id → rental_contracts.id` uses `on delete cascade`.
- `payments.rental_period_id → rental_periods.id` uses `on delete restrict`; payments are
  never removed when an agreement ends.
- Unique partial indexes allow only one `active` contract per room and per tenant.
- `rental_period_balances` is a `security_invoker` view on top of those tables that
  derives `amount_paid`, `balance` and `payment_status` (`paid`, `partial`, `unpaid`,
  `overdue`). No table stores a payment status.
- `users.is_admin` is what RLS checks. It can only be changed with SQL run by the project
  owner: the `authenticated` role is granted `update (full_name, email)` only, so an
  account cannot promote itself. New profiles default to `is_admin = false`.

## Authentication and access

- Sign-in uses Supabase Auth (email + password). A sample login is used when the app
  runs on sample data.
- Only `/login` is public. Every other route is wrapped in a protected route that
  redirects signed-out visitors to the login page.
- Signing in also requires an administrator profile. A session whose profile is missing
  or not promoted is rejected instead of showing an empty app.
- RLS is the second layer: `anon` has no table privileges at all, and `authenticated`
  users can only touch rental records when `public.is_administrator()` is true. Each user
  can read and update only their own profile row.
- The browser only ever holds the public publishable key (or the legacy anon key) and
  the signed-in user's JWT.

### Password recovery

- **"Forgot password?"** on the sign-in page opens `/forgot-password`. The administrator
  enters their email and `supabase.auth.resetPasswordForEmail` sends the recovery email.
  The page reports success even for an unknown address, so it cannot be used to discover
  which emails have accounts.
- The email links to `/reset-password`, which checks the recovery session and asks for
  the new password twice. The new password needs at least 8 characters with a letter and
  a number; mismatches and weak passwords are explained inline.
- On success the password is updated with `supabase.auth.updateUser`, the recovery session
  is signed out, and the administrator returns to `/login?reset=1` with a confirmation.
- Expired or already-used links show a clear message with a link to request a new one.
- Reset emails use Supabase's built-in mailer unless custom SMTP is configured in the
  Supabase dashboard. The built-in mailer is rate limited and intended for testing.

## Business rules

- **Payment status is derived, never stored.** It comes from `amount_due`, the sum of
  payment transactions and the due date:
  - `Paid` — payments cover the amount due.
  - `Overdue` — the due date passed and a balance remains.
  - `Partially Paid` — something was paid, a balance remains, not yet due.
  - `Unpaid` — nothing paid, not yet due.
- Partial payments are supported; the balance recalculates automatically.
- A rental month is only ever Paid when its balance reaches zero.
- Payments are append-only. Recording a payment adds a transaction; earlier
  transactions are not overwritten. The modal prevents overpaying a period.
- Ending an agreement sets `end_date` and `status = 'ended'`, frees the room and
  keeps the agreement, its rent records and payments for history.
- One active tenant per room and one active room per tenant are enforced by the
  interface *and* by unique partial indexes in PostgreSQL.
- Rent records ("rental periods") are created automatically for every active
  agreement from its start month up to the current month.
- `recorded_by` stores the administrator name on each payment.

## Project structure

```
src/
  components/
    layout/        AppShell, Sidebar, Topbar, navigation config
    shared/        StatCard, badges, empty states, page header, confirm dialog
    ui/            Button, Card, Input/Select/Textarea, Modal, Tabs, Table, Toast
  data/
    AuthProvider.tsx        session + sign in/out (Supabase Auth or sample)
    DataProvider.tsx        loads records, exposes mutations
    repository.ts           repository interface shared by both backends
    sampleRepository.ts     localStorage-backed sample data (preview mode)
    supabaseRepository.ts   real Supabase reads/writes through RLS
  features/
    rooms/          room form, assign-tenant, room details
    tenants/        tenant form, end-agreement
    payments/       record-payment modal
  lib/
    types.ts        domain types
    operations.ts   pure mutations + validation (sample backend)
    selectors.ts    occupancy, balances, month summaries
    status.ts       derived payment status + labels
    format.ts       peso + Philippine date helpers
    sample-data.ts  realistic demo dataset
  pages/            Login, Dashboard, Rooms, Tenants, Tenant profile,
                    Payments, Reports, Settings, NotFound
supabase/schema.sql full PostgreSQL schema, view, triggers and RLS policies
```

## Design system

| Colour | Hex | Use |
| --- | --- | --- |
| Pale Blue | `#EFFAFD` | App background |
| Royal Blue | `#4A8BDF` | Primary buttons, active navigation |
| Eggplant | `#A0006D` | Secondary accents, active indicators |
| White | `#FFFFFF` | Cards, tables, forms |
| Dark Navy | `#1E293B` | Text and headings |
| Light Blue | `#DCEFFC` | Selected / highlighted surfaces |
| Muted Gray | `#64748B` | Secondary text |
| Border Gray | `#E2E8F0` | Borders and dividers |
| Success / Warning / Error | `#16A34A` / `#F59E0B` / `#DC2626` | Payment and room status |

Base font size is 16px, inputs and buttons are 44px tall, and every icon that carries
meaning is paired with a text label.

## Known limitations

- Reports can be printed or saved as PDF through the browser print dialog; there is
  no CSV export.
- Rent records are generated up to the current month, so a payment intended for a
  future month can only be recorded once that month begins.
- Payments are append-only by design; there is no edit or void action yet. A mistaken
  amount should be corrected by recording an adjustment in the notes and, where
  needed, updating the record in Supabase.
- Email changes in Settings update the `users` profile only; the sign-in email is
  managed in Supabase Auth. Send a password reset from `/forgot-password` if the sign-in
  email must be changed.

## Verification status

- **Verified locally (simulated backend):** the schema in `supabase/schema.sql` was
  applied twice to PostgreSQL 17 with the Supabase `auth` schema and `anon` /
  `authenticated` roles stubbed. 22 checks passed, covering constraints, triggers, the
  derived balances view and RLS for anon, non-admin and admin accounts.
- **Verified locally (app):** type-check and production build pass; the new forgot-password
  and reset-password screens and the setup screen were rendered in the browser under
  sample/configuration modes. Password validation and auth error messages were exercised
  as plain functions.
- **Not yet tested live:** administrator sign-in, invalid-password handling, sign-out,
  session persistence after refresh, recovery email delivery, password reset and real
  database reads/writes all require a configured Supabase project. No Supabase credentials
  are present in this workspace, so none of those flows have been run against Supabase.
