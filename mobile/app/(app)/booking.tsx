/**
 * Booking on the Moriso design system (MOBILE-DESIGN.md): one step at a time,
 * in the order a customer decides. First only the services; once one is
 * picked it folds into a row and the days appear; a day brings its times; a
 * time brings the summary, an optional note and the one primary action. Each
 * new step fades in and the page scrolls to it. State and data live in
 * useBookingFlow; the page frame (title, safe areas, keyboard) is the shared Page.
 */
import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import { Platform, type ScrollViewInstance } from "react-native";
import { initialWindowMetrics } from "react-native-safe-area-context";
import Animated, { FadeIn } from "react-native-reanimated";
import { router, useFocusEffect, useLocalSearchParams, useNavigation } from "expo-router";

import { space, useTheme } from "../../src/theme";
import { Button, Notice, Page, PageSection, Surface, TextField, ThemedText } from "../../src/ui";
import {
  BookingConfirmed,
  BookingSubmit,
  DayCalendar,
  ServicePicker,
  ServiceSummary,
  StepHeader,
  TimeGrid,
} from "../../src/features/booking/components";
import { useBookingFlow } from "../../src/features/booking/hooks";
import { readBookingEntry, type BookingEntryParams } from "../../src/features/booking/entry";

type SectionKey = "day" | "time" | "submit";

/** Long enough for the tab switch to be on screen before the form empties. */
const LEAVE_CLEAR_DELAY_MS = 400;

/**
 * Scroll offsets are in content coordinates and the top of the screen is under the
 * status bar, so a section lands below it. On iOS the page's top is -statusBar
 * (the Page's native insets). The app is portrait-only: the launch insets hold.
 */
const STATUS_BAR = initialWindowMetrics?.insets.top ?? 0;
const PAGE_TOP = Platform.OS === "ios" ? -STATUS_BAR : 0;

