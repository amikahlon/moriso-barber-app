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
