/**
 * "הכרטיסייה שלי": the customer's punch card. The card is the screen's one
 * signature element (tap to flip to "how it works"); under it, "נותרו לך N
 * ניקובים עד לתספורת חינם" as one typographic block, then either a small line
 * with the next booking and "תור נוסף", or a button to book the next haircut.
 */
import { useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";

import { radius, space, useTheme } from "../../src/theme";
import { Button, InlineMessage, Page, Surface } from "../../src/ui";
import { PunchCardView, PunchProgress, usePunchCard } from "../../src/features/punch-card";
import { useMyBooking } from "../../src/features/home/hooks";

/** Same proportions as the card, so the page keeps its shape while loading. */
const CARD_RATIO = 1.586;

export default function PunchCardScreen() {
  const { colors } = useTheme();
  const { data: card, isLoading, isError, refetch } = usePunchCard();
  const { booking, isLoading: isBookingLoading, refetch: refetchBooking } = useMyBooking();
  const [refreshing, setRefreshing] = useState(false);

  const refresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([refetch(), refetchBooking()]);
    } finally {
      setRefreshing(false);
    }
  };

  let content;
  if (card) {
    const openBooking = () => router.navigate("/(app)/booking");
    content = (
      <>
        <PunchCardView card={card} />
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
  } else if (isLoading) {
    content = (
      <View
        accessible
        accessibilityLabel="טוען את הכרטיסייה"
        style={{ width: "100%", aspectRatio: CARD_RATIO, borderRadius: radius.lg, backgroundColor: colors.surfaceMuted }}
      />
    );
  } else if (isError) {
    content = (
      <Surface style={{ paddingHorizontal: space.lg }}>
        <InlineMessage text="לא הצלחנו לטעון את הכרטיסייה." action="נסה שוב" onAction={() => void refetch()} />
      </Surface>
    );
  }

  return (
    <Page title="הכרטיסייה שלי" onRefresh={() => void refresh()} refreshing={refreshing}>
      {content}
    </Page>
  );
}