export default function BookingScreen() {
  const { colors } = useTheme();
  const flow = useBookingFlow();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const sectionY = useRef<Partial<Record<SectionKey, number>>>({});
  const [noteOpen, setNoteOpen] = useState(false);

  // A "קביעת תור" button elsewhere (openNewBooking) asks for a new form, maybe
  // with a service picked: ?start=<token>&serviceId=. Handled further down.
  const { start, serviceId } = useLocalSearchParams<BookingEntryParams>();
  const navigation = useNavigation<{ setParams: (params: BookingEntryParams) => void }>();
  const { selectService, reset, confirmed } = flow;

  // Leaving the tab after booking returns it to an empty form, from the top.
  // This is the only place that clears it after a booking: the buttons on the
  // confirmation just navigate. Native tabs report the blur before the switch
  // is on screen, so clearing at once would flash the empty form on the way
  // out; it waits until the other tab is showing, and a quick return cancels it.
  const confirmedRef = useRef(confirmed);
  useEffect(() => {
    confirmedRef.current = confirmed;
  }, [confirmed]);
  const clearTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelClear = () => {
    if (clearTimer.current) clearTimeout(clearTimer.current);
    clearTimer.current = null;
  };
  useEffect(() => cancelClear, []);
  useFocusEffect(
    useCallback(() => {
      cancelClear();
      return () => {
        if (!confirmedRef.current) return;
        clearTimer.current = setTimeout(() => {
          clearTimer.current = null;
          reset();
          setNoteOpen(false);
          sectionY.current = {};
          scrollRef.current?.scrollTo({ y: PAGE_TOP, animated: false });
        }, LEAVE_CLEAR_DELAY_MS);
      };
    }, [reset]),
  );

  const scrollTo = (key: SectionKey) => {
    const y = sectionY.current[key];
    if (y !== undefined) scrollRef.current?.scrollTo({ y: Math.max(PAGE_TOP, y - STATUS_BAR - space.lg), animated: true });
  };

  // A step that is about to appear has no position yet: remember it, and
  // scroll once its layout arrives.
  const pendingScroll = useRef<SectionKey | null>(null);
  const goTo = (key: SectionKey) => {
    if (sectionY.current[key] !== undefined) scrollTo(key);
    else pendingScroll.current = key;
  };
  // Measured on each step's outer wrapper, a direct child of the page's
  // scroll content, so `y` is the step's place on the page (a PageSection
  // inside the fade-in wrapper would report 0, its place in the wrapper).
  const onSectionLayout = (key: SectionKey, y: number) => {
    sectionY.current[key] = y;
    if (pendingScroll.current === key) {
      pendingScroll.current = null;
      scrollTo(key);
    }
  };
  // A step that went away (service changed, day dropped) has no position.
  const forget = (...keys: SectionKey[]) => {
    for (const key of keys) delete sectionY.current[key];
  };

  // A lost time (taken by someone else, or passed) brings the customer back to
  // the times, where the notice explains it and a fresh list is waiting.
  const lost = flow.lost;
  useEffect(() => {
    if (lost) scrollTo("time");
  }, [lost]);

  // Pull to refresh starts over: an empty form, and the services and open days
  // fetched again (the times follow once a service and a day are picked). The cached
  // lists stay on screen while they reload.
  const [refreshing, setRefreshing] = useState(false);
  /** An empty form: nothing picked, no note, no step positions, no pending clear. */
  const clearForm = () => {
    cancelClear();
    reset();
    setNoteOpen(false);
    pendingScroll.current = null;
    sectionY.current = {};
  };
  const refresh = async () => {
    setRefreshing(true);
    clearForm();
    try {
      await Promise.all([flow.services.refetch(), flow.days.refetch()]);
    } finally {
      setRefreshing(false);
    }
  };

  // A new booking from a button elsewhere: start over from the top, with the
  // service picked when one came along (a day or time from an earlier visit
  // never carries over). The params are then cleared on this screen's own
  // route, so the request runs once, and the next tap (same params or not)
  // reads as a new one. Opening the tab from the tab bar sends none: the form
  // stays as it was.
  const startNewBooking = useEffectEvent((entry: { serviceId: string | undefined }) => {
    clearForm();
    if (entry.serviceId) selectService(entry.serviceId);
    scrollRef.current?.scrollTo({ y: PAGE_TOP, animated: false });
    navigation.setParams({ start: undefined, serviceId: undefined });
  });
  useEffect(() => {
    const entry = readBookingEntry({ start, serviceId });
    // The params are a request from outside (navigation), consumed once and cleared: syncing
    // with an external system, which is what an effect is for.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (entry) startNewBooking(entry);
  }, [start, serviceId]);

  const nextDay = () => {
    const index = flow.days.items.findIndex((d) => d.date === flow.date);
    const next = flow.days.items[index + 1];
    if (next) flow.selectDate(next.date);
  };

  return (
    <Page title="קביעת תור" ref={scrollRef} onRefresh={() => void refresh()} refreshing={refreshing}>
          {flow.confirmed ? (
            <BookingConfirmed
              booking={flow.confirmed}
              onDone={() => router.navigate("/(app)/home")}
              onViewBookings={() => router.navigate("/(app)/my-bookings")}
            />
          ) : (
            <>
              <PageSection>
                <StepHeader number={1} label="בחירת שירות" done={!!flow.service} />
                {flow.service ? (
                  <ServiceSummary
                    service={flow.service}
                    onChange={() => {
                      forget("day", "time", "submit");
                      flow.changeService();
                    }}
                  />
                ) : (
                  <ServicePicker
                    services={flow.services.services}
                    selectedId={undefined}
                    onSelect={(id) => {
                      flow.selectService(id);
                      goTo("day");
                    }}
                    isLoading={flow.services.isLoading}
                    isError={flow.services.isError}
                    onRetry={() => void flow.services.refetch()}
                  />
                )}
              </PageSection>

              {flow.service ? (
                <Animated.View entering={FadeIn.duration(250)} onLayout={(e) => onSectionLayout("day", e.nativeEvent.layout.y)}>
                  <PageSection>
                    <StepHeader number={2} label="באיזה יום?" done={!!flow.date} />
                    <Surface>
                      <DayCalendar
                        days={flow.days.items}
                        selected={flow.date}
                        onSelect={(next) => {
                          flow.selectDate(next);
                          goTo("time");
                        }}
                        isLoading={flow.days.isLoading}
                        isError={flow.days.isError}
                        onRetry={() => void flow.days.refetch()}
                      />
                    </Surface>
                  </PageSection>
                </Animated.View>
              ) : null}

              {flow.service && flow.date ? (
                <Animated.View entering={FadeIn.duration(250)} onLayout={(e) => onSectionLayout("time", e.nativeEvent.layout.y)}>
                  <PageSection>
                    <StepHeader number={3} label="באיזו שעה?" done={!!flow.time} />
                    <Surface style={{ gap: space.lg }}>
                      <ThemedText variant="headline">{flow.dateLabel}</ThemedText>
                      {lost ? (
                        <Animated.View key={lost.time} entering={FadeIn.duration(200)}>
                          <Notice
                            title={lost.reason === "taken" ? `השעה ${lost.time} נתפסה` : `השעה ${lost.time} כבר עברה`}
                            message={
                              lost.reason === "taken"
                                ? "מישהו הספיק לקבוע אותה לפני רגע. השעות כאן מעודכנות, בחר שעה אחרת."
                                : "השעות כאן מעודכנות, בחר שעה אחרת."
                            }
                            style={{ backgroundColor: colors.background }}
                          />
                        </Animated.View>
                      ) : null}
                      <TimeGrid
                        key={flow.date}
                        times={flow.times.items}
                        selected={flow.time}
                        onSelect={(time) => {
                          flow.selectTime(time);
                          goTo("submit");
                        }}
                        needsService={false}
                        isLoading={flow.times.isLoading}
                        isError={flow.times.isError}
                        onRetry={() => void flow.times.refetch()}
                        onOtherDay={flow.days.items.at(-1)?.date !== flow.date ? nextDay : undefined}
                      />
                    </Surface>
                  </PageSection>
                </Animated.View>
              ) : null}

              {flow.service && flow.date && (flow.time || flow.error) ? (
                <Animated.View
                  entering={FadeIn.duration(250)}
                  style={{ gap: space.md }}
                  onLayout={(e) => onSectionLayout("submit", e.nativeEvent.layout.y)}
                >
                  {noteOpen || flow.notes ? (
                    <Animated.View entering={FadeIn.duration(200)}>
                      <TextField
                        label="הערה לספר"
                        optional
                        placeholder="למשל: קצר בצדדים, בלי מכונה"
                        value={flow.notes}
                        onChangeText={flow.setNotes}
                        multiline
                        maxLength={300}
                        autoFocus={noteOpen && !flow.notes}
                        autoComplete="off"
                        textContentType="none"
                      />
                    </Animated.View>
                  ) : (
                    <Button
                      variant="plain"
                      label="הוספת הערה לספר"
                      icon="square.and.pencil"
                      onPress={() => setNoteOpen(true)}
                      style={{ alignSelf: "flex-end" }}
                    />
                  )}
                  <BookingSubmit
                    service={flow.service}
                    dayLabel={flow.dateLabel}
                    time={flow.time}
                    onSubmit={() => void flow.submit()}
                    submitting={flow.submitting}
                    error={flow.error}
                    timeLost={!!lost}
                  />
                </Animated.View>
              ) : null}
            </>
          )}
    </Page>
  );
}
