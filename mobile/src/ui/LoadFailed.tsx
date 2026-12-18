import { space } from "../theme";
import { InlineMessage } from "./InlineMessage";
import { Surface } from "./Surface";

/**
 * In place of content whose first load failed. An empty list would be a guess
 * ("no bookings", "closed"), so the screen says it could not load and offers a retry.
 */
export function LoadFailed({ what, onRetry }: { what: string; onRetry: () => void }) {
  return (
    <Surface style={{ paddingHorizontal: space.lg }}>
      <InlineMessage text={`לא הצלחנו לטעון ${what}.`} action="נסה שוב" onAction={onRetry} />
    </Surface>
  );
}
