import { useMutation, useQueryClient } from "@tanstack/react-query";

import { scheduleApi, type HoursRange } from "../../../api/schedule.api";
import { adminKeys } from "../constants/queryKeys";

/**
 * Everything the admin can do to a day: open it (with the usual hours or its
 * own), replace its hours, block part of it, and close it. Each one refreshes the calendar; nothing here
 * touches bookings.
 */
export function useDayActions() {
  const queryClient = useQueryClient();
  const onSuccess = () => queryClient.invalidateQueries({ queryKey: adminKeys.calendar });

  const openDay = useMutation({
    mutationFn: ({ date, hours }: { date: string; hours?: HoursRange[] }) => scheduleApi.createOpenDay(date, hours),
    onSuccess,
  });

  const closeDay = useMutation({
    mutationFn: (openDayId: string) => scheduleApi.deleteOpenDay(openDayId),
    onSuccess,
  });

  const replaceHours = useMutation({
    mutationFn: ({ openDayId, hours, confirm = false }: { openDayId: string; hours: HoursRange[]; confirm?: boolean }) =>
      scheduleApi.replaceDayHours(openDayId, hours, confirm),
    onSuccess,
  });

  const addBlock = useMutation({
    mutationFn: (dto: { openDayId: string } & HoursRange) => scheduleApi.createBlockedTime(dto),
    onSuccess,
  });

  const removeBlock = useMutation({
    mutationFn: (blockId: string) => scheduleApi.deleteBlockedTime(blockId),
    onSuccess,
  });

  return { openDay, closeDay, replaceHours, addBlock, removeBlock };
}
