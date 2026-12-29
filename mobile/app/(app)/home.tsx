/**
 * Customer home on the Moriso design system (MOBILE-DESIGN.md): the shop photo,
 * the next booking on clear glass, the barber's notes, the services (each opens
 * booking with that service picked) and the shop. Guests see the same page;
 * booking leads them to sign-in.
 */
import { useMemo, useState } from "react";
import { Linking, Platform, RefreshControl, View, useWindowDimensions } from "react-native";
import Animated, { LayoutAnimationConfig, useAnimatedScrollHandler, useSharedValue } from "react-native-reanimated";
import { StatusBar } from "expo-status-bar";
import { router } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { useScreenInsets } from "../../src/hooks/useScreenInsets";

import { haptics, screenPadding, sectionGap, space, useTheme } from "../../src/theme";
import { Button, LoadFailed, Notice, SectionHeader, StaleNotice, Surface, ThemedText } from "../../src/ui";
import { BRAND_BAR_BOTTOM, BrandBar, ShopBackdrop } from "../../src/features/brand";
import { useActiveServices, useConfirmCancelBooking } from "../../src/features/booking/hooks";
import { openNewBooking } from "../../src/features/booking/navigation";
import { BarberUpdates } from "../../src/features/home/components/BarberUpdates";
import { GuestHero, HeroPlaceholder, InviteHero, NextBookingHero } from "../../src/features/home/components/NextBookingHero";
import { ServicesGrid, ShopSection } from "../../src/features/home/components/HomeSections";
import { useHome, useMyBooking } from "../../src/features/home/hooks";
import { useQuickBookTimes } from "../../src/features/home/hooks/useQuickBookTimes";
import { countdownLabel, greetingLine, nearestFreeTimeLine, toHomeMessage } from "../../src/features/home/model";
import { useCurrentUserQuery } from "../../src/features/auth/hooks";
import { formatBookingDate } from "../../src/features/home/utils/bookings";
import { useSettingsQuery } from "../../src/features/settings/hooks";
import { useAuth, useIsOnline } from "../../src/hooks";
import { normalizeDateKey, parseDateKey } from "../../src/utils/calendar";
import { hasBusinessLocation, openBusinessLocation } from "../../src/utils/maps";
import { callPhone } from "../../src/utils/phone";

/** How far the glass card reaches down over the photo before the photo melts into the page. */
const CARD_OVERLAP = 210;
/** Clears the floating tab bar at the bottom of the page (signed in only; guests have none). */
const TAB_BAR_CLEARANCE = 96;
const isIOS = Platform.OS === "ios";

