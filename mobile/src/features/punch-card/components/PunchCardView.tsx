import { useEffect, useState, type ReactNode } from "react";
import { View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { GestureDetector, useCompetingGestures, usePanGesture, useTapGesture } from "react-native-gesture-handler";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Image } from "expo-image";
import { SymbolView } from "../../../ui/Symbol";

import { easing, elevation, haptics, pressScale, radius, space, useTheme } from "../../../theme";
import { ThemedText } from "../../../ui";
import type { PunchCard } from "../../../types";
import { cardAccessibilityLabel } from "../model";
import { PunchSlot } from "./PunchSlot";

const LOGO = require("../../../../assets/new/new-logo-app.png");

/** A wallet card's proportions (ISO/IEC 7810 ID-1). */
const CARD_RATIO = 1.586;
const SLOTS_PER_ROW = 5;
/** First visit: the punches land one after another. */
const STAGGER_MS = 70;
const STAGGER_START_MS = 200;
/**
 * A timed flip, not a spring: it lands exactly on the final angle, so the text
 * is crisp the moment it stops (a spring's settling tail keeps the card a
 * hair off flat, and iOS draws a tilted card's text soft until it rests).
 */
const FLIP_TIMING = { duration: 560, easing: easing.inOut } as const;
const PERSPECTIVE = 1200;

/**
 * Tilt: drag the card sideways and it leans toward the finger like a real card
 * held in the hand (up to TILT_DEG on each axis), while a soft light follows the
 * finger across it. Only a sideways drag starts it, so scrolling the page up and
 * down still works over the card. Let go and it settles flat, on a timed curve
 * (lands exactly flat, so the text is crisp again, like the flip).
 */
const TILT_DEG = 11;
const TILT_SETTLE = { duration: 420, easing: easing.out } as const;
/** The light is white on both themes: it is light, not ink. */
const GLARE = "255, 255, 255";
/** Once per install, after the stamps land, the card leans once to show it can be moved. */
const TILT_HINT_KEY = "punch-card:tilt-hinted";

const clamp = (value: number) => {
  "worklet";
  return Math.min(1, Math.max(-1, value));
};

/** The back of the card, in reading order (also what a screen reader says there). */
const backCopy = (size: number) => ({
  title: "לסטייל טוב מגיע פרס!",
  body: `כל תספורת אצל מוריסו מוסיפה ניקוב לכרטיסייה. בניקוב ה-${size}, התספורת הבאה עלינו.`,
});

/** The back's counter: how many punches are left, or the reward once the card is full. */
const backCounter = (card: PunchCard) =>
  card.isRewardReady
    ? { above: "התספורת", value: null, below: "חינם!", goal: null }
    : { above: "עוד", value: String(card.remaining), below: card.remaining === 1 ? "ניקוב" : "ניקובים", goal: "לתספורת חינם" };

const backAccessibilityLabel = (card: PunchCard) => {
  const copy = backCopy(card.size);
  const counter = backCounter(card);
  const left = card.isRewardReady
    ? "הכרטיסייה מלאה, התספורת הבאה חינם."
    : `${counter.above} ${counter.value} ${counter.below} ${counter.goal}.`;
  return `${copy.title} ${left} ${copy.body}`;
};

/**
 * The punch card as a physical object: a coffee wallet card with the punches
 * as holes. Tapping it flips it over to "how it works" (a crossfade under
 * Reduce Motion). A full card catches the light once when it appears.
 * The screen's signature element: everything around it stays quiet.
 * `flippable={false}` shows the front only (the admin's view of a customer's card).
 */
