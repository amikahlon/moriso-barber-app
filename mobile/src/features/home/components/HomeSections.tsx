import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SymbolView } from "../../../ui/Symbol";
import { space, useTheme } from "../../../theme";
import { ActionTile, Group, GroupRow, GroupSeparator, SectionHeader, ThemedText } from "../../../ui";
import type { HomeService } from "../model";

/** Room for a real description under the name before it is cut. */
const DESCRIPTION_LINES = 3;

/**
 * The shop's services as a price list: one group, a barbershop symbol, name,
 * and price per row, the description (when the shop wrote one) under the name
 * with room for a few lines. Tapping a row opens booking with that service
 * picked; without `onPick` (online booking closed) the rows are plain.
 */
export function ServicesGrid({ services, onPick }: { services: HomeService[]; onPick?: (id: string) => void }) {
  const { colors } = useTheme();

  return (
    <View style={{ gap: space.md }}>
      <SectionHeader title="השירותים שלנו" />
      <Group>
        {services.map((service, index) => (
          <View key={service.id}>
            {index > 0 ? <GroupSeparator /> : null}
            <GroupRow
              title={service.name}
              subtitle={service.note}
              subtitleLines={DESCRIPTION_LINES}
              leading={<SymbolView name={service.symbol} tintColor={colors.accent} size={22} />}
              trailing={
                <ThemedText variant="headline" tone="accent" chrome style={{ fontVariant: ["tabular-nums"] }}>
                  {service.price}
                </ThemedText>
              }
              chevron={!!onPick}
              onPress={onPick ? () => onPick(service.id) : undefined}
              accessibilityLabel={`${service.name}${service.note ? `, ${service.note}` : ""}, ${service.price}`}
              accessibilityHint={onPick ? "פותח קביעת תור לשירות הזה" : undefined}
            />
          </View>
        ))}
      </Group>
    </View>
  );
}

interface ShopSectionProps {
  address?: string;
  /** Each action is left out when the shop has no data for it. */
  onNavigate?: () => void;
  onCall?: () => void;
  onInstagram?: () => void;
}

/**
 * The shop closing the page: the ways to reach it, then the address. Instagram
 * has no SF Symbol, so its tile carries the brand glyph (Ionicons), the one
 * deliberate exception to the icon family.
 */
export function ShopSection({ address, onNavigate, onCall, onInstagram }: ShopSectionProps) {
  const { colors } = useTheme();
  if (!address && !onNavigate && !onCall && !onInstagram) return null;

  return (
    // No section title: the page's section gap alone sets it apart from the services.
    <View style={{ gap: space.md }}>
      {onNavigate || onCall || onInstagram ? (
        <View style={{ flexDirection: "row-reverse", gap: space.sm }}>
          {onNavigate ? <ActionTile label="ניווט" icon="location.fill" accessibilityRole="link" onPress={onNavigate} /> : null}
          {onCall ? <ActionTile label="חיוג" icon="phone.fill" accessibilityRole="link" onPress={onCall} /> : null}
          {onInstagram ? (
            <ActionTile
              label="אינסטגרם"
              icon={<Ionicons name="logo-instagram" color={colors.accent} size={21} />}
              accessibilityRole="link"
              onPress={onInstagram}
            />
          ) : null}
        </View>
      ) : null}

      {address ? (
        <Group>
          <GroupRow
            leading={<SymbolView name="mappin.and.ellipse" tintColor={colors.accent} size={18} />}
            title={
              <ThemedText variant="body" selectable numberOfLines={2}>
                {address}
              </ThemedText>
            }
            onPress={onNavigate}
            accessibilityLabel={`כתובת: ${address}`}
            accessibilityHint={onNavigate ? "פתיחה במפות" : undefined}
          />
        </Group>
      ) : null}
    </View>
  );
}
