import { useIsOnline } from "../hooks/useIsOnline";
import { space } from "../theme";
import { InlineMessage } from "./InlineMessage";
import { Surface } from "./Surface";

/** "את השעות" → the line to show, by whether the phone is online. */
export const loadFailedText = (what: string, online: boolean) =>
  online ? `לא הצלחנו לטעון ${what}.` : `אין חיבור לאינטרנט. נטען ${what} כשהחיבור יחזור.`;

/**
 * One quiet line where content failed to load, saying why when it is the
 * connection: offline, a small wifi glyph and "we'll load it when the
 * connection is back" (it does, by itself: queries refetch on reconnect), so
 * an app that opened fine but shows no times reads as offline, not broken.
 * "נסה שוב" stays either way.
 */
export function LoadError({ what, onRetry }: { what: string; onRetry: () => void }) {
  const online = useIsOnline();
  return (
    <InlineMessage
      icon={online ? undefined : "wifi.slash"}
      text={loadFailedText(what, online)}
      action="נסה שוב"
      onAction={onRetry}
    />
  );
}

/**
 * In place of content whose first load failed. An empty list would be a guess
 * ("no bookings", "closed"), so the screen says it could not load and offers a retry.
 */
export function LoadFailed({ what, onRetry }: { what: string; onRetry: () => void }) {
  return (
    <Surface style={{ paddingHorizontal: space.lg }}>
      <LoadError what={what} onRetry={onRetry} />
    </Surface>
  );
}
