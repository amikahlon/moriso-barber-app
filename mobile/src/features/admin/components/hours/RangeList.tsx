import { Fragment } from "react";

import { useTheme } from "../../../../theme";
import { Group, GroupRow, GroupSeparator, IconButton, Surface, ThemedText } from "../../../../ui";
import { SymbolView } from "../../../../ui/Symbol";
import { rangeLabel, type TimeRange } from "./timeRange";

/** The ranges already set, each with a remove button; an empty line when there are none. */
export function RangeList<T extends TimeRange>({
  ranges,
  empty,
  symbol,
  onRemove,
}: {
  ranges: T[];
  empty: string;
  symbol: "clock" | "nosign";
  onRemove: (range: T) => void;
}) {
  const { colors } = useTheme();

  if (ranges.length === 0) {
    return (
      <Surface style={{ minHeight: 56, justifyContent: "center" }}>
        <ThemedText variant="subhead" tone="muted">
          {empty}
        </ThemedText>
      </Surface>
    );
  }

  return (
    <Group>
      {ranges.map((range, index) => (
        <Fragment key={range.id}>
          {index > 0 ? <GroupSeparator /> : null}
          <GroupRow
            leading={<SymbolView name={symbol} size={18} tintColor={symbol === "nosign" ? colors.destructive : colors.accent} />}
            title={
              <ThemedText variant="headline" style={{ fontVariant: ["tabular-nums"] }}>
                {rangeLabel(range)}
              </ThemedText>
            }
            trailing={<IconButton symbol="trash" tone="destructive" label={`הסרת ${rangeLabel(range)}`} onPress={() => onRemove(range)} />}
          />
        </Fragment>
      ))}
    </Group>
  );
}