export function PunchCardView({
  card,
  flippable = true,
  freshFrom = null,
}: {
  card: PunchCard;
  flippable?: boolean;
  /** The first slot punched since the last visit (see useFreshPunches); those land last, harder. */
  freshFrom?: number | null;
}) {
  const reducedMotion = useReducedMotion();
  const [flipped, setFlipped] = useState(false);
  const flip = useSharedValue(0);
  const freshCount = freshFrom === null ? 0 : Math.max(0, card.punches - freshFrom);
  /** The new stamps wait for the others, then land one by one. */
  const freshDelay = (index: number) => STAGGER_START_MS + (freshFrom ?? 0) * STAGGER_MS + 380 + (index - (freshFrom ?? 0)) * 260;

  // Stagger the stamps only on the first render; later punches land at once.
  // Turned off right after the first commit (in a callback, not during render).
  const [stagger, setStagger] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setStagger(false), 0);
    return () => clearTimeout(timer);
  }, []);

  const toggle = () => {
    haptics.select();
    const next = !flipped;
    setFlipped(next);
    flip.set(withTiming(next ? 1 : 0, FLIP_TIMING));
  };

  // New punches: a success tap in the hand as the last new stamp lands.
  const lastFreshDelay = freshCount > 0 ? freshDelay(card.punches - 1) : null;
  useEffect(() => {
    if (lastFreshDelay === null) return;
    const timer = setTimeout(haptics.success, lastFreshDelay + 200);
    return () => clearTimeout(timer);
  }, [lastFreshDelay]);

  // Tilt, on the UI thread: -1..1 on each axis, from the finger's place on the card.
  const tiltX = useSharedValue(0);
  const tiltY = useSharedValue(0);
  const light = useSharedValue(0);
  const pressed = useSharedValue(0);
  const box = useSharedValue({ width: 0, height: 0 });

  const settle = () => {
    "worklet";
    tiltX.set(withTiming(0, TILT_SETTLE));
    tiltY.set(withTiming(0, TILT_SETTLE));
    light.set(withTiming(0, { duration: 320 }));
  };

  const pan = usePanGesture({
    enabled: flippable && !reducedMotion,
    activeOffsetX: [-8, 8],
    failOffsetY: [-14, 14],
    onActivate: () => {
      "worklet";
      light.set(withTiming(1, { duration: 160 }));
    },
    onUpdate: (event) => {
      "worklet";
      const { width, height } = box.get();
      if (width === 0 || height === 0) return;
      tiltX.set(clamp((event.x / width) * 2 - 1));
      tiltY.set(clamp((event.y / height) * 2 - 1));
    },
    onFinalize: () => {
      "worklet";
      settle();
    },
  });

  const tap = useTapGesture({
    enabled: flippable,
    runOnJS: true,
    onBegin: () => {
      if (!reducedMotion) pressed.set(withTiming(1, { duration: 120 }));
    },
    onActivate: toggle,
    onFinalize: () => {
      pressed.set(withTiming(0, { duration: 180 }));
    },
  });
  const gesture = useCompetingGestures(pan, tap);

  // Once per install: a slow lean right, left, and flat, after the stamps landed.
  useEffect(() => {
    if (!flippable || reducedMotion) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let cancelled = false;
    void AsyncStorage.getItem(TILT_HINT_KEY)
      .catch(() => "1")
      .then((hinted) => {
        if (cancelled || hinted) return;
        void AsyncStorage.setItem(TILT_HINT_KEY, "1").catch(() => undefined);
        timer = setTimeout(() => {
          const lean = { duration: 520, easing: easing.inOut } as const;
          tiltX.set(withSequence(withTiming(0.55, lean), withTiming(-0.45, lean), withTiming(0, TILT_SETTLE)));
          light.set(withSequence(withTiming(0.7, lean), withTiming(0.7, lean), withTiming(0, TILT_SETTLE)));
        }, STAGGER_START_MS + card.size * STAGGER_MS + 600);
      });
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
    // Runs once on mount: the hint is about the card, not about its data.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // At rest the card has no transform at all, so its text is drawn sharp.
  const tiltStyle = useAnimatedStyle(() => {
    const x = tiltX.get();
    const y = tiltY.get();
    const p = pressed.get();
    if (x === 0 && y === 0 && p === 0) return { transform: [] };
    return {
      transform: [
        { perspective: PERSPECTIVE },
        { rotateY: `${x * TILT_DEG}deg` },
        { rotateX: `${-y * TILT_DEG * 0.8}deg` },
        { scale: 1 - p * (1 - pressScale) },
      ],
    };
  });
  // The light sits where the finger is (the hint moves it with the lean).
  const lightStyle = useAnimatedStyle(() => {
    const { width, height } = box.get();
    const size = Math.max(width, height) * 1.3;
    return {
      opacity: light.get(),
      width: size,
      height: size,
      transform: [
        { translateX: ((tiltX.get() + 1) / 2) * width - size / 2 },
        { translateY: ((tiltY.get() + 1) / 2) * height - size / 2 },
      ],
    };
  });

  // At rest the face in view has no 3D transform at all (flat layers render
  // sharp text) and the face behind it is simply hidden.
  const frontStyle = useAnimatedStyle(() => {
    const progress = flip.get();
    if (reducedMotion) return { opacity: 1 - progress, transform: [] };
    if (progress === 0) return { opacity: 1, transform: [] };
    if (progress === 1) return { opacity: 0, transform: [] };
    return { opacity: 1, transform: [{ perspective: PERSPECTIVE }, { rotateY: `${progress * -180}deg` }] };
  });
  const backStyle = useAnimatedStyle(() => {
    const progress = flip.get();
    if (reducedMotion) return { opacity: progress, transform: [] };
    if (progress === 1) return { opacity: 1, transform: [] };
    if (progress === 0) return { opacity: 0, transform: [] };
    return { opacity: 1, transform: [{ perspective: PERSPECTIVE }, { rotateY: `${180 - progress * 180}deg` }] };
  });

  if (!flippable) {
    return (
      <View accessible accessibilityLabel={cardAccessibilityLabel(card)} style={{ width: "100%", aspectRatio: CARD_RATIO }}>
        <CardFace shine={card.isRewardReady && !reducedMotion}>
          <FrontContent card={card} stagger={stagger} hint={`עוד ${card.remaining} לתספורת חינם`} freshFrom={null} freshDelay={freshDelay} />
        </CardFace>
      </View>
    );
  }

  const freshHint = freshCount === 1 ? "ניקוב חדש נוסף" : `${freshCount} ניקובים חדשים`;
  const label = flipped ? backAccessibilityLabel(card) : cardAccessibilityLabel(card);

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View
        accessible
        accessibilityRole="button"
        accessibilityLabel={freshCount > 0 && !flipped ? `${freshHint}. ${label}` : label}
        accessibilityHint={flipped ? "מחזיר את הכרטיסייה" : "מציג איך הכרטיסייה עובדת"}
        accessibilityActions={[{ name: "activate" }]}
        onAccessibilityAction={(event) => {
          if (event.nativeEvent.actionName === "activate") toggle();
        }}
        onLayout={(event) => box.set({ width: event.nativeEvent.layout.width, height: event.nativeEvent.layout.height })}
        style={[{ width: "100%", aspectRatio: CARD_RATIO }, tiltStyle]}
      >
        <Animated.View style={[{ position: "absolute", inset: 0, backfaceVisibility: "hidden" }, frontStyle]}>
          <CardFace shine={card.isRewardReady && !reducedMotion}>
            <FrontContent
              card={card}
              stagger={stagger}
              hint={freshCount > 0 ? freshHint : "הקש לפרטים"}
              freshFrom={freshFrom}
              freshDelay={freshDelay}
            />
          </CardFace>
        </Animated.View>
        <Animated.View
          pointerEvents="none"
          style={[{ position: "absolute", inset: 0, backfaceVisibility: "hidden", opacity: 0 }, backStyle]}
        >
          <CardFace>
            <BackContent card={card} />
          </CardFace>
        </Animated.View>

        {/* The light that follows the finger, clipped to the card. */}
        <View
          pointerEvents="none"
          style={{ position: "absolute", inset: 0, borderRadius: radius.lg, borderCurve: "continuous", overflow: "hidden" }}
        >
          <Animated.View
            style={[
              {
                position: "absolute",
                top: 0,
                left: 0,
                borderRadius: 9999,
                backgroundImage: `radial-gradient(circle, rgba(${GLARE}, 0.32) 0%, rgba(${GLARE}, 0.1) 35%, rgba(${GLARE}, 0) 65%)`,
              },
              lightStyle,
            ]}
          />
        </View>
      </Animated.View>
    </GestureDetector>
  );
}

