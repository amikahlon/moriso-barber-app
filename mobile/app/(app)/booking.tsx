/**
 * Booking on the Moriso design system (MOBILE-DESIGN.md): one page, top to
 * bottom in the order a customer decides: the service, then when (day and
 * time in one sheet), then the one primary action, with an optional note
 * folded away above it. State and data live in useBookingFlow; the page
 * frame (title, safe areas, keyboard) is the shared Page.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet, View, type ScrollViewInstance } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";

import { space, useTheme } from "../../src/theme";
import { Button, Notice, Page, PageSection, Surface, TextField } from "../../src/ui";
import {
  BookingConfirmed,
  BookingSubmit,
  DayCalendar,
  ServicePicker,
  TimeGrid,
} from "../../src/features/booking/components";
import { useBookingFlow } from "../../src/features/booking/hooks";

type SectionKey = "when" | "submit";

export default function BookingScreen() {
  const { colors } = useTheme();
  const flow = useBookingFlow();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const sectionY = useRef<Partial<Record<SectionKey, number>>>({});
  const [noteOpen, setNoteOpen] = useState(false);

  // Home can open this tab with a service already picked (?serviceId=).
  const { serviceId } = useLocalSearchParams<{ serviceId?: string }>();
  const { selectService, reset, confirmed } = flow;
  useEffect(() => {
    if (serviceId) selectService(serviceId);
  }, [serviceId, selectService]);

  // Leaving the tab after booking returns it to an empty form.
  const confirmedRef = useRef(confirmed);
  useEffect(() => {
    confirmedRef.current = confirmed;
  }, [confirmed]);
  useFocusEffect(
    useCallback(
      () => () => {
        if (confirmedRef.current) {
          reset();
          setNoteOpen(false);
        }
      },
      [reset],
    ),
  );

  const scrollTo = (key: SectionKey) => {
    const y = sectionY.current[key];
    if (y !== undefined) scrollRef.current?.scrollTo({ y: Math.max(0, y - space.lg), animated: true });
  };

  // A lost time (taken by someone else, or passed) brings the customer back to
  // the times, where the notice explains it and a fresh list is waiting.
  const lost = flow.lost;
  useEffect(() => {
    if (lost) scrollTo("when");
  }, [lost]);

  const nextDay = () => {
    const index = flow.days.items.findIndex((d) => d.date === flow.date);
    const next = flow.days.items[index + 1];
    if (next) flow.selectDate(next.date);
  };

  return (
    <Page title="קביעת תור" ref={scrollRef}>
          {flow.confirmed ? (
            <BookingConfirmed
              booking={flow.confirmed}
              onDone={() => {
                reset();
                setNoteOpen(false);
                router.navigate("/(app)/home");
              }}
              onViewBookings={() => {
                reset();
                setNoteOpen(false);
                router.navigate("/(app)/my-bookings");
              }}
            />
          ) : (
            <>
              <PageSection label="שירות">
                <ServicePicker
                  services={flow.services.services}
                  selectedId={flow.service?.id}
                  onSelect={(id) => {
                    flow.selectService(id);
                    scrollTo("when");
                  }}
                  isLoading={flow.services.isLoading}
                  isError={flow.services.isError}
                  onRetry={() => void flow.services.refetch()}
                />
              </PageSection>

              {/* Day and time are one decision, so they share one sheet. */}
              <PageSection label="מתי" onLayoutY={(y) => (sectionY.current.when = y)}>
                <Surface style={{ gap: space.lg }}>
                  <DayCalendar
                    days={flow.days.items}
                    selected={flow.date}
                    onSelect={flow.selectDate}
                    isLoading={flow.days.isLoading}
                    isError={flow.days.isError}
                    onRetry={() => void flow.days.refetch()}
                  />
                  <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.border }} />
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
                      scrollTo("submit");
                    }}
                    needsService={!flow.service}
                    isLoading={flow.times.isLoading}
                    isError={flow.times.isError}
                    onRetry={() => void flow.times.refetch()}
                    onOtherDay={flow.days.items.at(-1)?.date !== flow.date ? nextDay : undefined}
                  />
                </Surface>
              </PageSection>

              <View style={{ gap: space.md }} onLayout={(e) => (sectionY.current.submit = e.nativeEvent.layout.y)}>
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
              </View>
            </>
          )}
    </Page>
  );
}
