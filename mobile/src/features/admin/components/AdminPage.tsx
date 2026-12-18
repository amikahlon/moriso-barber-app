import type { ComponentProps } from "react";
import { View } from "react-native";
import { router, type Href } from "expo-router";
import { SymbolView } from "../../../ui/Symbol";

import { radius, space, touchTarget, useTheme } from "../../../theme";
import { Page, PressableScale, ThemedText } from "../../../ui";

/** The tab roots a page can be pushed from, with the label its back control shows. */
const PARENTS = {
  more: { label: "הגדרות", href: "/(admin)/more" },
} as const satisfies Record<string, { label: string; href: Href }>;

type AdminPageProps = Omit<ComponentProps<typeof Page>, "header" | "bottom"> & {
  /** A page pushed from a tab root: a back control above the title, on the right where Hebrew starts. */
  back?: keyof typeof PARENTS;
};

/**
 * An admin page: the shared Page above the admin tab bar. Pushed pages get a
 * back capsule (chevron pointing right, "הגדרות") instead of a
 * native header, so the large title stays the page's one heading.
 */
export function AdminPage({ back, ...props }: AdminPageProps) {
  return <Page {...props} bottom="tabBar" header={back ? <BackButton parent={PARENTS[back]} /> : undefined} />;
}

function BackButton({ parent }: { parent: { label: string; href: Href } }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: "row-reverse" }}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={`חזרה ל${parent.label}`}
        onPress={() => (router.canGoBack() ? router.back() : router.replace(parent.href))}
        hitSlop={6}
        style={{
          minHeight: touchTarget - space.sm,
          flexDirection: "row-reverse",
          alignItems: "center",
          gap: space.xs,
          paddingHorizontal: space.md,
          marginRight: -space.sm,
          borderRadius: radius.capsule,
        }}
      >
        <SymbolView name="chevron.right" size={15} weight="semibold" tintColor={colors.accent} />
        <ThemedText variant="body" tone="accent" chrome>
          {parent.label}
        </ThemedText>
      </PressableScale>
    </View>
  );
}
