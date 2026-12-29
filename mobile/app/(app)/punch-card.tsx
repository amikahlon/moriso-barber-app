/**
 * "הכרטיסייה שלי": the customer's punch card. The card is the screen's one
 * signature element: tap to flip it to "how it works", drag it sideways to tilt
 * it in the light, and punches made in the shop since the last visit land on it
 * one by one, harder, with a ripple and a success haptic. Under it, "נותרו לך N
 * ניקובים עד לתספורת חינם" as one typographic block, then either a small line
 * with the next booking and "תור נוסף", or a button to book the next haircut.
 */
import { useState } from "react";
import { View } from "react-native";
import { useIsFocused } from "expo-router";

import { space } from "../../src/theme";
import { Button, LoadError, LogoLoader, Page, StaleNotice, Surface } from "../../src/ui";
import { PunchCardView, PunchProgress, useFreshPunches, usePunchCard } from "../../src/features/punch-card";
import { useMyBooking } from "../../src/features/home/hooks";
import { useCurrentUserQuery } from "../../src/features/auth/hooks";
import { useIsAppActive } from "../../src/hooks";
import { openNewBooking } from "../../src/features/booking/navigation";

export default function PunchCardScreen() {
  const punchCardQuery = usePunchCard();
  const { data: card, isLoading, isError, refetch } = punchCardQuery;
  const { booking, isLoading: isBookingLoading, refetch: refetchBooking } = useMyBooking();
  const [refreshing, setRefreshing] = useState(false);
  const { data: user } = useCurrentUserQuery();
  // Wait (a few ms) for the count last seen, so new punches can land as new.
  // The tab stays mounted and the card refetches behind other tabs: new punches
  // are celebrated (and marked seen) only with this tab in view and the app open.
  const isAppActive = useIsAppActive();
  const isFocused = useIsFocused();
  const fresh = useFreshPunches(card?.punches, user?.id, isFocused && isAppActive);
  const cardReady = fresh.ready || !user?.id;

  const refresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([refetch(), refetchBooking()]);
    } finally {
      setRefreshing(false);
    }
  };

  let content;
  if (card && cardReady) {
    const openBooking = () => openNewBooking();
    content = (
      <>
        {/* A new card per celebration, so its stamps land from the start, once. */}
        <PunchCardView key={fresh.ceremony} card={card} freshFrom={fresh.freshFrom} />
        {isBookingLoading ? null : (
          <View style={{ gap: space.lg }}>
            <PunchProgress card={card} booking={booking ?? null} onBookAnother={openBooking} />
            {booking ? null : (
              <Button
                label={card.isRewardReady ? "קביעת התור החינמי" : "קביעת התור הבא"}
                icon="calendar"
                onPress={openBooking}
              />
            )}
          </View>
        )}
      </>
    );
  } else if (isLoading || card) {
    content = <LogoLoader label="טוען את הכרטיסייה" style={{ width: "100%", aspectRatio: 1.586 }} />;
  } else if (isError) {
    content = (
      <Surface style={{ paddingHorizontal: space.lg }}>
        <LoadError what="את הכרטיסייה שלך" onRetry={() => void refetch()} />
      </Surface>
    );
  }

  return (
    <Page title="הכרטיסייה שלי" onRefresh={() => void refresh()} refreshing={refreshing}>
      <StaleNotice query={punchCardQuery} />
      {content}
    </Page>
  );
}
