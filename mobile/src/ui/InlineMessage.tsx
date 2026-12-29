import { View } from "react-native";
import { space, useTheme } from "../theme";
import { Button } from "./Button";
import { SymbolView, type SFSymbol } from "./Symbol";
import { ThemedText } from "./ThemedText";

/**
 * One quiet line in place of content that is empty or failed to load, with a
 * way forward ("נסה שוב", "לכל הימים"). Sized like a row of tiles so the
 * sheet keeps its height. Whole-screen errors use Notice instead.
 */
export function InlineMessage({
  text,
  action,
  onAction,
  icon,
}: {
  text: string;
  action?: string;
  onAction?: () => void;
  /** A small muted glyph before the text (e.g. wifi.slash when offline). */
  icon?: SFSymbol;
}) {
  const { colors } = useTheme();
  return (
    <View style={{ minHeight: 62, flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", gap: space.md }}>
      {icon ? <SymbolView name={icon} tintColor={colors.textMuted} size={15} /> : null}
      <ThemedText variant="subhead" tone="muted" style={{ flex: 1 }}>
        {text}
      </ThemedText>
      {action && onAction ? <Button variant="plain" label={action} onPress={onAction} /> : null}
    </View>
  );
}
