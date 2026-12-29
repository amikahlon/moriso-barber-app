import { View } from "react-native";
import Animated, { Keyframe, useReducedMotion } from "react-native-reanimated";
import { SymbolView } from "../../../ui/Symbol";

import { easing, useTheme } from "../../../theme";

export const SLOT_SIZE = 44;

/** A punch lands like a stamp: from slightly large and clear to its place. */
const stamp = (delay: number) =>
  new Keyframe({
    0: { opacity: 0, transform: [{ scale: 1.45 }] },
    100: { opacity: 1, transform: [{ scale: 1 }], easing: easing.out },
  })
    .duration(320)
    .delay(delay);

/** A new punch (made in the shop since the last visit) lands harder, from further away. */
const freshStamp = (delay: number) =>
  new Keyframe({
    0: { opacity: 0, transform: [{ scale: 2.1 }, { rotate: "-14deg" }] },
    70: { opacity: 1, transform: [{ scale: 0.92 }, { rotate: "2deg" }], easing: easing.out },
    100: { opacity: 1, transform: [{ scale: 1 }, { rotate: "0deg" }], easing: easing.out },
  })
    .duration(520)
    .delay(delay);

/** The ink ring a new stamp leaves as it lands: one ripple out, then gone. */
const ripple = (delay: number) =>
  new Keyframe({
    0: { opacity: 0, transform: [{ scale: 1 }] },
    8: { opacity: 0.7, transform: [{ scale: 1 }] },
    100: { opacity: 0, transform: [{ scale: 2.2 }], easing: easing.out },
  })
    .duration(760)
    .delay(delay);

interface PunchSlotProps {
  punched: boolean;
  /** The last slot: the free haircut. */
  isReward: boolean;
  /** Entrance delay for the stamp (the first render staggers them). */
  delay: number;
  /** Punched since the customer last looked: a harder stamp and one ripple. */
  fresh?: boolean;
}

/**
 * One hole on the card: a faint ring while empty, a solid stamp with scissors
 * once punched. The last ring holds a gift.
 */
export function PunchSlot({ punched, isReward, delay, fresh = false }: PunchSlotProps) {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();

  return (
    <View style={{ width: SLOT_SIZE, height: SLOT_SIZE }}>
      {isReward && punched ? (
        // The earned reward wears a halo, so a full card reads as "won" at a glance.
        <View
          style={{
            position: "absolute",
            inset: -5,
            borderRadius: SLOT_SIZE / 2 + 5,
            borderWidth: 1.5,
            borderColor: colors.onAccent,
            opacity: 0.45,
          }}
        />
      ) : null}
      <View
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: SLOT_SIZE / 2,
          borderWidth: 1.5,
          borderColor: colors.onAccent,
          borderStyle: isReward ? "solid" : "dashed",
          opacity: isReward ? 0.7 : 0.4,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {isReward && !punched ? <SymbolView name="gift" tintColor={colors.onAccent} size={18} /> : null}
      </View>
      {punched && fresh && !reducedMotion ? (
        <Animated.View
          pointerEvents="none"
          entering={ripple(delay + 180)}
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: SLOT_SIZE / 2,
            borderWidth: 2,
            borderColor: colors.onAccent,
            opacity: 0,
          }}
        />
      ) : null}
      {punched ? (
        <Animated.View
          entering={reducedMotion ? undefined : fresh ? freshStamp(delay) : stamp(delay)}
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: SLOT_SIZE / 2,
            backgroundColor: colors.onAccent,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <SymbolView name={isReward ? "gift.fill" : "scissors"} tintColor={colors.accent} size={18} />
        </Animated.View>
      ) : null}
    </View>
  );
}
