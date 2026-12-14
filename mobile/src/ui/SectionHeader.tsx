import { Pressable, View } from "react-native";
import { SymbolView } from "expo-symbols";
import { space, touchTarget, useTheme } from "../theme";
import { ThemedText } from "./ThemedText";

/** A section's title, with an optional trailing text action ("כל השעות"). */
export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", minHeight: touchTarget }}>
      <ThemedText variant="title" chrome accessibilityRole="header">
        {title}
      </ThemedText>
      {action ? (
        <Pressable
          accessibilityRole="button"
          onPress={onAction}
          hitSlop={12}
          style={{ minHeight: touchTarget, flexDirection: "row-reverse", alignItems: "center", gap: space.xs }}
        >
          <ThemedText variant="subhead" tone="accent" chrome>
            {action}
          </ThemedText>
          <SymbolView name="chevron.left" tintColor={colors.accent} size={12} weight="semibold" />
        </Pressable>
      ) : null}
    </View>
  );
}
