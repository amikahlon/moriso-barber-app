import { Linking } from "react-native";

/**
 * Opens the phone's dialer on `phone`. A device that cannot dial (an iPad,
 * a simulator) simply does nothing, rather than an unhandled rejection.
 */
export function callPhone(phone: string) {
  Linking.openURL(`tel:${phone}`).catch(() => undefined);
}
