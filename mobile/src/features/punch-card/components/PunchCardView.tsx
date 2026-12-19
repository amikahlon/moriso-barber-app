import { useEffect, useState, type ReactNode } from "react";
import { View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import { Image } from "expo-image";
import { SymbolView } from "../../../ui/Symbol";

import { easing, elevation, haptics, radius, space, useTheme } from "../../../theme";
import { PressableScale, ThemedText } from "../../../ui";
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

/** The back of the card, in reading order (also what a screen reader says there). */
const backCopy = (size: number) => ({
  title: "לסטייל טוב מגיע פרס!",
  body: "בסיום כל תספורת, מוריסו מוסיף לך ניקוב לכרטיסייה.",
  question: `הגעת ל-${size} ניקובים?`,
  reward: "התספורת הבאה על מוריסו!",
});
const backAccessibilityLabel = (size: number) => Object.values(backCopy(size)).join(" ");

/**
 * The punch card as a physical object: a coffee wallet card with the punches
 * as holes. Tapping it flips it over to "how it works" (a crossfade under
 * Reduce Motion). A full card catches the light once when it appears.
 * The screen's signature element: everything around it stays quiet.
 * `flippable={false}` shows the front only (the admin's view of a customer's card).
 */
export function PunchCardView({ card, flippable = true }: { card: PunchCard; flippable?: boolean }) {
  const reducedMotion = useReducedMotion();
  const [flipped, setFlipped] = useState(false);
  const flip = useSharedValue(0);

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
          <FrontContent card={card} stagger={stagger} hint={`עוד ${card.remaining} לתספורת חינם`} />
        </CardFace>
      </View>
    );
  }

  return (
    <PressableScale
      onPress={toggle}
      accessibilityLabel={flipped ? backAccessibilityLabel(card.size) : cardAccessibilityLabel(card)}
      accessibilityHint={flipped ? "מחזיר את הכרטיסייה" : "מציג איך הכרטיסייה עובדת"}
      style={{ width: "100%", aspectRatio: CARD_RATIO }}
    >
      <Animated.View style={[{ position: "absolute", inset: 0, backfaceVisibility: "hidden" }, frontStyle]}>
        <CardFace shine={card.isRewardReady && !reducedMotion}>
          <FrontContent card={card} stagger={stagger} hint="הקש לפרטים" />
        </CardFace>
      </Animated.View>
      <Animated.View
        pointerEvents="none"
        style={[{ position: "absolute", inset: 0, backfaceVisibility: "hidden", opacity: 0 }, backStyle]}
      >
        <CardFace>
          <BackContent size={card.size} />
        </CardFace>
      </Animated.View>
    </PressableScale>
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

function FrontContent({ card, stagger, hint }: { card: PunchCard; stagger: boolean; hint: string }) {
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
            {row.map((index) => (
              <PunchSlot
                key={index}
                punched={index < card.punches}
                isReward={index === card.size - 1}
                delay={stagger ? STAGGER_START_MS + index * STAGGER_MS : 0}
              />
            ))}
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
const STRIP_DOT = 10;
const STRIP_GIFT = 30;

/**
 * "How it works", told as a little story: the headline, one plain sentence,
 * then the card itself in miniature (a row of punch rings that ends in a
 * bright gift), and the reward set under it, the question quiet and the
 * answer bold. A small turn-back mark in the corner says a tap flips it back.
 */
function BackContent({ size }: { size: number }) {
  const { colors } = useTheme();
  const copy = backCopy(size);
  const rings = Array.from({ length: Math.max(size - 1, 0) }, (_, index) => index);

  return (
    <>
      <View style={{ gap: space.xs }}>
        <View style={{ flexDirection: "row-reverse", alignItems: "flex-start", gap: space.md }}>
          <ThemedText variant="title" tone="onAccent" chrome maxFontSizeMultiplier={BACK_TEXT_SCALE} style={{ flex: 1 }}>
            {copy.title}
          </ThemedText>
          <View style={{ opacity: 0.55, paddingTop: 5 }}>
            <SymbolView name="arrow.uturn.backward" tintColor={colors.onAccent} size={15} />
          </View>
        </View>
        <ThemedText variant="footnote" tone="onAccent" chrome maxFontSizeMultiplier={BACK_TEXT_SCALE} style={{ opacity: 0.8 }}>
          {copy.body}
        </ThemedText>
      </View>

      {/* The card in miniature: punches on a thread, the last one is the gift. */}
      <View style={{ flexDirection: "row-reverse", alignItems: "center", height: STRIP_GIFT }}>
        <View
          style={{
            position: "absolute",
            right: STRIP_DOT / 2,
            left: STRIP_GIFT / 2,
            height: 1,
            backgroundColor: colors.onAccent,
            opacity: 0.25,
          }}
        />
        <View style={{ flex: 1, flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center", marginLeft: space.sm }}>
          {rings.map((index) => (
            <View
              key={index}
              style={{
                width: STRIP_DOT,
                height: STRIP_DOT,
                borderRadius: STRIP_DOT / 2,
                // All alike: an illustration, never mistaken for the customer's own punches.
                backgroundColor: colors.accent,
                borderWidth: 1.5,
                borderColor: colors.onAccent,
                opacity: 0.6,
              }}
            />
          ))}
        </View>
        <View
          style={{
            width: STRIP_GIFT,
            height: STRIP_GIFT,
            borderRadius: STRIP_GIFT / 2,
            backgroundColor: colors.onAccent,
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 0 0 4px rgba(255,255,255,0.18)",
          }}
        >
          <SymbolView name="gift.fill" tintColor={colors.accent} size={16} />
        </View>
      </View>

      <View style={{ gap: 1 }}>
        <ThemedText variant="footnote" tone="onAccent" chrome maxFontSizeMultiplier={BACK_TEXT_SCALE} style={{ opacity: 0.75 }}>
          {copy.question}
        </ThemedText>
        <ThemedText variant="headline" tone="onAccent" chrome maxFontSizeMultiplier={BACK_TEXT_SCALE} style={{ fontWeight: "700" }}>
          {copy.reward}
        </ThemedText>
      </View>
    </>
  );
}
