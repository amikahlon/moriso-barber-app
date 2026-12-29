import { View } from "react-native";

import { radius, space, useTheme } from "../../../theme";
import { Skeleton, SkeletonBlock } from "../../../ui";
import { SLOT_SIZE } from "./PunchSlot";

/** A wallet card's proportions, as on PunchCardView. */
const CARD_RATIO = 1.586;
const SLOTS_PER_ROW = 5;
const ROWS = 2;

/**
 * Loading the punch card: the card's own shape, breathing softly, with its
 * two rows of holes in place, so the real card lands exactly over it.
 */
export function PunchCardPlaceholder() {
  const { colors } = useTheme();
  return (
    <Skeleton
      label="טוען את הכרטיסייה"
      style={{
        width: "100%",
        aspectRatio: CARD_RATIO,
        borderRadius: radius.lg,
        borderCurve: "continuous",
        backgroundColor: colors.surfaceMuted,
        padding: space.xl,
        justifyContent: "space-between",
      }}
    >
      <View style={{ flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center" }}>
        <SkeletonBlock width={96} height={20} style={{ backgroundColor: colors.background }} />
        <SkeletonBlock width={72} height={10} style={{ backgroundColor: colors.background }} />
      </View>
      <View style={{ gap: space.md }}>
        {Array.from({ length: ROWS }, (_, row) => (
          <View key={row} style={{ flexDirection: "row-reverse", justifyContent: "space-between" }}>
            {Array.from({ length: SLOTS_PER_ROW }, (_, slot) => (
              <SkeletonBlock
                key={slot}
                width={SLOT_SIZE}
                height={SLOT_SIZE}
                radius={radius.capsule}
                style={{ backgroundColor: colors.background }}
              />
            ))}
          </View>
        ))}
      </View>
      <View style={{ flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center" }}>
        <SkeletonBlock width={64} height={22} style={{ backgroundColor: colors.background }} />
        <SkeletonBlock width={88} height={10} style={{ backgroundColor: colors.background }} />
      </View>
    </Skeleton>
  );
}
