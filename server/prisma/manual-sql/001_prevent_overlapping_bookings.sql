
-- קובץ להוסיף הגדרה לסופהבייס כדי למנוע חפיפה של תורים פעילים 
-- עדיין לא מימשתי אותו. 
-- זה בסופהבייס עצמו, צריך לממש. 



-- ─────────────────────────────────────────────────────────────
-- 001: block overlapping ACTIVE bookings at the database level
-- ─────────────────────────────────────────────────────────────
-- The server already prevents double bookings (a lock per day inside a
-- transaction, see BookingsService.create). This constraint is a second,
-- independent safety net: even a bug or a manual edit cannot create two
-- active bookings that overlap in time on the same day.
--
-- NOT applied automatically. Run it by hand in the Supabase SQL editor.
-- It is safe to run more than once.
--
-- STEP 1: this must return ZERO rows. If it returns rows, resolve those
-- bookings first (cancel one of each pair), otherwise step 2 fails.
--
--   select a.id as booking_a, b.id as booking_b, a.booking_date,
--          a.start_time, a.end_time, b.start_time, b.end_time
--   from public.bookings a
--   join public.bookings b
--     on a.id < b.id
--    and a.booking_date = b.booking_date
--    and a.status = 'active' and b.status = 'active'
--    and a.start_time < b.end_time and a.end_time > b.start_time;
--
-- STEP 2: add the constraint.

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'bookings_no_overlapping_active'
      and conrelid = 'public.bookings'::regclass
  ) then
    alter table public.bookings
      add constraint bookings_no_overlapping_active
      exclude using gist (
        tsrange(booking_date + start_time, booking_date + end_time) with &&
      )
      where (status = 'active');
  end if;
end $$;

-- ROLLBACK (if ever needed):
--   alter table public.bookings drop constraint if exists bookings_no_overlapping_active;
