# Moriso: Mobile Design

Source of truth for UI decisions. Read before building or changing a screen.
Written by mobile-taste (reads, dials) and mobile-design-system (tokens). Status: **proposal,
shown as the `/preview` demo; not yet approved for the shipped screens.**

## App Read

APP READ: service-booking utility for the customers of one neighborhood barbershop (Hebrew
speakers in Israel), calm premium language, leaning iOS-native chrome (NativeTabs, SF
Symbols, system font) with branded content.
platforms: iOS first-class (App Store) · Android best-effort (not shipped) · web none
posture: iOS-first
offline: banner + cached next booking when the screens move to real data

## Dials

- `DESIGN_EXPRESSION: 6`: "premium" pulls to 7-9, "Apple glass / native" pulls to 1-3.
  Resolved at branded-native: chrome stays native, brand lives in content.
- `MOTION_INTENSITY: 4`: press feedback and state transitions only. No decorative loops.
- `VISUAL_DENSITY: 3`: airy; one task per section.

Signature element per screen: at most one. Home: the next booking on liquid glass, time in
the display style.

## Nav Read (customer app, `app/(app)`)

```
NAV READ
platforms: iOS first-class (Android: Material bottom navigation)
tabs (5): בית · קביעת תור · התורים שלי · כרטיסייה · פרופיל   (NativeTabs, listed in reverse so בית is on the right)
app/(app)/
  home         בית          the only screen for guests
  booking      קביעת תור    sign-in required
  my-bookings  התורים שלי   sign-in required
  punch-card   כרטיסייה     sign-in required; the punch card (ticket / loyalty icon)
  profile      פרופיל       sign-in required; sign-out lives here
tab bar: liquid glass (iOS 26), minimizeBehavior onScrollDown, tint = accent
guests: no tab bar at all; home only (`Slot`), tabs appear after sign-in
admin: its own NativeTabs (`app/(admin)`): יומן · ימי עבודה · לקוחות · הגדרות; "הגדרות"
  (route `more`: services, hours, alerts, business details) is a stack with a back
  capsule. See Admin below
android back: default
max taps to any core screen: 1
```

The drawer was replaced by the tab bar (design review FINDING-001, approved). Every
screen owns its title as a large title inside `Page` (no navigator header). On web,
NativeTabs renders as a top strip (web fallback, not a target).

### Home (`/preview`, the one remaining sketch)
Language: cream page, Apple liquid glass on the two "act here" surfaces (the next
booking and the quick-booking panel), solid white objects with soft shadows for
everything else, no outlines. Signature: the next booking on glass over the real shop.
Top to bottom:
- `ShopBackdrop`: the shop photo (`assets/images/barber.webp`) full-bleed behind the top
  62% of the screen, the way hotel and restaurant apps open on their space. `BrandBar`:
  the coffee logo (112x31) on a floating liquid-glass capsule pinned under the status bar
  (iOS 26 floats top controls instead of drawing a bar); content scrolls beneath it.
  One gradient: a faint cream wash at the very top and a melt into the page under the
  glass card. Status bar dark.
  The photo stretches on pull-down and
  scrolls at 0.67x (UI thread; the drift is off under Reduce Motion). Tried and rejected:
  coffee logo on a light veil (lost in the lights), logo in a glass capsule, logo inside the
  card, a cream band above the photo, the photo in a rounded frame, a cream logo over a
  dark scrim, a cream halo behind the logo, a stepped progressive-blur header.
- `NextBookingHero` + `BarberUpdates` as one block. Hero: white capsule buttons with soft
  shadows; "add to calendar" turns into a green "added" state (success haptic); "manage
  booking" opens the booking, touch and hold opens the native iOS menu (`Link.Menu`).
  Updates: notes from the barber (`GET /alerts/active`) as a swipeable strip of cards right
  under the booking, the next card peeking; the card in focus is full size and the others
  ease back (scroll-driven scale 0.94 and fade, UI thread, off under Reduce Motion); dots
  below; a "new" badge on notes from the last 24 hours. Hidden when there are none.
