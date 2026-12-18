import { Fragment } from "react";
import { View } from "react-native";
import { SymbolView } from "../../../../ui/Symbol";

import { radius, space, useTheme } from "../../../../theme";
import type { PunchCardEvent, PunchCardWithHistory } from "../../../../types";
import { Badge, Button, Group, GroupRow, GroupSeparator, InlineMessage, Notice, PageSection, Sheet, Surface, ThemedText } from "../../../../ui";
import { PunchCardView } from "../../../punch-card";
import { useAdminPunchCard } from "../../hooks/useAdminPunchCard";

/** Whose card is open, and the haircut the punch is for when opened from the schedule. */
export interface PunchTarget {
  userId: string;
  name: string;
  booking?: { id: string; time: string };
}

/** Enough to see what happened lately; the server keeps the rest. */
const HISTORY_ROWS = 10;
const CARD_RATIO = 1.586;

const eventTime = new Intl.DateTimeFormat("he-IL", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

/**
 * The admin's punch card for one customer: the card as the customer sees it,
 * one coffee action (punch, or redeem once the card is full), undo for the
 * latest action, and the recent history. Opened from the schedule, the punch
 * is tied to that booking, so the same haircut can't be punched twice.
 */
export function PunchCardSheet({ target, onClose }: { target: PunchTarget | null; onClose: () => void }) {
  const punchCard = useAdminPunchCard(target?.userId ?? null);
  const { card, isLoading, isError, refetch, run, pendingAction, error, clearError } = punchCard;

  const close = () => {
    clearError();
    onClose();
  };

  return (
    <Sheet visible={!!target} title={target?.name ?? ""} onClose={close}>
      {card ? (
        <>
          <PunchCardView card={card} flippable={false} />
          <Actions
            card={card}
            booking={target?.booking}
            busy={!!pendingAction}
            pendingAction={pendingAction}
            onRun={(action, bookingId) => run(action, bookingId)}
          />
          {error ? <Notice title="הפעולה לא עברה" message={error} /> : null}
          <History events={card.history} />
        </>
      ) : isLoading ? (
        <PlaceholderCard />
      ) : isError ? (
        <Surface style={{ paddingHorizontal: space.lg }}>
          <InlineMessage text="לא הצלחנו לטעון את הכרטיסייה." action="נסה שוב" onAction={() => void refetch()} />
        </Surface>
      ) : null}
    </Sheet>
  );
}

function Actions({
  card,
  booking,
  busy,
  pendingAction,
  onRun,
}: {
  card: PunchCardWithHistory;
  booking?: PunchTarget["booking"];
  busy: boolean;
  pendingAction?: string;
  onRun: (action: "punch" | "redeem" | "undo", bookingId?: string) => void;
}) {
  const latest = card.history.find((event) => !event.undoneAt);
  const bookingPunched =
    !!booking && card.history.some((event) => event.type === "punch" && event.bookingId === booking.id && !event.undoneAt);

  let primary;
  let note: string | null = null;
  if (card.isRewardReady) {
    note = "הכרטיסייה מלאה. התספורת הזו חינם, ואחרי המימוש הכרטיסייה תתאפס.";
    primary = (
      <Button
        variant="primary"
        label="מימוש תספורת חינם"
        icon="gift.fill"
        loading={pendingAction === "redeem"}
        disabled={busy}
        onPress={() => onRun("redeem")}
      />
    );
  } else if (bookingPunched) {
    note = `התור של ${booking!.time} כבר נוקב.`;
    primary = <Button variant="primary" label="התור הזה נוקב" icon="checkmark" disabled />;
  } else {
    if (booking) note = `הניקוב יירשם על התור של ${booking.time}.`;
    const last = card.punches + 1 === card.size;
    primary = (
      <Button
        variant="primary"
        label={last ? "ניקוב אחרון, הכרטיסייה תתמלא" : "ניקוב"}
        icon="scissors"
        loading={pendingAction === "punch"}
        disabled={busy}
        onPress={() => onRun("punch", booking?.id)}
      />
    );
  }

  return (
    <View style={{ gap: space.md }}>
      {note ? (
        <ThemedText variant="subhead" tone="muted">
          {note}
        </ThemedText>
      ) : null}
      {primary}
      {latest ? (
        <Button
          variant="plain"
          tone="muted"
          icon="arrow.uturn.backward"
          label={latest.type === "redeem" ? "ביטול המימוש האחרון" : "ביטול הניקוב האחרון"}
          loading={pendingAction === "undo"}
          disabled={busy}
          onPress={() => onRun("undo")}
          style={{ alignSelf: "center" }}
        />
      ) : null}
    </View>
  );
}

function History({ events }: { events: PunchCardEvent[] }) {
  const { colors } = useTheme();
  const shown = events.slice(0, HISTORY_ROWS);

  return (
    <PageSection label="פעולות אחרונות">
      {shown.length === 0 ? (
        <Surface style={{ minHeight: 56, justifyContent: "center" }}>
          <ThemedText tone="muted">עוד אין ניקובים בכרטיסייה.</ThemedText>
        </Surface>
      ) : (
        <Group>
          {shown.map((event, index) => {
            const redeem = event.type === "redeem";
            const undone = !!event.undoneAt;
            const title = redeem ? "מימוש תספורת חינם" : "ניקוב";
            const when = eventTime.format(new Date(event.createdAt));
            return (
              <Fragment key={event.id}>
                {index > 0 ? <GroupSeparator /> : null}
                <View style={{ opacity: undone ? 0.5 : 1 }}>
                  <GroupRow
                    leading={<SymbolView name={redeem ? "gift" : "scissors"} tintColor={colors.accent} size={18} />}
                    title={title}
                    subtitle={event.bookingId ? `${when} · על תור` : when}
                    trailing={undone ? <Badge label="בוטל" variant="surface" /> : undefined}
                    accessibilityLabel={`${title}, ${when}${undone ? ", בוטל" : ""}`}
                  />
                </View>
              </Fragment>
            );
          })}
        </Group>
      )}
    </PageSection>
  );
}

function PlaceholderCard() {
  const { colors } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel="טוען את הכרטיסייה"
      style={{ width: "100%", aspectRatio: CARD_RATIO, borderRadius: radius.lg, backgroundColor: colors.surfaceMuted }}
    />
  );
}
