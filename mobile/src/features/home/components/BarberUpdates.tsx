import { useMemo } from "react";
import { View, useWindowDimensions } from "react-native";
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";
import { SymbolView } from "../../../ui/Symbol";
import { Badge, ThemedText } from "../../../ui";
import { elevation, radius, screenPadding, space, useTheme } from "../../../theme";
import type { HomeMessage } from "../model";

/** How much of the next card shows at the edge, so the strip reads as swipeable. */
const PEEK = 28;
const GAP = space.md;

function UpdateCard({
  message,
  width,
  offset,
  step,
  scrollX,
}: {
  message: HomeMessage;
  width: number;
  offset: number;
  step: number;
  scrollX: SharedValue<number>;
}) {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();

  // Cards ease back as they leave the center (spatial consistency); scroll-driven, UI thread.
  const style = useAnimatedStyle(() => {
    if (reducedMotion || step === 0) return {};
    const distance = scrollX.get() - offset;
    return {
      transform: [
        { scale: interpolate(distance, [-step, 0, step], [0.94, 1, 0.94], Extrapolation.CLAMP) },
      ],
      opacity: interpolate(Math.abs(distance), [0, step], [1, 0.6], Extrapolation.CLAMP),
    };
  });

  return (
    <Animated.View
      accessible
      accessibilityLabel={`${message.fresh ? "חדש. " : ""}${message.title}. ${message.body}. ${message.age}`}
      style={[
        {
          width,
          padding: space.xl,
          gap: space.sm,
          borderRadius: radius.lg,
          borderCurve: "continuous",
          backgroundColor: colors.surface,
          boxShadow: elevation.raised,
        },
        style,
      ]}
    >
      <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: space.sm }}>
        <SymbolView name="megaphone.fill" tintColor={colors.accent} size={15} />
        <ThemedText variant="caption" tone="accent" chrome>
          מהמספרה
        </ThemedText>
        <ThemedText variant="caption" tone="muted" chrome>
          {`· ${message.age}`}
        </ThemedText>
        <View style={{ flex: 1 }} />
        {message.fresh ? <Badge label="חדש" /> : null}
      </View>
      <ThemedText variant="headline" numberOfLines={2}>
        {message.title}
      </ThemedText>
      <ThemedText variant="subhead" tone="muted" numberOfLines={3} selectable>
        {message.body}
      </ThemedText>
    </Animated.View>
  );
}

function Dot({ index, offsets, scrollX }: { index: number; offsets: number[]; scrollX: SharedValue<number> }) {
  const { colors } = useTheme();
  const style = useAnimatedStyle(() => {
    const step = Math.abs((offsets[0] ?? 0) - (offsets[1] ?? 0)) || 1;
    const near = interpolate(Math.abs(scrollX.get() - offsets[index]), [0, step], [1, 0], Extrapolation.CLAMP);
    return { width: 6 + near * 12, opacity: 0.35 + near * 0.65 };
  });
  // Width, not scaleX, so the dot keeps round ends; it only re-lays out this tiny row.
  return <Animated.View style={[{ height: 6, borderRadius: 3, backgroundColor: colors.accent }, style]} />;
}

/**
 * Notes from the barber (GET /alerts/active), right under the next booking:
 * a swipeable strip of cards, the next one peeking at the edge. The card in
 * focus sits full size; the others ease back. Hidden when there are none.
 */
export function BarberUpdates({ messages }: { messages: HomeMessage[] }) {
  const { width: screenWidth } = useWindowDimensions();
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const scrollX = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scrollX.set(event.contentOffset.x);
  });

  const single = messages.length === 1;
  const cardWidth = screenWidth - screenPadding * 2 - (single ? 0 : PEEK);
  const step = cardWidth + GAP;
  // Laid out right to left: the first card sits at the right edge, the end of the scroll.
  const maxOffset = Math.max(0, screenPadding * 2 + messages.length * cardWidth + (messages.length - 1) * GAP - screenWidth);
  const offsets = useMemo(
    () => messages.map((_, i) => Math.max(0, maxOffset - i * step)),
    [messages, maxOffset, step],
  );

  if (messages.length === 0) return null;

  return (
    <View style={{ gap: space.md }}>
      <Animated.ScrollView
        ref={scrollRef}
        horizontal
        scrollEnabled={!single}
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToOffsets={offsets}
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}
        // Room for the cards' shadows, which a horizontal scroller would clip.
        style={{ marginHorizontal: -screenPadding, marginVertical: -space.xl }}
        contentContainerStyle={{
          flexDirection: "row-reverse",
          gap: GAP,
          paddingHorizontal: screenPadding,
          paddingVertical: space.xl,
        }}
      >
        {messages.map((message, i) => (
          <UpdateCard
            key={message.id}
            message={message}
            width={cardWidth}
            offset={offsets[i]}
            step={single ? 0 : step}
            scrollX={scrollX}
          />
        ))}
      </Animated.ScrollView>

      {single ? null : (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{ flexDirection: "row-reverse", justifyContent: "center", gap: space.xs }}
        >
          {messages.map((message, i) => (
            <Dot key={message.id} index={i} offsets={offsets} scrollX={scrollX} />
          ))}
        </View>
      )}
    </View>
  );
}
