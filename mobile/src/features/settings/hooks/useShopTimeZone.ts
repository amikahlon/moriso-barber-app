import { resolveTimeZone } from "../../../utils/timezone";
import { useSettingsQuery } from "./useSettingsQuery";

/**
 * The shop's time zone, as the server reads it: the business setting when
 * this device knows it, else the server's default (Asia/Jerusalem), also
 * while the settings load. Booking times are wall-clock times in this zone.
 */
export function useShopTimeZone() {
  return resolveTimeZone(useSettingsQuery().data?.timezone);
}