Below the hero block the page is quiet on purpose: flat white surfaces on cream, radius
md, no shadows, hairline separators, no solid coffee element.
- Quick booking was removed (2026-12, user request): the page books through the services
  list and the booking tab only. (`QuickBook` deleted; `useQuickBookTimes` stays for the
  invitation card's "nearest free time" line.) Earlier rejected versions of it: a glass panel
  with solid-coffee chips and time tiles (three brown masses), two-column service tiles.
- `ServicesGrid` "השירותים שלנו": a price list in one inset group, hairline rows with a
  barbershop SF Symbol (scissors, comb, mustache, figure.child, paintbrush), name, the
  shop's description in up to 3 lines (`GroupRow subtitleLines`), and the price, with a
  chevron. Tapping a row opens the booking tab with that service picked (guests go to
  sign-in). While online booking is switched off, a plain notice ("ההזמנה באפליקציה סגורה
  כרגע", book by phone) sits above the list and the rows are not tappable.
- `ShopSection` with no section title, closing the page: three Apple Maps-style action
  tiles (icon over label: navigate / call / Instagram), then one group with the open
  status (unfolds the week's hours) and the address. Instagram uses the brand glyph from
  Ionicons (no SF Symbol exists), the single exception to one icon family. A filled version
  (FontAwesome 6 `square-instagram`) was tried and rejected: the outline stays.

### Punch card (`app/(app)/punch-card.tsx`, `src/features/punch-card`)
Signature: the card as a physical object, a coffee wallet card (ID-1 ratio 1.586, radius lg,
hero shadow) with the white logo, "כרטיסיית ניקובים", 2 x 5 holes read from the top right,
and "7 מתוך 10". Empty hole: a faint dashed ring; the last one a solid ring with a gift.
Punched: a solid stamp with scissors that lands like a stamp (scale 1.45 to 1, 320ms ease-out),
staggered 70ms on the first render only; later punches land at once. Full card: the gift stamp
wears a halo and one sweep of light crosses the card (rare tier, the delight budget). Tap flips
the card (rotateY, 560ms timed ease-in-out, selection haptic; not a spring: its settling tail
left the text soft for a moment. At rest the visible face has no transform at all) to "איך זה עובד" in three short lines; under Reduce
Motion it crossfades and nothing stamps or shines. Under the card: `PunchProgress`, "נותרו לך 3 ניקובים עד לתספורת חינם" as one
typographic block on a white sheet: a thin coffee display numeral, a hairline, then three
short lines (muted lead, "ניקובים" title w800, coffee "עד לתספורת חינם" with a small gift).
Full card: a coffee gift in the numeral's place, "הכרטיסייה מלאה / התספורת הבאה / עלינו"
(`remainingCopy`). Tried and rejected: a "next punch" stamp card. With an upcoming booking:
one small line under it, "התור הבא: <date> · <time>" (opens "התורים שלי") on the right and
a coffee "+ תור נוסף" on the left. Without one: a secondary "קביעת התור הבא" /
"קביעת התור החינמי". No primary
button here: the coffee card is the screen's one coffee mass. Refetched on every focus (the
barber punches in the shop) and on pull. Loading: a card-shaped muted placeholder. Error:
InlineMessage with "נסה שוב". Data: `GET /punch-cards/me` (server 003_punch_cards.sql).

## Design System

Two layers. Screens import only from these two; no hex values or ad-hoc sizes in screens.

```
src/theme/            the rules (tokens), no React components
  colors.ts           palettes.light / palettes.dark, ColorTokens
  typography.ts       type scale, fontScaleLimit
  layout.ts           space, screenPadding, sectionGap, radius, touchTarget, row metrics
  elevation.ts        soft / raised / hero shadows
  motion.ts           easing, duration, pressSpring, selectTransition, layoutTransition
  haptics.ts          haptics.select / confirm / success / error
  index.ts            everything above + useTheme()
src/ui/               the kit, built only from src/theme
  ThemedText          all text: variant + tone (+ chrome for capped Dynamic Type)
  PressableScale      press feedback for anything tappable that is not a list row
  Glass               regular / clear / accent, with blur and solid fallbacks
  Surface             flat white sheet for non-list content (pickers, forms)
  Group, GroupRow, GroupSeparator   inset-grouped lists
                      a control on a pressable row (toggle, call) goes in `trailingAction`, never
                      `trailing`: a button inside a button is unreachable to VoiceOver
  SectionHeader       section title + optional text action
  Button              primary (coffee glass, one per screen) / secondary (white capsule)
  Chip                quiet selectable option, fires the selection haptic
  Badge, StatusDot    small labels; status lights
  ActionTile          icon-over-label tiles (navigate / call / Instagram)
  TextField           label above, white box, coffee outline on focus, helper or
                      inline error below, `optional` mark, `password` show/hide
  Notice              inline form-level error (never Alert)
  SegmentedControl    iOS-style switch between 2-3 peers, sliding thumb
  SelectTile          one time or day in a radiogroup (caption, value, footnote), coffee outline when picked
  TilePlaceholders    empty tiles in a row of choices while it loads
  InlineMessage       a quiet empty/failed line in place of content, with one plain action
  Page, PageSection   the screen shell: cream ScrollView, safe areas, keyboard, pull to
                      refresh, large title (+ optional header slot); PageSection = small
                      muted label over one container. TAB_BAR_CLEARANCE for tab screens
                      Page title (user request, Dec 2026): the brand's two weights, as in
                      GuestHero: words up to the last w200 primary, the last word w800
                      coffee ("התורים שלי", a one-word title is all coffee), tracking
                      -0.6, chrome-bounded (1.3x). Rejected: plain w700 black (generic).
                      Shared as `BrandTitle`; `SectionHeader` uses it at title size (lead
                      w300), e.g. "השירותים שלנו" on home.
  Sheet               a self-contained edit task: iOS page sheet (swipe to dismiss),
                      Android full-screen modal; title right, close (xmark) left
  IconButton          small round action inside a row (call, cancel, remove), 44pt hit area
  Toggle              the platform Switch in brand colors (coffee track)
```
Button also has `variant="plain"` (text links, quiet alternatives) and `loading`.

Legacy: none. The gold `src/constants`, `src/components/common`, `ScreenHeader` and
`assets/images/logo.png` were deleted once the last screen migrated, along with the
`/preview` sketch and the `zustand` package. `expo-linear-gradient` stays (`ShopBackdrop`
uses the one gradient).

### Composition rules (how a screen is built)
- Page: cream `background`, horizontal padding `screenPadding` (20), sections `sectionGap`
  (32) apart, each section = `SectionHeader` + one container, header-to-content gap 12.
- Containers: lists in `Group` (hairline rows, pressed rows highlight, never scale);
  everything else in `Surface`. Both flat white, radius md, no shadow. No card stacks:
  one container per section.
- One signature element per screen (home: the next-booking glass card over the photo).
- One solid coffee element per screen: the `Button variant="primary"`. Selection is never
  solid coffee: chips get a soft fill, tiles a coffee outline.
- Glass budget: the hero (`clear`), floating chrome (`regular`), the primary action
  (`accent`). Never on groups or surfaces.
- Shadows only on things that float: secondary buttons and badges on glass (`soft`),
  floating cards (`raised`), the hero (`hero`).
- Icons: SF Symbols (expo-symbols) only, naked (never in tinted chips), accent or muted.
  Import `SymbolView` from `src/ui`, never from `expo-symbols`: the wrapper draws the
  matching Material Symbol on Android (a plain SF name draws nothing there). A new SF
  Symbol needs its Material pair in `src/ui/Symbol.tsx`.
  Exception: brand glyphs with no symbol (Instagram via Ionicons).
- Safe areas, iOS: native. Page and home scroll views use
  `contentInsetAdjustmentBehavior="automatic"`, with no manual top or bottom inset padding.
  UIKit insets the content below the status bar and above the tab bar or home indicator during
  layout: nothing shifts when a tab opens, and the refresh spinner lands under the status bar.
  At rest the offset is `-statusBar`, so code that scrolls (booking) or reads the offset
  (home's backdrop) accounts for it. Home uses the same native insets.
  Android has no such behavior: there the insets are padding, from `useScreenInsets`
  (`src/hooks`), never `useSafeAreaInsets` in a tab. Each NativeTabs tab has its own
  SafeAreaProvider: a tab shown for the first time measures while still detached and reports
  a top inset of 0 for a frame. The hook never goes below the window's launch insets (the app
  is portrait-only).
- Copy: Hebrew, right-aligned, no em-dashes, no exclamation voice.

### Migration (page by page)
For each screen: rebuild it from `src/ui` against these rules, delete its gold-only
helpers when nothing else uses them, verify light mode on web and device, then note it
here. Order to be decided per screen with the user.

Migrated:
- Booking (`app/(app)/booking.tsx`), one page in decision order under small muted section
  labels (the iOS grouped-list header, not titles): "שירות", a single-choice Group (name and
  price only, the picked one in coffee with a check); "מתי", one sheet holding a month calendar (`DayCalendar`, Sunday on the right, in the
  booking-tool convention (Cal.com): bookable = filled `surfaceMuted` tile (radius sm) with a
  bold number, picked = solid coffee tile, closed = gray number with no shape, past = fainter
  gray crossed by one diagonal stroke; today = coffee ring, coffee number and a small
  "היום" tag hanging off the tile's lower edge (rows 12 apart to leave it room). No legend. Rejected: a coffee tint with a ring for
  today, and a coffee-outlined white circle with crossed-out past days and "היום" under today
  (both unclear); arrows only between months that have an open day; first
  open day preselected. Replaced the sideways day strip at the user's request), a
  hairline, and the free times as one flat grid, 4 per row, no day-part grouping, earliest
  top right (built as explicit row-reverse rows of 4 with zero-basis cells, not a wrapping
  row-reverse: the wrap rendered left to right on the user's device); then
  "הוספת הערה לספר" (a plain link that unfolds the note field) and `BookingSubmit`, the one
  primary action: disabled and naming what is missing; once ready, a white sheet with the
  full day (headline), service + price (muted), the time large in coffee, and a short
  "קביעת התור" button under it (rejected: summary and price packed inside the button, it
  truncated the day). No
  service lengths anywhere in the customer app, home included (user decision). Picking a service scrolls to "מתי"; picking
  a time scrolls to the action. Errors inline (`Notice`), never Alert. A lost time (it drops
  out of the 15-second slot refresh, the server answers 409, or the clock passes it) clears
  the time, fires the error haptic, scrolls back to "מתי" and shows a cream `Notice` above
  the times ("השעה 15:00 נתפסה" / "כבר עברה"); the button reads "בחר שעה אחרת" until a new
  pick (`useBookingFlow().lost`); a saved-but-unparsed reply says to check my-bookings. Success
  replaces the form with `BookingConfirmed` (no modal); leaving the tab resets it. Home opens
  this tab with `?serviceId=`. State and data: `useBookingFlow`; services: `useActiveServices`;
  formatting: `src/features/booking/model.ts`. Removed: the gold `ServiceCard`, `DatePicker`,
  `TimeSlotGrid`, the `DayStrip` and the zustand booking store (`zustand` later removed from package.json).
- Customer home (`app/(app)/home.tsx`), the `/preview` sketch on real data. View models
  and formatting live in `src/features/home/model.ts` (services, alerts, countdown, day
  labels, booking errors); the nearest free time (invitation card) comes from `useQuickBookTimes` (first 3
  open days, same slots cache keys as the booking screen, at most 8 times). Hero states:
  a placeholder slab while bookings load, the next booking (navigate + manage; long-press
  menu on iOS cancels after a destructive Alert; under the buttons a quiet row: "ועוד N
  תורים" (right, links to my-bookings) and a small "+ קביעת תור נוסף" (left, opens the booking
  tab; hidden while online booking is closed)), a
  "no booking" slab for a signed-in customer (`InviteHero`), and a guest slab (`GuestHero`, below). Quick booking
  books in place (`useCreateBooking`: confirm haptic, then success or error haptic + inline
  `Notice`; 409 refetches the times); guests get the service strip and one coffee
  "התחברות לקביעת תור" (open days need sign-in); `isBookingEnabled: false` shows a closed
  note. The shop section shows only what settings hold (navigate, call, Instagram,
  address). Dropped from the sketch for lack of data: opening hours (no customer hours
  endpoint) and "add to calendar" (no calendar package). Pull to refresh refetches the
  page's queries.
  Greeting (user request, an exception to the no-greeting-header tell): the hero card's
  first line is "בוקר טוב / צהריים טובים / ערב טוב / לילה טוב" (05/12/17/21) and the
  customer's first name, title size, with the countdown badge
  beside it and a muted label under it ("התור הבא שלך"). No emoji, no exclamation. It lives
  in the glass, not on the photo (text on the photo was rejected earlier). Signed in, no booking:
  `InviteHero`, deliberately simple. Under the greeting, "אין לך תור קרוב"; then one warm
  line in large title, "הכיסא מחכה לך"; one muted sentence with the nearest free time when
  known ("יש מקום פנוי מחר ב-10:30."), otherwise "בוחרים שעה ונשמור לך מקום."; one secondary
  "קביעת תור" button to the booking tab. Rejected, in order: the nearest time in coffee
  display type with two buttons (not inviting enough); the barber's illustrated portrait
  with three time tiles (too much); the headline "מתי נתראה?".
  Hero makeover (user request, Dec 2026): `HeroHeader` = the greeting in `BrandTitle` (title size:
  "ערב טוב," thin, the first name bold coffee), a small coffee label (caption w700) under it.
  The next booking sits on the glass as a white ticket (`BookingTicket`): display time with
  the coffee countdown badge beside it, the day under it, a dashed tear line, the service with
  scissors on the stub, and the shop's contacts (navigate, call) as two small round icons on
  the stub's end. Under the ticket one quiet line of type, no boxes: "ניהול תורים ‹" (with
  "· עוד N" muted; Link, long-press cancel menu) right, "+ תור נוסף" left. Rejected: a row of
  four white action tiles (cluttered). InviteHero's line
  "הכיסא מחכה לך" uses `BrandTitle`.
  Guests: `GuestHero` (user request, Dec 2026): "ברוכים הבאים" in large title between two coffee hairlines (the logo's "— BARBER SHOP —"), "ברוכים" thin (200) and "הבאים" bold coffee,
  and two full-width buttons: coffee primary "הרשמה" and a white "התחברות". Rejected: the blank
  --:-- booking layout with a greeting (a guest has no booking), an explanation with three perks,
  and a headline with a sub-line (both too much text).
- Launch (splash). Native splash (`app.json`, expo-splash-screen): cream `#F7F2EC`, the
  coffee logo `assets/splash-logo.png` at width 180. It is held until the session is known
  (`useSplashHandoff` in the root layout, at most 2.5s), then fades out in 350ms (iOS).
  Anything still loading shows `LaunchScreen` (`src/features/launch`): the same cream and
  logo at the same size and center, so the handoff is invisible, plus a muted spinner that
  fades in only after 800ms. Used by the auth gates (`app/index`, the `(app)`, `(auth)`,
  `(admin)` layouts). Native splash changes show only in a new build, not in
  Expo Go.
- Auth (`app/(auth)`: login, register), in the home screen's language. The layout owns
  the scene: the shop photo full-bleed (`ShopBackdrop`, same drift and stretch), the brand
  capsule (`BrandBar`), and one regular-glass card (radius lg, hero shadow) that rises
  once on open (FadeInDown 520ms ease-out). In the card: a `SegmentedControl`
  (התחברות / הרשמה, sliding white thumb, selection haptic) that `router.replace`s between
  the two routes, so only the form swaps (FadeIn 220ms) while the photo and card stay and
  the card eases to its new height (`layoutTransition`). "המשך כאורח" is a quiet link
  under the card (the app is browse-first). Rejected first pass: a flat cream page with a
  small wordmark and title (read as empty and generic).
  Conventions: labels above fields; required fields unmarked, optional ones marked
  "(לא חובה)" and placed last; the password rule shown up front; keyboard "next" chains
  the fields and the last one submits; email uses `textContentType="username"` +
  `autoComplete="email"`, passwords `password`/`current-password` on login and
  `newPassword`/`new-password` on register (iOS Keychain autofill and strong-password
  suggestions); show/hide password; validation inline under each field; a server error
  as a `Notice` with an error haptic. No "forgot password" (no server endpoint yet).
  Birth date: three number fields (day, month, year) that auto-advance; the form value
  stays `YYYY-MM-DD`. Schemas, hooks and API calls unchanged. `ShopBackdrop` and
  `BrandBar` moved to `src/features/brand` (shared by home and auth).

- My bookings (`app/(app)/my-bookings.tsx`): `Page` with pull to refresh. An agenda in the
  Calendar pattern, kept light: one white sheet per booking.
  - The date as a typographic stack on the right, 48 wide, no box: short weekday (muted
    caption), the day number at 28 w300, short month (muted caption).
  - A vertical hairline, then "HH:mm · service" (headline w500) and the countdown (muted
    footnote).
  - The nearest booking: its day number and "התור הקרוב · ..." in coffee.
  - Rejected as too heavy: a solid coffee date box with a 34pt number and a bold 22pt time.
  - A hairline, then a quiet centered destructive footnote "ביטול התור" (Alert confirm; an inline
    `Notice` if it fails).
  - Under the list, a plain "קביעת תור נוסף" (hidden while online booking is closed).
  Empty: a Surface with the one primary "קביעת תור". Loading: a placeholder Surface.
- Profile (`app/(app)/profile/index.tsx`, refreshed 2026-12-20, kept light): no header box.
  A centered identity on the cream background: an 80pt solid coffee disc with the initial in
  light 36pt onAccent type, inside a thin 1pt coffee halo ring (4pt gap), then the name (title)
  and the email (muted subhead). Rejected: a white disc with a thin coffee initial (too pale).
  "פרטים אישיים" read like a contact card: a naked coffee glyph (phone, envelope, gift), a muted
  caption label over the body value ("לא הוזן" muted). "חשבון" holds only "ניהול החשבון"
  (coffee glyph, chevron); sign-out stands alone in its own Group, centered: the logout glyph
  plus "התנתקות" in coffee w600, iOS Settings style. Older version below,
  for history: a header Surface (56px initial avatar, name, email),
  "פרטים אישיים" rows, a Group with sign-out, a small underlined muted caption link
  "מדיניות פרטיות" under it (not a row: needed, not prominent), and a
  quiet "מחיקת החשבון" text link (caption, muted at 70%, centered) 80pt below everything else.
  It opens `DeleteAccountSheet`: what is lost, "התנתקות במקום", and a delete button that stays
  disabled until the customer types "מחיקה". Changed 2026-12 after a full-width red row was
  mistaken for sign-out and an account was deleted by accident: never put deletion one tap
  (plus a system dialog) away, and never style it like sign-out.
- Admin (`app/(admin)`), redesigned 2026-12-14, reworked the same day (user: "not
  intuitive, not flowing like industry apps; no cancellation history; calendar and opening
  days as two separate pages"). Shell: NativeTabs listed in reverse so "יומן" is on the
  right: יומן (calendar, the first tab), ימי עבודה (calendar.badge.clock), לקוחות (person.2),
  הגדרות (gearshape; route `more`, renamed from "עוד" by the user). The old "היום" tab is
  folded into יומן, which opens on today. `AdminPage` = `Page` with tab-bar clearance;
  pages under הגדרות pass `back="more"` for a "‹ הגדרות" capsule above the large title.
  `Page` takes an `accessory` on the title's line (the "+" on יומן). Data:
  `src/features/admin/model.ts` (who a booking is for, clock math, `weekStart`,
  `freeWindows`, date ranges), keys in `constants/queryKeys.ts`, `useAdminCalendar` (GET
  /schedule/calendar) and `useAdminBookings` (GET /bookings?from&to, cancelled bookings
  dropped: the admin never sees cancellation history): one request each per range.
  - יומן (`app/(admin)/calendar.tsx`, `components/calendar/`), reworked again 2026-12-14
    (user: "cluttered, cramped, not separated"): fewer cards, more air, one bold move (the
    day bar). A coffee "+" beside the title (open, non-past days). `WeekStrip` sits straight
    on the cream page (no card): month label, "היום" capsule when away from this week,
    prev/next arrows, 7 days Sunday on the right (selected solid coffee, today ringed,
    closed muted, a coffee dot under days with bookings). Then `DayAgenda`:
    - Header: "היום" / "מחר" in coffee, the date as a title, the hours in one muted line
      ("· שעות מיוחדות" when custom).
    - A `SegmentedControl` "רשימה / לוח זמנים" (user picked the Google-style day view over the
      single overview bar, which read as unintuitive); the choice holds while moving between
      days. "לוח זמנים" = `DayGrid`: one card, hours down the right edge (80pt per hour,
      half-hour hairlines), working time white and off-hours muted, each booking a coffee
      block as tall as its length (name + time; the service too when 52pt+; past ones
      faded), blocks dashed and muted, a red now line with a dot on today. A tap on a
      booking opens it; a tap on free working time books at that quarter hour.
    - "רשימה" (the default): a 56pt time column, a thin rail with a dot per item, and the content.
      Bookings are their own white cards with space between them (name, service · length
      · מזדמן, note; a call `IconButton` on the card beside the open area, never nested;
      today's next has a coffee outline and "הבא"; past ones faded). Free gaps (10+ minutes)
      are a hollow dot and one muted line "פנוי · 45 דק׳" with a small coffee "הוספה".
      Blocks: a small muted square, "חסום עד 11:30". Today gets a red "עכשיו" row.
    - No bookings: "אין תורים ביום הזה" + "הוספת תור" (no bar, no free rows). Closed day:
      moon, "היום הזה סגור", its usual hours, "פתיחת היום" -> `OpenDaySheet`.
  - `BookingSheet`: title = customer, the time range large, the relative day; a Group (who,
    service · length · price, note); "התקשרות אל ..."; for registered customers from the
    day itself on, the punch inline (`useAdminPunchCard`): "ניקוב בכרטיסייה (4 מתוך 10)",
    "נוקב · ביטול הניקוב" while it is the card's latest action, "מימוש תספורת חינם" on a full
    card; "ביטול התור" as a plain destructive link (asks first; the sheet closes after).
  - ימי עבודה (`app/(admin)/work-days.tsx`, `components/work-days/`): `WorkDaysCalendar`
    month (1 back, 6 ahead; open = solid coffee, a dot under custom hours, closed = plain,
    today ringed, past faded and inert, legend) and one hint line. A tap acts at once:
    closed -> `OpenDaySheet`, open -> `DayHoursSheet`. No multi-day opening and no open-days
    count (both removed at the user's request).
  - Opening a day (`OpenDaySheet`): "פתיחת יום", the date, then one question as a radio
    Group: "השעות הרגילות" (the weekday's hours from the calendar's `defaultHours`) or
    "שעות אחרות ליום הזה" (unfolds `HoursEditor`). One request (POST /schedule/open-days).
  - An open day's settings (`DayHoursSheet`): working hours with "שינוי השעות" (editor,
    PUT /open-days/:id/hours) and "חזרה לשעות הקבועות" when custom. A 409 shows the server's
    `conflictingBookings` with "לשמור בכל זאת" or "לא לשמור". Blocks: list + `TimeRangeForm`;
    blocking over a booking asks first, and the server's list shows after. "סגירת היום" is
    a plain destructive link, disabled with the reason while bookings exist.
  - New booking (`components/booking/NewBookingSheet`, opened with `{date, time?}`): למי
    (`CustomerPicker`), service chips, אורך התור (±5 minutes, price unchanged), שעה (the free
    times for that length in `TimeGrid`, or "שעה אחרת" by hand; a tapped gap's time is
    chosen once the service is, or typed in if it isn't on the grid), note, primary
    "קביעת התור ב-10:30". POST /bookings/admin.
  - לקוחות: search field, then a Group (initial, name, "מנהל" badge, phone · punches ·
    joined month, call button). Without a search only the newest 40 show (the label says
    so). A customer row opens their punch card (`PunchCardSheet`); admins have none.
  - הגדרות (`app/(admin)/more/`): a centered identity block (the coffee logo, the admin's
    name as a title, a muted capsule "מנהל המספרה" with a seal); "קביעה באפליקציה" Toggle
    (isBookingEnabled; turning it off asks first); ניהול rows (שירותים, שעות קבועות, הודעות
    ללקוחות, פרטי העסק); sign-out; `AppCredit` at the very bottom. שעות קבועות
    (more/hours): the 7 weekdays, each opens `WeekdaySheet`.
  - Punch card (`src/features/admin/components/punch-cards`): `PunchCardSheet`, titled with
    the customer's name, shows the customer's own card (`PunchCardView flippable={false}`,
    footer "עוד N לתספורת חינם"), one primary action ("ניקוב"; "ניקוב אחרון, הכרטיסייה
    תתמלא" on the ninth; "מימוש תספורת חינם" on a full card), a plain muted undo for the
    latest action still in effect, a Notice with the server's message on failure, and
    "פעולות אחרונות" (10 rows; undone ones dimmed with "בוטל"). Entry point: a customer row
    in לקוחות (a booking punches inline in `BookingSheet`). Data: `useAdminPunchCard`.

### Safe choices (the category baseline, deliberately)
- System font (SF Hebrew), Apple text-style rhythm. Custom fonts would have to beat SF on
  Hebrew and Dynamic Type; nothing in the brief needs that.
- Native NativeTabs tab bar (liquid glass on iOS 26), SF Symbols as the only icon family.
- One warm-gray family, one accent, inset-grouped lists with hairlines, no card stacks.
- Platform radii, 4pt spacing, screen padding 20.

### Palette (semantic tokens)
| token | light | dark |
|---|---|---|
| background | `#F7F2EC` cream | `#17120E` |
| surface | `#FFFFFF` | `#221B16` |
| surfaceMuted | `#EFE7DE` | `#2C241E` |
| textPrimary | `#2A2019` | `#F4EDE6` |
| textMuted | `#8A7B6E` | `#A99A8C` |
| accent | `#6F4E37` coffee | `#C9A27E` latte |
| onAccent | `#FFFFFF` | `#1B140F` |
| border | `rgba(42,32,25,0.10)` | `rgba(244,237,230,0.12)` |
| destructive | `#B4463C` | `#E57A6E` |
| success | `#2F9E5B` (status only) | `#4CC77A` |
| glassTint / glassFallback | `rgba(255,252,248,0.35 / 0.82)` | `rgba(34,27,22,0.35 / 0.82)` |
| glassTintClear / glassFallbackClear (glass over a photo) | `rgba(255,252,248,0.14 / 0.56)` | `rgba(34,27,22,0.14 / 0.56)` |

Dark values exist from day one; the app is pinned to light (`app.json`
`userInterfaceStyle: "light"`) until dark mode is reviewed on device.

### Type scale (system font)
display 64/68 w200 tabular (max 1.2x) · largeTitle 34/41 w700 · title 22/28 w600 ·
headline 17/22 w600 · body 17/22 · subhead 15/20 · footnote 13/18 · caption 12/16 w500.
Chrome text (buttons, chips, section titles) caps at 1.3x; body text is unbounded.

### Spacing, shape, elevation
- space: 4 · 8 · 12 · 16 · 20 · 24 · 32 · 40; screen padding 20; section gap 32.
- Shape lock: sm 10 small fills · md 16 groups, surfaces, tiles · lg 24 hero and floating
  cards · capsule for buttons, chips and badges. `borderCurve: continuous` everywhere.
- Touch targets at least 44. Group rows at least 56, icon column 28.
- Elevation (boxShadow, both platforms on the new architecture): `soft`
  `0 2px 12px rgba(42,32,25,0.06)`, `raised` `0 6px 18px rgba(42,32,25,0.08)`, `hero`
  `0 18px 40px rgba(42,32,25,0.14)`.

### Haptics, motion
- Haptics (`haptics` in src/theme): `select` when a value changes (Chip fires it itself),
  `confirm` on a deliberate action, `success` / `error` for async results. Never on
  navigation, scrolling or plain taps; never the only feedback.
- Press: spring to 0.97 on the UI thread (`PressableScale`), scale only, off under Reduce
  Motion. List rows highlight instead.
- Selection color changes 160ms (`selectTransition`); unfolding content uses
  `layoutTransition` (260ms ease-out). Navigation transitions stay native.
- No decorative loops. The home photo's stretch, drift and the updates strip are the only
  scroll-linked motion.

### Data freshness (refresh)
TanStack Query's own mechanisms only (staleTime, refetchInterval, invalidation,
focusManager, onlineManager). No hand-rolled timers.
Rule: a refresh never shows a loading state. Cached data stays on screen while it refetches
(`isFetching`, never `isLoading`), and a failed refetch keeps the old data. Lists key by id,
and structural sharing leaves unchanged data alone, so nothing flickers or jumps.
- **Back from the background** (`src/lib/queryClient.ts`): AppState drives `focusManager`,
  so returning to the app refetches every active query that is stale.
- **Away 30 seconds or more** (`useRefreshOnResume`, `src/features/network`, mounted once in
  `app/_layout.tsx`):
  - What it covers: the customer's data, which is the barber's messages (`alerts`), settings,
    services, my booking and my punch card. They are invalidated with `cancelRefetch: false`.
  - What happens to it: the queries on screen refetch now. The rest refetch when their screen
    next subscribes.
  - No double request: it joins a fetch already running (the focus refetch, a poll) instead of
    sending a second one.
  - Shorter absences do nothing: a glance at a message, the control center.
  - Offline at that moment: `refetchType: "none"`. Nothing is sent, the queries are only marked
    stale, and `refetchOnReconnect` fetches them when the connection returns.
  - Not on the list: slots and open days, and the admin screens. Those keep their own rules
    (below).
- **Per query:**

  | Query | staleTime | Polls | Also |
  |---|---|---|---|
  | `alerts` (home notice board) | 1 min | every 3 min, only while home is in view | |
  | `settings` (booking open, business details) | 1 min | none | |
  | `my-booking` | 0 | every 1 min, only on the screen in view (`subscribed: isFocused`) | |
  | `punch-card/me` | 0 | none | refetched on every refocus (`useRefetchOnRefocus`) |
  | `slots`, `open-days` | 0, gcTime 0 | 15 s / 1 min while in view | refetched on mount, on focus ("always") and on refocus |
  | `booking-services` | 10 min | none | |
  | admin calendar / bookings | 30 s | bookings every 1 min | refetched on mount ("always") |
  | other admin lists | 2 to 5 min | none | |

  Every interval pauses in the background (`refetchIntervalInBackground` stays off).
- **Push notifications** (`useNotificationRouting`): an arriving notification invalidates
  what it is about, which is the punch card, my booking, and the admin bookings and calendar.
- **Pull to refresh:** home refetches all active queries, and the punch card refetches its
  card and the booking. The booking screen starts over: an empty form, and the services and open
  days refetched. Both use the screen's own `refreshing` state (not `isFetching`).
  The spinner's place: on Page screens, native (see Safe areas). On home (iOS) the logo
  capsule stays fixed, and the native spinner would land mid-photo. So the gesture stays the
  native RefreshControl, but its spinner is hidden (`tintColor` transparent). `BrandBar`
  shows a native ActivityIndicator tucked behind the capsule that slides out and fades in
  with the pull: `scrollY`, on the UI thread, fully out at 56pt. It turns while refreshing
  and tucks back when the content returns. Like the native one, once a refresh ends it
  shrinks away (scale 0.5, fade, 180ms) even while the finger still pulls, and returns only
  on the next pull from rest.
  Rejected: the capsule riding down with the pull, and a scroll area starting under the
  capsule (UIKit ignored the custom inset). Android: the native disc, `progressViewOffset`
  at the capsule's bottom edge.
- **Network** (`queryClient` defaults):
  - `networkMode: "always"`: with no connection a request fails at once, and the screen shows
    its error state with "נסה שוב".
  - Retries: two more tries on a dropped line, one on a timeout, none on a 4xx.
  - Mutations never retry.

### Risk register
1. **RISK: liquid glass on the hero, over the real shop photo.**
   gain: the Apple-glass signature exactly where the eye goes first.
   cost: glass needs a backdrop (the shop photo, 174KB; compress before release), is real
   only on iOS 26+, and needs blur and solid fallbacks (built into `Glass`).
2. **RISK: the booking time as a 64pt ultralight display numeral, no card title.**
   gain: reads in one glance, gives the screen its premium voice.
   cost: display text is bounded at 1.2x Dynamic Type; needs a device check at large sizes.
3. **RISK (user-approved): glass beyond the hero, limited to floating chrome (the brand
   capsule) and the primary action.** The quick-booking glass panel was replaced by a flat
   surface (it was cluttered).
   gain: the brand and the main action share the hero's material.
   cost: three glass recipes to keep consistent; fallbacks on Android and older iOS.
4. **RISK: coffee replaces gold as the brand accent.**
   gain: matches the new cream/brown logo and the calm premium read.
   cost: the shipped app and its App Store screenshots are gold; until migration the app
   carries two looks.

### Coherence notes
- Premium (expression 7-9) vs Apple-native (1-3): resolved at 6, native chrome.
- "Glass everywhere" (the brief's mood) vs mobile-taste 6.3 (no glass on cards): glass
  only in the budget above; everything else is flat white groups on cream.

### Developer credit
`AppCredit` (`src/features/brand`): the last thing on the admin הגדרות page only (removed
from the customer profile at the user's request). A short hairline, then one caption line "פיתוח: עמי כחלון · 052-552-2227", the phone
a small coffee link that dials. No "גרסת בטא" line (removed at the user's request).
