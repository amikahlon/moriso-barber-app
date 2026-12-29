import { Fragment, useState, type ReactNode } from "react";
import { Alert, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";

import type { CalendarDay, ConflictingBooking, HoursRange } from "../../../../api/schedule.api";
import { conflictingBookingsOf, serverErrorMessage } from "../../../../api";
import { haptics, space } from "../../../../theme";
import type { Booking } from "../../../../types";
import { Button, Group, GroupRow, GroupSeparator, Notice, PageSection, Sheet, Surface, ThemedText } from "../../../../ui";
import { useDayActions } from "../../hooks";
import { bookingsCount, customerName, dayTitle, isActive, overlaps, rangesText, rangeText } from "../../model";
import { RangeList } from "../hours/RangeList";
import { TimeRangeForm } from "../hours/TimeRangeForm";
import { WEEKDAYS } from "../hours/timeRange";
import { cleanHours, HoursEditor, hoursError } from "./HoursEditor";

const BLOCK_PRESETS = [
  { label: "הפסקה", start: "13:00", end: "14:00" },
  { label: "בוקר", start: "09:00", end: "12:00" },
];

/** Bookings the server says a change leaves out, waiting for the admin's OK. */
interface PendingHours {
  hours: HoursRange[];
  conflicts: ConflictingBooking[];
}

/**
 * One open day's settings: its working hours (the weekday's usual ones or
 * its own), blocks that close part of it, and closing it. When new hours
 * would leave bookings outside, the server's list is shown and the admin
 * decides; blocking over a booking asks first and names who is affected.
 */
export function DayHoursSheet({
  day,
  bookings,
  onClose,
}: {
  day: CalendarDay | null;
  /**
   * The day's bookings, or null while they are not known (still loading, or
   * the load failed). Unknown is never read as "none": closing the day waits.
   */
  bookings: Booking[] | null;
  onClose: () => void;
}) {
  const actions = useDayActions();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<HoursRange[]>([]);
  const [draftError, setDraftError] = useState<string>();
  const [pending, setPending] = useState<PendingHours | null>(null);
  const [failure, setFailure] = useState<string>();
  const [blockNote, setBlockNote] = useState<ConflictingBooking[] | null>(null);

  // A fresh sheet for every day. Adjusted during render, React's pattern for state that follows a prop.
  const [shownDate, setShownDate] = useState<string | undefined>(undefined);
  // Closing counts too (undefined), so reopening the same day starts fresh.
  if (day?.date !== shownDate) {
    setShownDate(day?.date);
    setEditing(false);
    setPending(null);
    setFailure(undefined);
    setBlockNote(null);
  }

  if (!day?.openDayId) return <Sheet visible={false} title="" onClose={onClose}>{null}</Sheet>;
  const openDayId = day.openDayId;
  const weekday = WEEKDAYS.find((d) => d.value === day.dayOfWeek)?.label ?? "";
  const bookingsKnown = bookings !== null;
  const active = (bookings ?? []).filter(isActive);

  const saveHours = (hours: HoursRange[], confirm = false) => {
    setFailure(undefined);
    actions.replaceHours.mutate(
      { openDayId, hours, confirm },
      {
        onSuccess: () => {
          haptics.success();
          setEditing(false);
          setPending(null);
        },
        onError: (error) => {
          const conflicts = conflictingBookingsOf(error);
          if (conflicts) {
            haptics.error();
            setPending({ hours, conflicts });
            return;
          }
          haptics.error();
          setFailure(serverErrorMessage(error, "השעות לא נשמרו. נסה שוב."));
        },
      },
    );
  };

  const submitDraft = () => {
    const hours = cleanHours(draft);
    setDraft(hours);
    const problem = hoursError(hours);
    setDraftError(problem);
    if (problem) {
      haptics.error();
      return;
    }
    saveHours(hours);
  };

  const backToUsual = () => saveHours([]);

  const addBlock = (range: HoursRange) => {
    const hit = active.filter((booking) => overlaps(booking, range));
    const run = () =>
      actions.addBlock.mutateAsync({ openDayId, ...range }).then((result) => {
        setBlockNote(result.conflictingBookings.length ? result.conflictingBookings : null);
      });
    if (hit.length === 0) return run();
    // Blocking over a booking does not cancel it: say who, and ask.
    return new Promise<boolean | void>((resolve, reject) =>
      Alert.alert(
        `יש ${bookingsCount(hit.length)} בשעות האלה`,
        `${hit.map((b) => `${b.startTime.slice(0, 5)} ${customerName(b)}`).join("\n")}\n\nהחסימה לא מבטלת אותם. לחסום בכל זאת?`,
        [
          { text: "לא לחסום", style: "cancel", onPress: () => resolve(false) },
          { text: "לחסום", style: "destructive", onPress: () => run().then(resolve, reject) },
        ],
      ),
    );
  };

  const removeBlock = (block: { id: string; startTime: string; endTime: string }) =>
    Alert.alert(`לבטל את החסימה ${rangeText(block)}?`, "השעות ייפתחו שוב לקביעת תורים.", [
      { text: "השאר", style: "cancel" },
      {
        text: "ביטול החסימה",
        style: "destructive",
        onPress: () =>
          actions.removeBlock.mutate(block.id, {
            onSuccess: () => haptics.success(),
            onError: () => haptics.error(),
          }),
      },
    ]);

  const closeDay = () =>
    Alert.alert(`לסגור את ${dayTitle(day.date)}?`, "לקוחות לא יוכלו לקבוע בו תור. השעות המיוחדות והחסימות של היום יימחקו.", [
      { text: "השאר פתוח", style: "cancel" },
      {
        text: "סגירת היום",
        style: "destructive",
        onPress: () =>
          actions.closeDay.mutate(openDayId, {
            onSuccess: () => {
              haptics.success();
              onClose();
            },
            onError: (error) => {
              haptics.error();
              setFailure(serverErrorMessage(error, "היום לא נסגר. נסה שוב."));
            },
          }),
      },
    ]);

  return (
    <Sheet visible title={dayTitle(day.date)} onClose={onClose}>
      {failure ? <Notice title="משהו לא עבר" message={failure} /> : null}

      <PageSection label="שעות העבודה">
        {editing ? (
          <Animated.View entering={FadeIn.duration(200)} style={{ gap: space.lg }}>
            <HoursEditor value={draft} onChange={setDraft} invalid={!!draftError} />
            {draftError ? (
              <ThemedText variant="footnote" tone="destructive" accessibilityLiveRegion="polite">
                {draftError}
              </ThemedText>
            ) : null}
            {!pending ? (
              <View style={{ gap: space.xs }}>
                <Button variant="primary" label="שמירת השעות" loading={actions.replaceHours.isPending} onPress={submitDraft} />
                <Button variant="plain" tone="muted" label="ביטול" onPress={() => setEditing(false)} />
              </View>
            ) : null}
          </Animated.View>
        ) : (
          <Surface style={{ gap: space.md }}>
            <View style={{ gap: 2 }}>
              <ThemedText variant="headline" style={{ fontVariant: ["tabular-nums"] }}>
                {rangesText(day.workingHours)}
              </ThemedText>
              <ThemedText variant="footnote" tone="muted">
                {day.hoursSource === "custom" ? "שעות מיוחדות ליום הזה" : `השעות הקבועות של יום ${weekday}`}
              </ThemedText>
            </View>
            <View style={{ flexDirection: "row-reverse", flexWrap: "wrap", gap: space.sm }}>
              <Button
                label="שינוי השעות"
                icon="clock"
                onPress={() => {
                  setDraft(day.workingHours);
                  setDraftError(undefined);
                  setEditing(true);
                }}
              />
              {day.hoursSource === "custom" && day.defaultHours.length > 0 ? (
                <Button variant="plain" label="חזרה לשעות הקבועות" loading={actions.replaceHours.isPending && !editing} onPress={backToUsual} />
              ) : null}
            </View>
          </Surface>
        )}

        {pending ? (
          <Animated.View entering={FadeIn.duration(200)}>
            <ConflictsCard
              title={`${bookingsCount(pending.conflicts.length)} יישארו מחוץ לשעות`}
              message="השמירה לא מבטלת אותם. כדאי לתאם איתם, או לבטל אותם ביומן."
              conflicts={pending.conflicts}
            >
              <Button
                variant="secondary"
                tone="destructive"
                label="לשמור בכל זאת"
                loading={actions.replaceHours.isPending}
                onPress={() => saveHours(pending.hours, true)}
              />
              <Button variant="plain" tone="muted" label="לא לשמור" onPress={() => setPending(null)} />
            </ConflictsCard>
          </Animated.View>
        ) : null}
      </PageSection>

      <PageSection label="חסימות (שעות שסגורות לקביעה)">
        <RangeList ranges={day.blockedTimes} empty="אין חסימות. כל שעות היום פתוחות." symbol="nosign" onRemove={removeBlock} />
        {blockNote ? (
          <ConflictsCard
            title="החסימה נוספה"
            message="התורים האלה בתוך החסימה ונשארו בתוקף:"
            conflicts={blockNote}
          >
            <Button variant="plain" tone="muted" label="הבנתי" onPress={() => setBlockNote(null)} />
          </ConflictsCard>
        ) : null}
      </PageSection>
      <TimeRangeForm
        key={`blocks-${day.date}`}
        title="הוספת חסימה"
        presets={BLOCK_PRESETS}
        submitLabel="חסימת השעות"
        submitting={actions.addBlock.isPending}
        onSubmit={addBlock}
      />

      <View style={{ gap: space.xs, paddingTop: space.lg }}>
        <Button
          variant="plain"
          tone="destructive"
          label="סגירת היום"
          disabled={!bookingsKnown || active.length > 0}
          loading={actions.closeDay.isPending}
          onPress={closeDay}
        />
        <ThemedText variant="footnote" tone="muted" align="center">
          {!bookingsKnown
            ? "אפשר לסגור את היום אחרי שהתורים שלו ייטענו. משוך את המסך לרענון."
            : active.length > 0
              ? `כדי לסגור את היום, בטל קודם את ${bookingsCount(active.length)} שבו.`
              : "לקוחות לא יוכלו לקבוע ביום הזה."}
        </ThemedText>
      </View>
    </Sheet>
  );
}

/** A short list of affected bookings with the admin's choices under it. */
function ConflictsCard({
  title,
  message,
  conflicts,
  children,
}: {
  title: string;
  message: string;
  conflicts: ConflictingBooking[];
  children: ReactNode;
}) {
  return (
    <View style={{ gap: space.sm }}>
      <Notice title={title} message={message} />
      <Group>
        {conflicts.map((booking, index) => (
          <Fragment key={booking.id}>
            {index > 0 ? <GroupSeparator full /> : null}
            <GroupRow
              title={
                <ThemedText variant="body">
                  <ThemedText variant="headline" style={{ fontVariant: ["tabular-nums"] }}>
                    {booking.startTime.slice(0, 5)}
                  </ThemedText>
                  {`  ${booking.customerName}`}
                </ThemedText>
              }
            />
          </Fragment>
        ))}
      </Group>
      {children}
    </View>
  );
}
