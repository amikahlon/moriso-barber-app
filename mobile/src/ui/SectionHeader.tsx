import { Pressable, View } from "react-native";
import { SymbolView } from "./Symbol";
import { space, touchTarget, useTheme } from "../theme";
import { BrandTitle } from "./BrandTitle";
import { ThemedText } from "./ThemedText";

/** A section's title in the brand's two weights (as page titles), with an optional trailing text action ("כל השעות"). */
export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", minHeight: action ? touchTarget : undefined }}>
      <BrandTitle title={title} variant="title" style={{ flexShrink: 1 }} />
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
