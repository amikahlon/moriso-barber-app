import * as Haptics from "expo-haptics";

const quiet = (promise: Promise<void>) => void promise.catch(() => {});

/**
 * The haptics vocabulary. Fire at the causal moment, one per user action,
 * never on plain navigation or scrolling, and never as the only feedback.
 */
export const haptics = {
  /** A value changes: picking a service, a time, a tab inside a screen. */
  select: () => quiet(Haptics.selectionAsync()),
  /** A deliberate action is confirmed: book, send, save. */
  confirm: () => quiet(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  /** An async result succeeded (added to calendar, booking created). */
  success: () => quiet(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  /** An async result failed. */
  error: () => quiet(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)),
} as const;
