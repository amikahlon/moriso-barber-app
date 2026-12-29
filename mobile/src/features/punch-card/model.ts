import type { PunchCard } from "../../types";

/**
 * The counter under the card: "נותרו לך 3 ניקובים עד לתספורת חינם".
 * `value` is null on a full card (a gift takes the number's place).
 */
export function remainingCopy(card: PunchCard): { lead: string; value: string | null; unit: string; goal: string } {
  if (card.isRewardReady) {
    return { lead: "הכרטיסייה מלאה", value: null, unit: "התספורת הבאה", goal: "עלינו" };
  }
  if (card.remaining === 1) {
    return { lead: "נותר לך", value: "1", unit: "ניקוב", goal: "עד לתספורת חינם" };
  }
  return { lead: "נותרו לך", value: String(card.remaining), unit: "ניקובים", goal: "עד לתספורת חינם" };
}

/** What a screen reader says for the whole card. */
export function cardAccessibilityLabel(card: PunchCard): string {
  return card.isRewardReady
    ? `כרטיסיית ניקובים מלאה, ${card.size} מתוך ${card.size}. התספורת הבאה חינם.`
    : `כרטיסיית ניקובים: ${card.punches} מתוך ${card.size} ניקובים.`;
}

/**
 * Which punches the card celebrates as new (see useFreshPunches). `freshFrom` is
 * the first new slot's index, or null. `ceremony` counts the celebrations: the
 * screen keys the card on it, so each one plays once from the start and a
 * refetch with nothing new never plays one again.
 */
export interface FreshPunches {
  ready: boolean;
  freshFrom: number | null;
  ceremony: number;
}

export const NO_FRESH_PUNCHES: FreshPunches = { ready: false, freshFrom: null, ceremony: 0 };

/**
 * The card as the customer looks at it: `previous` is the count last seen (null
 * on the very first visit), `punches` the count now. More punches start a new
 * celebration; the same count keeps the current one; fewer (a punch taken
 * back, or a redemption) end it quietly.
 */
export function seeFreshPunches(current: FreshPunches, previous: number | null, punches: number): FreshPunches {
  if (previous !== null && punches > previous) {
    return { ready: true, freshFrom: previous, ceremony: current.ceremony + 1 };
  }
  const freshFrom = previous === punches ? current.freshFrom : null;
  if (current.ready && current.freshFrom === freshFrom) return current;
  return { ...current, ready: true, freshFrom };
}

/** The customer left the card (another tab, or the app went to the background): the celebration is over. */
export function endFreshPunches(current: FreshPunches): FreshPunches {
  return current.freshFrom === null ? current : { ...current, freshFrom: null };
}
