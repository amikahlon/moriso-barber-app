import type { StyleProp, TextStyle } from "react-native";
import { ThemedText } from "./ThemedText";

/** Lead weight per size: ultralight holds up at page size, light at section size. */
const LEAD_WEIGHT = { largeTitle: "200", title: "300" } as const;

/**
 * A heading in the brand's two weights (the guest home's "ברוכים הבאים",
 * after the logo): the words up to the last thin, the last word bold coffee,
 * so "התורים שלי" or "השירותים שלנו" reads as a lockup rather than a plain
 * black heading. A one-word title is that bold coffee word alone. One heading
 * for screen readers; wraps as one line of text. Page titles and section
 * headers both use it, so they always match.
 */
export function BrandTitle({
  title,
  variant = "largeTitle",
  style,
}: {
  title: string;
  variant?: "largeTitle" | "title";
  style?: StyleProp<TextStyle>;
}) {
  const trimmed = title.trim();
  const split = trimmed.lastIndexOf(" ");
  const lead = split > 0 ? trimmed.slice(0, split + 1) : "";
  const last = split > 0 ? trimmed.slice(split + 1) : trimmed;
  return (
    <ThemedText
      variant={variant}
      chrome
      accessibilityRole="header"
      style={[{ letterSpacing: variant === "largeTitle" ? -0.6 : -0.4 }, style]}
    >
      {lead ? (
        <ThemedText variant={variant} chrome style={{ fontWeight: LEAD_WEIGHT[variant] }}>
          {lead}
        </ThemedText>
      ) : null}
      <ThemedText variant={variant} chrome tone="accent" style={{ fontWeight: "800" }}>
        {last}
      </ThemedText>
    </ThemedText>
  );
}
