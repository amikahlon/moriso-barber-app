import { View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { SymbolView } from "../../../ui/Symbol";
import { space, useTheme } from "../../../theme";
import { Group, GroupRow, ThemedText } from "../../../ui";
import type { HomeService } from "../../home/model";

interface ServiceSummaryProps {
  service: HomeService;
  /** A second line under the name (the admin shows the length). */
  detail?: string;
  onChange: () => void;
}

/**
 * The picked service, folded into one row once chosen, so the next step gets
 * the room. Tapping it (or "החלפה") opens the list again.
 */
export function ServiceSummary({ service, detail, onChange }: ServiceSummaryProps) {
  const { colors } = useTheme();
  return (
    <Animated.View entering={FadeIn.duration(200)}>
      <Group>
        <GroupRow
          accessibilityLabel={`${service.name}, ${service.price}. לחיצה להחלפת השירות`}
          title={
            <ThemedText variant="headline" tone="accent" numberOfLines={1}>
              {service.name}
            </ThemedText>
          }
          subtitle={detail}
          leading={<SymbolView name={service.symbol} tintColor={colors.accent} size={22} />}
          trailing={
            <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: space.md }}>
              <ThemedText variant="headline" tone="accent" chrome style={{ fontVariant: ["tabular-nums"] }}>
                {service.price}
              </ThemedText>
              <ThemedText variant="subhead" tone="accent" chrome style={{ fontWeight: "600" }}>
                החלפה
              </ThemedText>
            </View>
          }
          onPress={onChange}
        />
      </Group>
    </Animated.View>
  );
}