/** The coffee card itself: shadow outside, a clipped layer inside for texture and light. */
function CardFace({ children, shine = false }: { children: ReactNode; shine?: boolean }) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);

  return (
    <View
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={{
        flex: 1,
        borderRadius: radius.lg,
        borderCurve: "continuous",
        backgroundColor: colors.accent,
        boxShadow: elevation.hero,
      }}
    >
      <View
        pointerEvents="none"
        style={{ position: "absolute", inset: 0, borderRadius: radius.lg, borderCurve: "continuous", overflow: "hidden" }}
      >
        <View style={{ position: "absolute", left: -36, bottom: -44, opacity: 0.07 }}>
          <SymbolView name="scissors" tintColor={colors.onAccent} size={190} />
        </View>
        {shine && width > 0 ? <Shine width={width} /> : null}
        <View
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: radius.lg,
            borderCurve: "continuous",
            borderWidth: 1,
            borderColor: colors.onAccent,
            opacity: 0.14,
          }}
        />
      </View>
      <View style={{ flex: 1, padding: space.xl, justifyContent: "space-between" }}>{children}</View>
    </View>
  );
}

/** One sweep of light across a full card, a beat after it appears. */
function Shine({ width }: { width: number }) {
  const { colors } = useTheme();
  const x = useSharedValue(-width);

  useEffect(() => {
    x.set(withDelay(700, withTiming(width * 1.4, { duration: 1300, easing: easing.out })));
  }, [width, x]);

  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }, { rotate: "18deg" }] }));

  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          top: "-40%",
          bottom: "-40%",
          width: width * 0.22,
          backgroundColor: colors.onAccent,
          opacity: 0.16,
        },
        style,
      ]}
    />
  );
}

