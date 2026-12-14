import { View } from "react-native";
import { space } from "../theme";
import { Button } from "./Button";
import { ThemedText } from "./ThemedText";

/**
 * One quiet line in place of content that is empty or failed to load, with a
 * way forward ("נסה שוב", "לכל הימים"). Sized like a row of tiles so the
 * sheet keeps its height. Whole-screen errors use Notice instead.
 */
export function InlineMessage({ text, action, onAction }: { text: string; action?: string; onAction?: () => void }) {
  return (
    <View style={{ minHeight: 62, flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", gap: space.md }}>
      <ThemedText variant="subhead" tone="muted" style={{ flex: 1 }}>
        {text}
      </ThemedText>
      {action && onAction ? <Button variant="plain" label={action} onPress={onAction} /> : null}
    </View>
  );
}
