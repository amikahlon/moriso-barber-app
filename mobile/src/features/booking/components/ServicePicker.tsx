import { View } from "react-native";
import { SymbolView } from "../../../ui/Symbol";
import { haptics, space, useTheme } from "../../../theme";
import { Group, GroupRow, GroupSeparator, LoadError, LogoLoader, Surface, ThemedText } from "../../../ui";
import type { HomeService } from "../../home/model";

interface ServicePickerProps {
  services: HomeService[];
  selectedId: string | undefined;
  onSelect: (id: string) => void;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  /** A second line under each name (the admin shows the length). */
  detail?: (service: HomeService) => string | undefined;
}

/**
 * The services as a single-choice list: symbol, name, price, and a check on
 * the picked one. Nothing else; the details live on the home price list.
 */
export function ServicePicker({ services, selectedId, onSelect, isLoading, isError, onRetry, detail }: ServicePickerProps) {
  const { colors } = useTheme();

  if (isError) {
    return (
      <Surface>
        <LoadError what="את השירותים" onRetry={onRetry} />
      </Surface>
    );
  }
  if (isLoading) {
    return (
      <LogoLoader label="טוען שירותים" style={{ minHeight: 168 }} />
    );
  }

  return (
    <View accessibilityRole="radiogroup">
      <Group>
        {services.map((service, index) => {
          const selected = service.id === selectedId;
          return (
            <View key={service.id}>
              {index > 0 ? <GroupSeparator /> : null}
              <GroupRow
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                accessibilityLabel={`${service.name}, ${service.price}`}
                title={
                  <ThemedText variant="headline" tone={selected ? "accent" : "primary"} numberOfLines={1}>
                    {service.name}
                  </ThemedText>
                }
                subtitle={detail?.(service)}
                leading={<SymbolView name={service.symbol} tintColor={colors.accent} size={22} />}
                trailing={
                  <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: space.md }}>
                    <ThemedText variant="headline" tone="accent" chrome style={{ fontVariant: ["tabular-nums"] }}>
                      {service.price}
                    </ThemedText>
                    <SymbolView
                      name={selected ? "checkmark.circle.fill" : "circle"}
                      tintColor={selected ? colors.accent : colors.border}
                      size={22}
                    />
                  </View>
                }
                onPress={() => {
                  if (selected) return;
                  haptics.select();
                  onSelect(service.id);
                }}
              />
            </View>
          );
        })}
      </Group>
    </View>
  );
}
