import { useEffect, useMemo, useRef, useState } from "react";
import { View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useQuery } from "@tanstack/react-query";

import { scheduleApi, serverErrorMessage } from "../../../../api";
import { haptics, sectionGap, space } from "../../../../theme";
import type { AdminCreateBookingDto } from "../../../../types";
import { Button, IconButton, Notice, PageSection, Sheet, Surface, TextField, ThemedText } from "../../../../ui";
import { ServicePicker, ServiceSummary } from "../../../booking/components";
import { toHomeService } from "../../../home/model";
import { TimeGrid } from "../../../booking/components/TimeGrid";
import { freeTimes } from "../../../booking/model";
import { useShopTimeZone } from "../../../settings/hooks";
import { adminKeys } from "../../constants/queryKeys";
import { useAdminCreateBooking, useServicesManager } from "../../hooks";
import { dayTitle, durationLabel, isTime, toMinutes } from "../../model";
import { normalizeTime } from "../hours/timeRange";
import { CustomerPicker, type BookingFor } from "./CustomerPicker";

/** Admin bookings move in 5-minute steps (start and length), as the server requires. */
const STEP = 5;
const MAX_LENGTH = 8 * 60;

/** Where a new booking starts: a day, and a time when a free gap was tapped. */
export interface NewBookingRequest {
  /** YYYY-MM-DD */
  date: string;
  time?: string;
}

/**
 * The admin books on a given day, top to bottom: who (registered or a
 * walk-in), which service, how long (the service's length by default, in
 * 5-minute steps; the price stays the service's), and when: the free times
 * for that length, or any 5-minute mark typed by hand. Opened from a free
 * gap, that time is chosen as soon as the service is (or typed in, if the
 * service doesn't fit there on the grid). One primary action.
 */
