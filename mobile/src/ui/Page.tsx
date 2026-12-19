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
import { useScreenInsets } from "../hooks/useScreenInsets";
import { screenPadding, sectionGap, space, useTheme } from "../theme";
import { BrandTitle } from "./BrandTitle";
import { ThemedText } from "./ThemedText";

/** Clears the floating tab bar (customer app) at the bottom of a page (Android; iOS insets it natively). */
export const TAB_BAR_CLEARANCE = 96;

const isIOS = Platform.OS === "ios";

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
 *
 * Safe areas on iOS are native (`contentInsetAdjustmentBehavior="automatic"`):
 * UIKit insets the content below the status bar and above the tab bar or home
 * indicator during layout, so nothing shifts when a tab opens, and the refresh
 * spinner sits right under the status bar. Android has no such behavior: the
 * insets are padding there, and the spinner is offset below the status bar.
 */
export function Page({ title, children, ref, onRefresh, refreshing = false, bottom = "tabBar", header, accessory }: PageProps) {
  const insets = useScreenInsets();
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
          contentInsetAdjustmentBehavior="automatic"
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={colors.accent}
                progressViewOffset={insets.top}
              />
            ) : undefined
          }
          contentContainerStyle={{
            paddingTop: (isIOS ? 0 : insets.top) + space.lg,
            paddingBottom: isIOS ? space.huge : insets.bottom + (bottom === "tabBar" ? TAB_BAR_CLEARANCE : space.huge),
            paddingHorizontal: screenPadding,
            gap: sectionGap,
          }}
        >
          <View style={{ gap: space.sm }}>
            {header}
            <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: space.md }}>
              <BrandTitle title={title} style={{ flex: 1 }} />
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
