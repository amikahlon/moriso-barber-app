import { View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { easing, radius, space } from "../../../theme";
import { InlineMessage, LoadError, SelectTile, Skeleton, SkeletonBlock } from "../../../ui";

/** Tiles per row: wide enough for "17:30" on the smallest phone. */
const PER_ROW = 4;

/** A tile's height: the placeholder rows match it, so nothing jumps when the times land. */
const TILE_HEIGHT = 52;
/** Placeholder rows while a day's times load (a typical day fills about three). */
const PLACEHOLDER_ROWS = 3;

/**
 * The times arrive as one quiet fade of the whole grid, opacity only: no tile
 * moves, so nothing overlaps the row above or fights the scroll to this step.
 * Played once per day (the screen re-keys the grid per day); a refresh that
 * takes or frees a time just updates the tiles in place. Reanimated follows
 * the system Reduce Motion setting for entering animations.
 */
const GRID_ENTERING = FadeIn.duration(220).easing(easing.out);

/** One column: equal shares from a zero basis, whatever the tile holds. */
const CELL = { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0 } as const;

/** Splits the times into rows of PER_ROW, in order. */
function toRows(times: string[]) {
  const rows: string[][] = [];
  for (let i = 0; i < times.length; i += PER_ROW) rows.push(times.slice(i, i + PER_ROW));
  return rows;
}

/** Loading: soft breathing tiles on the grid's own columns and rows, fading toward the bottom. */
function TimePlaceholders() {
  return (
    <Skeleton label="טוען שעות פנויות" style={{ gap: space.sm }}>
      {Array.from({ length: PLACEHOLDER_ROWS }, (_, row) => (
        <View key={row} style={{ flexDirection: "row-reverse", gap: space.sm, opacity: 1 - row * 0.3 }}>
          {Array.from({ length: PER_ROW }, (_, column) => (
            <SkeletonBlock key={column} height={TILE_HEIGHT} radius={radius.md} style={CELL} />
          ))}
        </View>
      ))}
    </Skeleton>
  );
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
 * per day, so a new day fades in rather than reshuffling under the finger. Rows
 * are keyed by place, so a refresh never rebuilds them.
 * Content only; the screen puts it in a sheet.
 */
export function TimeGrid({ times, selected, onSelect, needsService, isLoading, isError, onRetry, onOtherDay }: TimeGridProps) {
  if (needsService) return <InlineMessage text="בחר שירות, והשעות הפנויות יופיעו כאן." />;
  if (isLoading) return <TimePlaceholders />;
  if (isError) return <LoadError what="את השעות הפנויות" onRetry={onRetry} />;
  if (times.length === 0) {
    return <InlineMessage text="היום הזה מלא." action={onOtherDay ? "ליום הבא" : undefined} onAction={onOtherDay} />;
  }

  return (
    <Animated.View entering={GRID_ENTERING}>
      <View accessibilityRole="radiogroup" style={{ gap: space.sm }}>
        {toRows(times).map((row, rowIndex) => (
          <View key={rowIndex} style={{ flexDirection: "row-reverse", gap: space.sm }}>
            {/* Every tile sits in a bare cell, so tiles and empty cells share one width. */}
            {row.map((time) => (
              <View key={time} style={CELL}>
                <SelectTile
                  value={time}
                  selected={time === selected}
                  onSelect={() => onSelect(time)}
                  accessibilityLabel={`בשעה ${time}`}
                  style={{ minWidth: 0, minHeight: TILE_HEIGHT }}
                />
              </View>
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
