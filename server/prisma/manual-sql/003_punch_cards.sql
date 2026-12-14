-- ─────────────────────────────────────────────────────────────
-- 003: punch cards (כרטיסיית ניקובים)
-- ─────────────────────────────────────────────────────────────
-- After a haircut the admin punches the customer's card by hand. A full
-- card (PUNCH_CARD_SIZE in src/common/constants, currently 10) means the
-- next haircut is free; it stays full until the admin redeems it, which
-- resets it to 0.
--
--   * users.punch_count: the current number of punches. The upper bound
--     lives in the server code (so the card size can change without SQL);
--     the database only guarantees it never goes below 0.
--   * punch_card_events: every punch and redemption, who made it, the
--     booking it was for (optional) and whether it was undone. Undoing marks
--     the event (undone_at) instead of deleting it, so the history stays.
--   * A booking can be punched once: a partial unique index ignores undone
--     punches, so a punch made by mistake can be undone and redone.
--
-- Additive only: existing users start at 0, nothing is rewritten.
--
-- ORDER MATTERS: run this BEFORE deploying the server version that uses it.
-- The new server reads users.punch_count on every request, so it would fail
-- against the old table. The old server keeps working after this runs.
--
-- Run by hand in the Supabase SQL editor. Safe to run more than once.

alter table public.users
  add column if not exists punch_count integer not null default 0;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'users_punch_count_not_negative'
      and conrelid = 'public.users'::regclass
  ) then
    alter table public.users
      add constraint users_punch_count_not_negative check (punch_count >= 0);
  end if;
end $$;

create table if not exists public.punch_card_events (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.users (id) on delete cascade,
  type        text not null check (type in ('punch', 'redeem')),
  booking_id  uuid references public.bookings (id) on delete set null,
  created_by  uuid references public.users (id) on delete set null,
  undone_at   timestamptz,
  created_at  timestamptz not null default now()
);

create index if not exists idx_punch_card_events_user_created
  on public.punch_card_events (user_id, created_at desc);

create unique index if not exists punch_card_events_booking_once
  on public.punch_card_events (booking_id)
  where type = 'punch' and booking_id is not null and undone_at is null;

-- The app reads and writes this table only through the server, which
-- connects as the database owner and is not affected by RLS. Turning RLS on
-- with no policies keeps the table closed to direct access through the
-- Supabase client keys.
alter table public.punch_card_events enable row level security;

-- ROLLBACK (only if needed; the punch history is lost):
--   drop table if exists public.punch_card_events;
--   alter table public.users drop constraint if exists users_punch_count_not_negative;
--   alter table public.users drop column if exists punch_count;
