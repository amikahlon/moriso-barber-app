-- ─────────────────────────────────────────────────────────────
-- 002: bookings for walk-in / phone customers without an account
-- ─────────────────────────────────────────────────────────────
-- Lets the admin book a "guest": a typed name (and an optional phone)
-- instead of a registered user.
--
--   * customer_id becomes optional.
--   * New columns: guest_name, guest_phone.
--   * A check makes every booking have EXACTLY ONE of:
--       - a registered customer (customer_id), or
--       - a guest name (guest_name, not blank).
--
-- Additive only: every existing booking keeps its customer and already
-- satisfies the new rule. Nothing is deleted or rewritten.
--
-- ORDER MATTERS: run this BEFORE deploying the server version that uses it.
-- The new server reads these columns, so it would fail against the old table.
-- The old server keeps working after this runs.
--
-- Run by hand in the Supabase SQL editor. Safe to run more than once.

alter table public.bookings
  alter column customer_id drop not null;

alter table public.bookings
  add column if not exists guest_name text,
  add column if not exists guest_phone text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'bookings_customer_or_guest'
      and conrelid = 'public.bookings'::regclass
  ) then
    alter table public.bookings
      add constraint bookings_customer_or_guest check (
        (customer_id is not null and guest_name is null and guest_phone is null)
        or
        (customer_id is null
          and nullif(btrim(guest_name), '') is not null
          and char_length(guest_name) <= 100
          and (guest_phone is null or char_length(guest_phone) <= 20))
      );
  end if;
end $$;

-- ROLLBACK (only if needed). Guest bookings cannot exist without the new
-- columns, so they must be removed first. Check how many there are:
--   select count(*) from public.bookings where customer_id is null;
-- Then:
--   alter table public.bookings drop constraint if exists bookings_customer_or_guest;
--   delete from public.bookings where customer_id is null;
--   alter table public.bookings alter column customer_id set not null;
--   alter table public.bookings drop column if exists guest_name, drop column if exists guest_phone;
