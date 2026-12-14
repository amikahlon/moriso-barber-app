import { View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { space, useTheme } from "../../../theme";
import { Button, Notice, Surface, ThemedText } from "../../../ui";
import type { HomeService } from "../../home/model";

interface BookingSubmitProps {
  service: HomeService | undefined;
  dayLabel: string | undefined;
  time: string | undefined;
  onSubmit: () => void;
  submitting: boolean;
  error: string | null;
  /** The picked time was just lost (taken or passed); the button asks for another. */
  timeLost?: boolean;
}

/**
 * The screen's one primary action. Until every choice is made it says what is
 * missing. Then the booking is laid out in full on a white sheet (day, time,
 * service, price, nothing truncated) with a short coffee button under it, so a
 * tap books exactly what the sheet shows. A failure shows above it, inline.
 */
export function BookingSubmit({ service, dayLabel, time, onSubmit, submitting, error, timeLost }: BookingSubmitProps) {
  const { colors } = useTheme();
  const ready = !!service && !!dayLabel && !!time;
  const missing = !service ? "בחר שירות" : !time ? (timeLost ? "בחר שעה אחרת" : "בחר שעה") : null;

  if (!ready) {
    return (
      <>
        {error ? <Notice title="התור לא נקבע" message={error} /> : null}
        <Button variant="primary" label={missing ?? "קביעת תור"} disabled />
      </>
    );
  }

  return (
    <Surface style={{ gap: space.lg }}>
      {error ? <Notice title="התור לא נקבע" message={error} style={{ backgroundColor: colors.background }} /> : null}

      {/* Re-keyed so the summary crossfades when a choice changes. */}
      <Animated.View
        key={`${service.id}-${dayLabel}-${time}`}
        entering={FadeIn.duration(180)}
        accessible
        accessibilityLabel={`${service.name}, ${dayLabel} בשעה ${time}, ${service.price}`}
        style={{ flexDirection: "row-reverse", alignItems: "center", gap: space.lg }}
      >
        <View style={{ flex: 1, gap: 2 }}>
          <ThemedText variant="headline">{dayLabel}</ThemedText>
          <ThemedText variant="subhead" tone="muted">{`${service.name} · ${service.price}`}</ThemedText>
        </View>
        <ThemedText variant="title" tone="accent" style={{ fontVariant: ["tabular-nums"] }}>
          {time}
        </ThemedText>
      </Animated.View>

      <Button variant="primary" label="קביעת התור" icon="checkmark" loading={submitting} onPress={onSubmit} />
    </Surface>
  );
}