export default function HomeScreen() {
  const insets = useScreenInsets();
  const { height } = useWindowDimensions();
  const { scheme, colors } = useTheme();
  const queryClient = useQueryClient();
  const topPadding = insets.top + space.sm;
  // Safe areas are native on iOS ("automatic"): at rest the offset is -insets.top.
  // Pull to refresh keeps the native gesture (RefreshControl), but on iOS its own
  // spinner would land in the middle of the shop photo, behind nothing: it is hidden,
  // and BrandBar shows the spinner coming out from under the fixed logo instead,
  // driven by the same scroll offset. Android draws its native disc there
  // (progressViewOffset).
  const nativeTop = isIOS ? insets.top : 0;

  const photoHeight = Math.round(height * 0.62);
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    // Measured from the resting position, so 0 at rest and negative while pulling.
    scrollY.set(event.contentOffset.y + nativeTop);
  });

  // Data
  const { isAuthenticated } = useAuth();
  const online = useIsOnline();
  const { data: user } = useCurrentUserQuery();
  const { alerts } = useHome();
  const myBooking = useMyBooking();
  const servicesQuery = useActiveServices();
  const { data: settings } = useSettingsQuery();
  const { confirmCancel, cancellingId, failure: cancelFailure } = useConfirmCancelBooking();

  const messages = useMemo(() => alerts.map((alert) => toHomeMessage(alert)), [alerts]);
  const { services } = servicesQuery;
  const bookings = isAuthenticated ? myBooking.bookings : [];
  const nextBooking = bookings[0] ?? null;

  const bookingClosed = settings?.isBookingEnabled === false;
  const canBook = isAuthenticated && !bookingClosed;
  // The invitation card names the nearest free time, sized for the first service.
  const quickTimes = useQuickBookTimes(services[0]?.durationMinutes ?? null, { enabled: canBook });
  const [refreshing, setRefreshing] = useState(false);

  // Actions
  /** A new booking form, with the service tapped here already picked. Guests sign in first. */
  const openBookingScreen = (serviceId?: string) =>
    isAuthenticated
      ? openNewBooking(serviceId)
      : router.replace("/(auth)/login");
  const navigate = settings && hasBusinessLocation(settings) ? () => openBusinessLocation(settings) : undefined;
  const phone = settings?.phone?.trim();
  const instagram = settings?.instagramUrl?.trim();

  const bookService = (id: string) => {
    haptics.select();
    openBookingScreen(id);
  };

  const refresh = async () => {
    setRefreshing(true);
    try {
      await queryClient.refetchQueries({ type: "active" });
    } finally {
      setRefreshing(false);
    }
  };

  // Hero
  const greeting = greetingLine(isAuthenticated ? user?.full_name : undefined);
  const nearestTimes = canBook ? quickTimes.times : [];
  let hero;
  const timesPending = canBook && (servicesQuery.isLoading || quickTimes.isLoading);
  // Only the bookings hold the card back: with none booked, the invitation shows
  // at once and its line about the nearest free time follows (a placeholder line
  // meanwhile), instead of waiting on the services, the open days and the slots.
  if (isAuthenticated && myBooking.isLoading) {
    hero = <HeroPlaceholder greeting={greeting} />;
  } else if (nextBooking) {
    hero = (
      <NextBookingHero
        greeting={greeting}
        time={nextBooking.startTime.slice(0, 5)}
        date={formatBookingDate(nextBooking.bookingDate)}
        service={nextBooking.service?.name ?? ""}
        countdown={countdownLabel(normalizeDateKey(parseDateKey(nextBooking.bookingDate)))}
        moreCount={bookings.length - 1}
        onNavigate={navigate}
        onCall={phone ? () => callPhone(phone) : undefined}
        onCancel={myBooking.cancelState(nextBooking) === "open" ? () => confirmCancel(nextBooking) : undefined}
        cancelling={cancellingId === nextBooking.id}
        onBookAnother={bookingClosed ? undefined : () => openBookingScreen()}
      />
    );
  } else if (isAuthenticated && myBooking.isLoadingError) {
    // Inviting to book while the existing booking failed to load could double-book.
    hero = <LoadFailed what="את התור שלך" onRetry={() => void myBooking.refetch()} />;
  } else if (isAuthenticated) {
    const nearest = nearestTimes[0];
    hero = (
      <InviteHero
        greeting={greeting}
        note={
          nearest
            ? nearestFreeTimeLine(nearest.date, nearest.time)
            : timesPending
              ? null
              : online
                ? "בוחרים שעה ונשמור לך מקום."
                : "אין חיבור לאינטרנט. השעות הפנויות יופיעו כשהחיבור יחזור."
        }
        onBook={() => openBookingScreen()}
      />
    );
  } else {
    hero = (
      <GuestHero onRegister={() => router.replace("/(auth)/register")} onLogin={() => router.replace("/(auth)/login")} />
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar style={scheme === "dark" ? "light" : "dark"} />
      <ShopBackdrop scrollY={scrollY} height={photoHeight} />
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor={isIOS ? "transparent" : colors.accent}
            progressViewOffset={insets.top + BRAND_BAR_BOTTOM}
          />
        }
        contentContainerStyle={{
          paddingTop: topPadding - nativeTop,
          paddingBottom: isIOS ? space.huge : insets.bottom + (isAuthenticated ? TAB_BAR_CLEARANCE : space.huge),
          paddingHorizontal: screenPadding,
          gap: sectionGap,
        }}
      >
        {/* The room shows through above the card; the brand bar sits over its top. */}
        <View style={{ height: Math.max(photoHeight - CARD_OVERLAP - topPadding - sectionGap, 80) }} />

        {/* The booking and the barber's notes read as one block. */}
        <View style={{ gap: space.lg }}>
          {/* Cached data shows at once on the first render; a card that replaces another fades in. */}
          <LayoutAnimationConfig skipEntering>{hero}</LayoutAnimationConfig>
          {isAuthenticated ? <StaleNotice query={myBooking.query} /> : null}
          {nextBooking && cancelFailure?.id === nextBooking.id ? <Notice title="התור לא בוטל" message={cancelFailure.message} /> : null}
          <BarberUpdates messages={messages} />
        </View>

        {/* The services sit a step closer to the notes above than sections usually do. */}
        {servicesQuery.isError ? (
          <View style={{ gap: space.md, marginTop: -space.sm }}>
            <SectionHeader title="השירותים שלנו" />
            <Notice title="לא הצלחנו לטעון את השירותים" message="בדוק את החיבור ונסה שוב." />
            <Button variant="plain" label="נסה שוב" onPress={() => void servicesQuery.refetch()} />
          </View>
        ) : services.length > 0 ? (
          <View style={{ gap: space.md, marginTop: -space.sm }}>
            {bookingClosed ? (
              <Surface style={{ gap: space.xs }}>
                <ThemedText variant="headline">ההזמנה באפליקציה סגורה כרגע</ThemedText>
                <ThemedText variant="subhead" tone="muted">
                  אפשר לקבוע תור בטלפון, דרך כפתור החיוג למטה.
                </ThemedText>
              </Surface>
            ) : null}
            <ServicesGrid services={services} onPick={bookingClosed ? undefined : bookService} />
          </View>
        ) : null}

        <ShopSection
          onNavigate={navigate}
          onCall={phone ? () => callPhone(phone) : undefined}
          onInstagram={instagram ? () => void Linking.openURL(instagram) : undefined}
        />
      </Animated.ScrollView>

      <BrandBar pull={isIOS ? scrollY : undefined} refreshing={refreshing} />
    </View>
  );
}