function FrontContent({
  card,
  stagger,
  hint,
  freshFrom,
  freshDelay,
}: {
  card: PunchCard;
  stagger: boolean;
  hint: string;
  freshFrom: number | null;
  freshDelay: (index: number) => number;
}) {
  const { colors } = useTheme();
  const slots = Array.from({ length: card.size }, (_, index) => index);
  const rows = [slots.slice(0, SLOTS_PER_ROW), slots.slice(SLOTS_PER_ROW)];

  return (
    <>
      <View style={{ flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between" }}>
        <Image
          source={LOGO}
          tintColor={colors.onAccent}
          contentFit="contain"
          accessibilityIgnoresInvertColors
          style={{ width: 96, height: 27 }}
        />
        <ThemedText variant="caption" tone="onAccent" chrome style={{ opacity: 0.75 }}>
          כרטיסיית ניקובים
        </ThemedText>
      </View>

      <View style={{ gap: space.md }}>
        {rows.map((row, rowIndex) => (
          <View key={rowIndex} style={{ flexDirection: "row-reverse", justifyContent: "space-between" }}>
            {row.map((index) => {
              const fresh = freshFrom !== null && index >= freshFrom && index < card.punches;
              return (
                <PunchSlot
                  key={index}
                  punched={index < card.punches}
                  isReward={index === card.size - 1}
                  fresh={fresh}
                  delay={fresh ? freshDelay(index) : stagger ? STAGGER_START_MS + index * STAGGER_MS : 0}
                />
              );
            })}
          </View>
        ))}
      </View>

      <View style={{ flexDirection: "row-reverse", alignItems: "baseline", justifyContent: "space-between" }}>
        <View style={{ flexDirection: "row-reverse", alignItems: "baseline", gap: space.xs }}>
          <ThemedText variant="title" tone="onAccent" chrome style={{ fontVariant: ["tabular-nums"] }}>
            {card.punches}
          </ThemedText>
          <ThemedText variant="subhead" tone="onAccent" chrome style={{ opacity: 0.7 }}>
            {`מתוך ${card.size}`}
          </ThemedText>
        </View>
        <ThemedText variant="footnote" tone="onAccent" chrome style={{ opacity: 0.75 }}>
          {card.isRewardReady ? "כרטיסייה מלאה" : hint}
        </ThemedText>
      </View>
    </>
  );
}

/**
 * The back is a fixed-size card, so its text grows less with Dynamic Type than
 * elsewhere (the full text is in the card's accessibility label).
 */
const BACK_TEXT_SCALE = 1.15;
const NUMERAL_COLUMN = 96;

/**
 * "How it works" set like an editorial page: on one side of a hairline the
 * headline in bold with two plain lines of how it works; on the other the
 * customer's own count as one huge thin numeral, "עוד 4 ניקובים לתספורת
 * חינם" with a small gift by the goal, or a large gift and "התספורת חינם!"
 * once the card is full. Type only, no diagram. A small turn-back mark in the corner
 * says a tap flips the card back.
 */
function BackContent({ card }: { card: PunchCard }) {
  const { colors } = useTheme();
  const copy = backCopy(card.size);
  const counter = backCounter(card);

  return (
    <View style={{ flex: 1, flexDirection: "row-reverse", alignItems: "center", gap: space.lg }}>
      <View style={{ flex: 1, gap: space.sm }}>
        <ThemedText variant="title" tone="onAccent" chrome maxFontSizeMultiplier={BACK_TEXT_SCALE} style={{ fontWeight: "700" }}>
          {copy.title}
        </ThemedText>
        <ThemedText variant="footnote" tone="onAccent" chrome maxFontSizeMultiplier={BACK_TEXT_SCALE} style={{ opacity: 0.8 }}>
          {copy.body}
        </ThemedText>
      </View>

      <View style={{ alignSelf: "stretch", width: 1, backgroundColor: colors.onAccent, opacity: 0.22, marginVertical: space.sm }} />

      <View style={{ width: NUMERAL_COLUMN, alignItems: "center" }}>
        <ThemedText variant="caption" tone="onAccent" chrome align="center" style={{ opacity: 0.75, letterSpacing: 0.6 }}>
          {counter.above}
        </ThemedText>
        {counter.value ? (
          <ThemedText
            variant="display"
            tone="onAccent"
            align="center"
            maxFontSizeMultiplier={BACK_TEXT_SCALE}
            style={{ fontVariant: ["tabular-nums"] }}
          >
            {counter.value}
          </ThemedText>
        ) : (
          <View style={{ height: 68, justifyContent: "center" }}>
            <SymbolView name="gift.fill" tintColor={colors.onAccent} size={40} />
          </View>
        )}
        <ThemedText
          variant="caption"
          tone="onAccent"
          chrome
          align="center"
          style={counter.value ? { opacity: 0.75, letterSpacing: 0.6 } : { fontWeight: "700" }}
        >
          {counter.below}
        </ThemedText>
        {counter.goal ? (
          <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: 3, marginTop: space.xs }}>
            <SymbolView name="gift.fill" tintColor={colors.onAccent} size={11} />
            <ThemedText variant="caption" tone="onAccent" chrome align="center" style={{ fontWeight: "700" }}>
              {counter.goal}
            </ThemedText>
          </View>
        ) : null}
      </View>

      {/* Tap to turn back: a quiet mark in the far corner. */}
      <View pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, opacity: 0.5 }}>
        <SymbolView name="arrow.uturn.backward" tintColor={colors.onAccent} size={14} />
      </View>
    </View>
  );
}
