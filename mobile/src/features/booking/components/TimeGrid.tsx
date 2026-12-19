import { View } from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { space } from "../../../theme";
import { InlineMessage, SelectTile, TilePlaceholders } from "../../../ui";

/** Tiles per row: wide enough for "17:30" on the smallest phone. */
const PER_ROW = 4;

/** The cascade: the first rows' tiles, one after another. */
const STAGGER_ROWS = 3;
const STAGGER_MS = 25;

/** One column: equal shares from a zero basis, whatever the tile holds. */
const CELL = { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0 } as const;

/** Splits the times into rows of PER_ROW, in order. */
function toRows(times: string[]) {
  const rows: string[][] = [];
  for (let i = 0; i < times.length; i += PER_ROW) rows.push(times.slice(i, i + PER_ROW));
  return rows;
}

interface TimeGridProps {
  times: string[];
  selected: string | undefined;
  onSelect: (time: string) => void;
  /** No service picked yet: times depend on its length. */
  needsService: boolean;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  /** This day is full; offer the next one. */
  onOtherDay?: () => void;
}

/**
 * The day's free times as a grid read right to left, row by row: the earliest
 * time sits top right. Built as explicit single-line rows (not a wrapping
 * row-reverse), so the order is the same on every platform. The screen re-keys it
 * per day, so a new day fades in rather than reshuffling under the finger.
 * Content only; the screen puts it in a sheet.
 */
export function TimeGrid({ times, selected, onSelect, needsService, isLoading, isError, onRetry, onOtherDay }: TimeGridProps) {
  if (needsService) return <InlineMessage text="בחר שירות, והשעות הפנויות יופיעו כאן." />;
  if (isLoading) return <TilePlaceholders height={52} count={4} label="טוען שעות פנויות" />;
  if (isError) return <InlineMessage text="לא הצלחנו לטעון את השעות." action="נסה שוב" onAction={onRetry} />;
  if (times.length === 0) {
    return <InlineMessage text="היום הזה מלא." action={onOtherDay ? "ליום הבא" : undefined} onAction={onOtherDay} />;
  }

  return (
    <Animated.View entering={FadeIn.duration(200)}>
      <View accessibilityRole="radiogroup" style={{ gap: space.sm }}>
        {toRows(times).map((row, rowIndex) => (
          <View key={row[0]} style={{ flexDirection: "row-reverse", gap: space.sm }}>
            {/* Every tile sits in a bare cell, so tiles and empty cells share one width. */}
            {row.map((time, column) => (
              <Animated.View
                key={time}
                // A short cascade as a day's times arrive (the grid is re-keyed
                // per day); only the first rows, later ones simply appear.
                entering={rowIndex < STAGGER_ROWS ? FadeInDown.delay((rowIndex * PER_ROW + column) * STAGGER_MS).duration(220) : undefined}
                style={CELL}
              >
                <SelectTile
                  value={time}
                  selected={time === selected}
                  onSelect={() => onSelect(time)}
                  accessibilityLabel={`בשעה ${time}`}
                  style={{ minWidth: 0, minHeight: 52 }}
                />
              </Animated.View>
            ))}
            {/* Empty cells keep a short last row on the same columns. */}
            {Array.from({ length: PER_ROW - row.length }, (_, i) => (
              <View key={`gap-${i}`} style={CELL} />
            ))}
          </View>
        ))}
      </View>
    </Animated.View>
  );
}
