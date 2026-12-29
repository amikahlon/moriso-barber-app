import { View } from "react-native";
import { SymbolView } from "../../../../ui/Symbol";

import { space, useTheme } from "../../../../theme";
import type { Booking } from "../../../../types";
import { Button, Group, GroupRow, GroupSeparator, Sheet, ThemedText } from "../../../../ui";
import { useAdminCancelBooking, useAdminPunchCard } from "../../hooks";
import { customerName, customerPhone, durationLabel, isGuest, rangeText, relativeDayTitle, toMinutes, todayKey } from "../../model";
import { callPhone } from "../../../../utils/phone";

/**
 * One booking, opened from the calendar: when, who and what, then what the
 * barber does with it: call, punch the customer's card for this haircut
 * (registered customers, from the day itself on), and cancel at the bottom.
 */
export function BookingSheet({ booking, onClose }: { booking: Booking | null; onClose: () => void }) {
  const { colors } = useTheme();
  const cancel = useAdminCancelBooking();

  if (!booking) return <Sheet visible={false} title="" onClose={onClose}>{null}</Sheet>;

  const name = customerName(booking);
  const phone = customerPhone(booking);
  const date = booking.bookingDate.split("T")[0];
  const length = toMinutes(booking.endTime) - toMinutes(booking.startTime);
  const service = booking.service;
  const canPunch = !isGuest(booking) && date <= todayKey();
  const isUpcoming = date >= todayKey();

  return (
    <Sheet visible title={name} onClose={onClose}>
      <View style={{ gap: 2 }}>
        <ThemedText variant="largeTitle" style={{ fontVariant: ["tabular-nums"], fontWeight: "300" }}>
          {rangeText(booking)}
        </ThemedText>
        <ThemedText variant="headline" tone="accent">
          {relativeDayTitle(date)}
        </ThemedText>
      </View>

      <Group>
        <GroupRow
          leading={<SymbolView name={isGuest(booking) ? "person" : "person.fill"} size={18} tintColor={colors.accent} />}
          title={name}
          subtitle={[isGuest(booking) ? "לקוח מזדמן" : undefined, phone].filter(Boolean).join(" · ") || undefined}
        />
        {service ? (
          <>
            <GroupSeparator />
            <GroupRow
              leading={<SymbolView name="scissors" size={18} tintColor={colors.accent} />}
              title={service.name}
              subtitle={`${durationLabel(length > 0 ? length : service.durationMinutes)} · ₪${booking.servicePriceSnapshot ?? service.price}`}
            />
          </>
        ) : null}
        {booking.notes ? (
          <>
            <GroupSeparator />
            <GroupRow
              leading={<SymbolView name="text.bubble" size={18} tintColor={colors.accent} />}
              title={<ThemedText variant="body">{booking.notes}</ThemedText>}
            />
          </>
        ) : null}
      </Group>

      <View style={{ gap: space.sm }}>
        {phone ? (
          <Button icon="phone.fill" label={`התקשרות אל ${name}`} onPress={() => callPhone(phone)} />
        ) : null}
        {canPunch ? <PunchAction booking={booking} /> : null}
      </View>

      {isUpcoming ? (
        <View style={{ gap: space.xs }}>
          <Button
            variant="plain"
            tone="destructive"
            icon="xmark.circle"
            label="ביטול התור"
            loading={cancel.cancellingId === booking.id}
            onPress={() => cancel.confirmCancel(booking, onClose)}
          />
          {cancel.failedId === booking.id ? (
            <ThemedText variant="footnote" tone="destructive" align="center">
              הביטול לא עבר. נסה שוב.
            </ThemedText>
          ) : null}
        </View>
      ) : null}
    </Sheet>
  );
}

/**
 * The customer's card for this haircut: how full it is, and one action:
 * punch (tied to this booking, so it can't be punched twice), redeem when the
 * card is full, or undo right after a punch.
 */
function PunchAction({ booking }: { booking: Booking }) {
  const { card, isLoading, run, pendingAction, error } = useAdminPunchCard(booking.customerId);

  if (isLoading || !card) return <Button icon="scissors" label="כרטיסייה" loading={isLoading} disabled />;

  const punch = card.history.find((event) => event.type === "punch" && event.bookingId === booking.id && !event.undoneAt);
  // Undo reverses the card's latest action, so it is offered only while that is this punch.
  const canUndo = !!punch && card.history.find((event) => !event.undoneAt)?.id === punch.id;
  const busy = !!pendingAction;
  const progress = `${card.punches} מתוך ${card.size}`;

  return (
    <View style={{ gap: space.xs }}>
      {card.isRewardReady ? (
        <Button
          variant="primary"
          icon="gift.fill"
          label="מימוש תספורת חינם"
          loading={pendingAction === "redeem"}
          disabled={busy}
          onPress={() => run("redeem")}
        />
      ) : punch && !canUndo ? (
        <Button icon="checkmark" label={`התור הזה נוקב (${progress})`} disabled />
      ) : punch ? (
        <Button
          icon="arrow.uturn.backward"
          tone="muted"
          label={`נוקב (${progress}) · ביטול הניקוב`}
          loading={pendingAction === "undo"}
          disabled={busy}
          onPress={() => run("undo")}
        />
      ) : (
        <Button
          variant="primary"
          icon="scissors"
          label={`ניקוב בכרטיסייה (${progress})`}
          loading={pendingAction === "punch"}
          disabled={busy}
          onPress={() => run("punch", booking.id)}
        />
      )}
      {error ? (
        <ThemedText variant="footnote" tone="destructive" align="center">
          {error}
        </ThemedText>
      ) : null}
    </View>
  );
}
