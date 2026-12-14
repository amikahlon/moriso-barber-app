import type { ReactNode } from "react";
import { KeyboardAvoidingView, Modal, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SymbolView } from "expo-symbols";

import { radius, screenPadding, space, touchTarget, useTheme } from "../theme";
import { PressableScale } from "./PressableScale";
import { ThemedText } from "./ThemedText";

/**
 * A self-contained edit task (a service, a day's hours, a message): the
 * native page sheet on iOS (swipe down to dismiss), a full-screen modal on
 * Android. Title on the right, an explicit close on the left, the form
 * scrolls above the keyboard. The sheet's one primary action lives in its body.
 */
export function Sheet({
  visible,
  title,
  onClose,
  children,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const pageSheet = Platform.OS === "ios";

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle={pageSheet ? "pageSheet" : undefined}
      onRequestClose={onClose}
    >
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <View
          style={{
            flexDirection: "row-reverse",
            alignItems: "center",
            gap: space.md,
            paddingTop: (pageSheet ? 0 : insets.top) + space.lg,
            paddingBottom: space.sm,
            paddingHorizontal: screenPadding,
          }}
        >
          <ThemedText variant="title" accessibilityRole="header" numberOfLines={1} style={{ flex: 1 }}>
            {title}
          </ThemedText>
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel="סגירה"
            onPress={onClose}
            hitSlop={6}
            style={{
              width: 32,
              height: 32,
              margin: (touchTarget - 32) / 2,
              borderRadius: radius.capsule,
              backgroundColor: colors.surfaceMuted,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <SymbolView name="xmark" size={12} weight="bold" tintColor={colors.textMuted} />
          </PressableScale>
        </View>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={pageSheet ? "padding" : undefined}>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              paddingTop: space.lg,
              paddingBottom: insets.bottom + space.huge,
              paddingHorizontal: screenPadding,
              gap: space.xxl,
            }}
          >
            {children}
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}
