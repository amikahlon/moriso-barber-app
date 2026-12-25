import type { PunchCard } from "../../types";

/** The two lines under the card: where the customer stands and what comes next. */
export function progressCopy(
  card: PunchCard,
  hasBooking = false,
): { title: string; message: string } {
  if (card.isRewardReady && hasBooking) {
    return {
      title: "התספורת הבאה עלינו",
      message:
        "הכרטיסייה מלאה, אז התור הקרוב שלך עלינו. אחריו הכרטיסייה תתחיל מחדש.",
    };
  }
  if (card.isRewardReady) {
    return {
      title: "התספורת הבאה עלינו",
      message:
        "הכרטיסייה מלאה. בתור הבא הספר יממש אותה, והכרטיסייה תתחיל מחדש.",
    };
  }
  if (card.punches === 0) {
    return {
      title: "הכרטיסייה מחכה לניקוב הראשון",
      message: `בכל תספורת הספר מנקב לך אחד. אחרי ${card.size}, התספורת הבאה עלינו.`,
    };
  }
  if (card.remaining === 1) {
    return { title: "עוד תספורת אחת", message: "והתספורת שאחריה עלינו." };
  }
  return {
    title: `עוד ${card.remaining} תספורות`,
    message: "עד התספורת החינמית.",
  };
}

/** What a screen reader says for the whole card. */
export function cardAccessibilityLabel(card: PunchCard): string {
  return card.isRewardReady
    ? `כרטיסיית ניקובים מלאה, ${card.size} מתוך ${card.size}. התספורת הבאה חינם.`
    : `כרטיסיית ניקובים: ${card.punches} מתוך ${card.size} ניקובים.`;
}
