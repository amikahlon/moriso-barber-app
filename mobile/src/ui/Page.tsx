import type { ReactNode, Ref } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  View,
  type ScrollViewInstance,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { screenPadding, sectionGap, space, useTheme } from "../theme";
import { ThemedText } from "./ThemedText";

/** Clears the floating tab bar (customer app) at the bottom of a page. */
export const TAB_BAR_CLEARANCE = 96;

interface PageProps {
  title: string;
  children: ReactNode;
  ref?: Ref<ScrollViewInstance>;
  /** Pull to refresh. Omit for pages with nothing to reload. */
  onRefresh?: () => void;
  refreshing?: boolean;
  /** Leave room for the customer tab bar (default) or only the home indicator. */
  bottom?: "tabBar" | "inset";
  /** Content to sit above the title (e.g. a back control on admin pages). */
  header?: ReactNode;
  /** A small control on the title's line, at its far end (e.g. a "+" that adds). */
  accessory?: ReactNode;
}

/**
 * A page on the cream background: a large title in the content (tab roots have
 * no stack header, so this approximates the iOS large title), then sections
 * at the section gap. Owns the safe areas, the keyboard and pull to refresh.
 */
export function Page({ title, children, ref, onRefresh, refreshing = false, bottom = "tabBar", header, accessory }: PageProps) {
  const insets = useSafeAreaInsets();
  const { scheme, colors } = useTheme();

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar style={scheme === "dark" ? "light" : "dark"} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView
          ref={ref}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          showsVerticalScrollIndicator={false}
          refreshControl={
            onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} /> : undefined
          }
          contentContainerStyle={{
            paddingTop: insets.top + space.lg,
            paddingBottom: insets.bottom + (bottom === "tabBar" ? TAB_BAR_CLEARANCE : space.huge),
            paddingHorizontal: screenPadding,
            gap: sectionGap,
          }}
        >
          <View style={{ gap: space.sm }}>
            {header}
            <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: space.md }}>
              <PageTitle title={title} />
              {accessory}
            </View>
          </View>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

/**
 * The page title in the brand's two weights (the guest home's "ברוכים הבאים",
 * after the logo): the words up to the last thin, the last word bold coffee,
 * so "התורים שלי" reads as a lockup rather than a plain black heading. A
 * one-word title is that bold coffee word alone. One heading for screen
 * readers; wraps as one line of text.
 */
function PageTitle({ title }: { title: string }) {
  const trimmed = title.trim();
  const split = trimmed.lastIndexOf(" ");
  const lead = split > 0 ? trimmed.slice(0, split + 1) : "";
  const last = split > 0 ? trimmed.slice(split + 1) : trimmed;
  return (
    <ThemedText variant="largeTitle" chrome accessibilityRole="header" style={{ flex: 1, letterSpacing: -0.6 }}>
      {lead ? (
        <ThemedText variant="largeTitle" chrome style={{ fontWeight: "200" }}>
          {lead}
        </ThemedText>
      ) : null}
      <ThemedText variant="largeTitle" chrome tone="accent" style={{ fontWeight: "800" }}>
        {last}
      </ThemedText>
    </ThemedText>
  );
}

/**
 * A quiet section: a small muted label over its sheet, inset to the sheet's
 * content (the iOS grouped-list header), so the sheets carry the page.
 */
export function PageSection({
  label,
  children,
  onLayoutY,
}: {
  label?: string;
  children: ReactNode;
  onLayoutY?: (y: number) => void;
}) {
  return (
    <View style={{ gap: space.sm }} onLayout={onLayoutY ? (e) => onLayoutY(e.nativeEvent.layout.y) : undefined}>
      {label ? (
        <ThemedText variant="footnote" tone="muted" chrome accessibilityRole="header" style={{ paddingHorizontal: space.lg }}>
          {label}
        </ThemedText>
      ) : null}
      {children}
    </View>
  );
}
