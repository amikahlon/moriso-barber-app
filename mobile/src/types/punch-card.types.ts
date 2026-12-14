/** The customer's punch card (`GET /punch-cards/me`). */
export interface PunchCard {
  punches: number;
  /** Punches that fill the card (10). */
  size: number;
  remaining: number;
  /** Full card: the next haircut is free until the barber redeems it. */
  isRewardReady: boolean;
}

/** One punch or redemption, as the admin sees it in the card's history. */
export interface PunchCardEvent {
  id: string;
  type: "punch" | "redeem";
  bookingId: string | null;
  createdAt: string;
  /** Set when the admin undid it. */
  undoneAt: string | null;
}

export interface PunchCardWithHistory extends PunchCard {
  /** Newest first. */
  history: PunchCardEvent[];
}