export function NewBookingSheet({ request, onClose }: { request: NewBookingRequest | null; onClose: () => void }) {
  const date = request?.date ?? null;
  const servicesManager = useServicesManager();
  const { services } = servicesManager;
  const create = useAdminCreateBooking();
  /** Set the moment a booking is sent: a fast double tap must not book twice. */
  const inFlight = useRef(false);
  const active = useMemo(() => services.filter((service) => service.isActive), [services]);
  // The same rows the customer picks from: symbol, name, price (and here the length).
  const choices = useMemo(() => active.map(toHomeService), [active]);

  const [bookingFor, setBookingFor] = useState<BookingFor>({ kind: "customer", customer: null });
  const [serviceId, setServiceId] = useState<string>();
  const [length, setLength] = useState(0);
  const [time, setTime] = useState<string>();
  const [manual, setManual] = useState(false);
  const [manualTime, setManualTime] = useState("");
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<{ who?: string; time?: string }>({});
  const [suggested, setSuggested] = useState<string>();

  // A blank form every time the sheet opens. Adjusted during render, React's
  // pattern for state that follows a prop.
  const [shownFor, setShownFor] = useState<NewBookingRequest | null>(null);
  if (request !== shownFor) {
    setShownFor(request);
    if (request) {
      setBookingFor({ kind: "customer", customer: null });
      setServiceId(undefined);
      setLength(0);
      setTime(undefined);
      setManual(false);
      setManualTime("");
      setNotes("");
      setErrors({});
      setSuggested(request.time);
    }
  }
  // The last booking's failed request must not show on this one.
  const resetCreate = create.reset;
  useEffect(() => {
    if (request) resetCreate();
  }, [request, resetCreate]);

  const service = active.find((s) => s.id === serviceId);
  const choice = choices.find((s) => s.id === serviceId);

  const slots = useQuery({
    queryKey: adminKeys.slots(date, length),
    queryFn: () => scheduleApi.getSlots(date!, length),
    enabled: !!date && length > 0,
    staleTime: 0,
  });
  const timeZone = useShopTimeZone();
  const times = useMemo(
    () => (date && slots.data ? freeTimes(date, slots.data, new Date(), timeZone) : []),
    [date, slots.data, timeZone],
  );

  // The tapped gap's time, once the free times for the chosen length are in.
  // Adjusted during render: it follows the loaded times, once.
  if (suggested && slots.data && !slots.isFetching) {
    if (times.includes(suggested)) setTime(suggested);
    else {
      setManual(true);
      setManualTime(suggested);
    }
    setSuggested(undefined);
  }

  const pickService = (id: string) => {
    const next = active.find((s) => s.id === id);
    setServiceId(id);
    setLength(next?.durationMinutes ?? 30);
    setTime(undefined);
  };

  const stepLength = (direction: 1 | -1) => {
    const next = Math.min(MAX_LENGTH, Math.max(STEP, length + direction * STEP));
    if (next === length) return;
    haptics.select();
    setLength(next);
    setTime(undefined);
  };

  const startTime = manual ? normalizeTime(manualTime) : time;

  const submit = () => {
    if (!date || !service || inFlight.current) return;
    const nextErrors: typeof errors = {};
    if (bookingFor.kind === "customer" && !bookingFor.customer) nextErrors.who = "בחר לקוח מהרשימה, או עבור ללקוח מזדמן.";
    if (bookingFor.kind === "guest" && bookingFor.name.trim().length < 2) nextErrors.who = "כתוב את שם הלקוח.";
    if (!startTime) nextErrors.time = "בחר שעה.";
    else if (!isTime(startTime) || toMinutes(startTime) % STEP !== 0) nextErrors.time = "שעה בפורמט 10:05, בקפיצות של 5 דקות.";
    setErrors(nextErrors);
    if (nextErrors.who || nextErrors.time || !startTime) {
      haptics.error();
      return;
    }

    const base = {
      serviceId: service.id,
      date,
      startTime,
      notes: notes.trim() || undefined,
      durationMinutes: length !== service.durationMinutes ? length : undefined,
    };
    const dto: AdminCreateBookingDto =
      bookingFor.kind === "customer"
        ? { ...base, customerId: bookingFor.customer!.id }
        : { ...base, guestName: bookingFor.name.trim(), guestPhone: bookingFor.phone.trim() || undefined };

    haptics.confirm();
    inFlight.current = true;
    create.mutate(dto, {
      onSettled: () => {
        inFlight.current = false;
      },
      onSuccess: () => {
        haptics.success();
        onClose();
      },
      onError: () => {
        haptics.error();
        void slots.refetch();
      },
    });
  };

  return (
    <Sheet visible={!!date} title="תור חדש" onClose={onClose}>
      {date ? (
        <>
          <ThemedText variant="headline" tone="muted">
            {request?.time ? `${dayTitle(date)} · ${request.time}` : dayTitle(date)}
          </ThemedText>

          <PageSection label="למי">
            <CustomerPicker
              value={bookingFor}
              onChange={(next) => {
                setBookingFor(next);
                setErrors((e) => ({ ...e, who: undefined }));
              }}
              nameError={errors.who}
            />
          </PageSection>

          <PageSection label="שירות">
            {choice ? (
              <ServiceSummary
                service={choice}
                detail={durationLabel(choice.durationMinutes)}
                onChange={() => {
                  setServiceId(undefined);
                  setLength(0);
                  setTime(undefined);
                }}
              />
            ) : (
              <ServicePicker
                services={choices}
                selectedId={undefined}
                onSelect={pickService}
                detail={(s) => durationLabel(s.durationMinutes)}
                isLoading={servicesManager.isLoading}
                isError={servicesManager.isLoadingError}
                onRetry={() => void servicesManager.refetch()}
              />
            )}
          </PageSection>

          {service ? (
            <Animated.View entering={FadeIn.duration(200)} style={{ gap: sectionGap }}>
              <PageSection label="אורך התור">
                <Surface style={{ flexDirection: "row-reverse", alignItems: "center", gap: space.md }}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <ThemedText variant="headline">{durationLabel(length)}</ThemedText>
                    <ThemedText variant="footnote" tone="muted">
                      {length === service.durationMinutes
                        ? `האורך הרגיל של ${service.name}`
                        : `רק לתור הזה. המחיר נשאר ₪${service.price}`}
                    </ThemedText>
                  </View>
                  <IconButton symbol="plus" label="הארכה ב-5 דקות" onPress={() => stepLength(1)} />
                  <IconButton symbol="minus" label="קיצור ב-5 דקות" onPress={() => stepLength(-1)} />
                </Surface>
              </PageSection>

              <PageSection label="שעה">
                <Surface style={{ gap: space.lg }}>
                  {manual ? (
                    <TextField
                      label="שעת התחלה"
                      helper="כל שעה בקפיצות של 5 דקות, בתוך שעות העבודה."
                      placeholder="10:05"
                      value={manualTime}
                      onChangeText={(value) => {
                        setManualTime(value);
                        setErrors((e) => ({ ...e, time: undefined }));
                      }}
                      onBlur={() => setManualTime(normalizeTime(manualTime))}
                      keyboardType="numbers-and-punctuation"
                      maxLength={5}
                      align="center"
                      error={errors.time}
                    />
                  ) : (
                    <>
                      <TimeGrid
                        key={`${date}-${length}`}
                        times={times}
                        selected={time}
                        onSelect={(next) => {
                          setTime(next);
                          setErrors((e) => ({ ...e, time: undefined }));
                        }}
                        needsService={false}
                        isLoading={slots.isLoading}
                        isError={slots.isLoadingError}
                        onRetry={() => void slots.refetch()}
                      />
                      {errors.time ? (
                        <ThemedText variant="footnote" tone="destructive">
                          {errors.time}
                        </ThemedText>
                      ) : null}
                    </>
                  )}
                  <Button
                    variant="plain"
                    label={manual ? "בחירה מהשעות הפנויות" : "שעה אחרת (בקפיצות של 5 דקות)"}
                    icon={manual ? "square.grid.2x2" : "keyboard"}
                    onPress={() => {
                      setManual(!manual);
                      setErrors((e) => ({ ...e, time: undefined }));
                    }}
                  />
                </Surface>
              </PageSection>

              <TextField
                label="הערה"
                optional
                placeholder="למשל: רק מכונה בצדדים"
                value={notes}
                onChangeText={setNotes}
                multiline
                maxLength={300}
                autoComplete="off"
                textContentType="none"
              />

              <View style={{ gap: space.md }}>
                {create.isError ? (
                  <Notice title="התור לא נקבע" message={serverErrorMessage(create.error, "בדוק את החיבור ונסה שוב.")} />
                ) : null}
                <Button
                  variant="primary"
                  label={startTime && isTime(startTime) ? `קביעת התור ב-${startTime}` : "קביעת התור"}
                  icon="checkmark"
                  loading={create.isPending}
                  onPress={submit}
                />
              </View>
            </Animated.View>
          ) : null}
        </>
      ) : null}
    </Sheet>
  );
}
