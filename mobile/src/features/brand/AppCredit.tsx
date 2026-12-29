import { View } from "react-native";

import { space, useTheme } from "../../theme";
import { PressableScale, ThemedText } from "../../ui";
import { callPhone } from "../../utils/phone";

const DEVELOPER = "עמי כחלון";
const PHONE = "0525522227";
/** Shown grouped, in an LTR isolate so the digits read in order inside Hebrew. */
const PHONE_LABEL = "⁦052-552-2227⁩";

/**
 * The developer's signature at the very bottom of a settings page: a short
 * hairline, then one quiet line, the phone a small coffee link that dials.
 */
export function AppCredit() {
  const { colors } = useTheme();
  return (
    <View style={{ alignItems: "center", gap: space.md, paddingTop: space.xl }}>
      <View style={{ width: 28, height: 1, backgroundColor: colors.border }} />
      <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: space.xs, flexWrap: "wrap", justifyContent: "center" }}>
        <ThemedText variant="caption" tone="muted" chrome>
          {`פיתוח: ${DEVELOPER}`}
        </ThemedText>
        <ThemedText variant="caption" tone="muted" chrome style={{ opacity: 0.5 }}>
          ·
        </ThemedText>
        <PressableScale
          accessibilityRole="link"
          accessibilityLabel={`התקשרות אל ${DEVELOPER}`}
          onPress={() => callPhone(PHONE)}
          hitSlop={12}
        >
          <ThemedText variant="caption" tone="accent" chrome style={{ fontVariant: ["tabular-nums"] }}>
            {PHONE_LABEL}
          </ThemedText>
        </PressableScale>
      </View>
    </View>
  );
}
