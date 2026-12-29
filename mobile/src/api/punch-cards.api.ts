import { apiClient } from "./client";
import type { PunchCard, PunchCardEvent, PunchCardWithHistory } from "../types";

interface RawPunchCard {
  userId: string;
  punches: number;
  size: number;
  remaining: number;
  isRewardReady: boolean;
}

interface RawPunchCardWithHistory extends RawPunchCard {
  history: PunchCardEvent[];
}

const count = (value: unknown, fallback: number) => {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? Math.floor(number) : fallback;
};

/**
 * Whole, non-negative numbers whatever the server sent: the card draws one
 * hole per slot (Array.from({ length: size })), and a missing or odd value
 * must not break it.
 */
const mapCard = (raw: RawPunchCard): PunchCard => {
  const size = count(raw?.size, 10) || 10;
  const punches = Math.min(count(raw?.punches, 0), size);
  return {
    punches,
    size,
    remaining: count(raw?.remaining, size - punches),
    isRewardReady: raw?.isRewardReady === true,
  };
};

export const punchCardsApi = {
  /** The signed-in customer's card. */
  getMine: async (): Promise<PunchCard> => {
    const { data } = await apiClient.get<RawPunchCard>("/punch-cards/me");
    return mapCard(data);
  },

  // ─── Admin ───────────────────────────────────────────────

  getForUser: async (userId: string): Promise<PunchCardWithHistory> => {
    const { data } = await apiClient.get<RawPunchCardWithHistory>(`/punch-cards/${userId}`);
    // The sheet reads the history as a list (find, some, slice): never undefined.
    return { ...mapCard(data), history: Array.isArray(data?.history) ? data.history : [] };
  },

  /** One punch; `bookingId` ties it to that haircut (a booking is punched once). */
  punch: async (userId: string, bookingId?: string): Promise<PunchCard> => {
    const { data } = await apiClient.post<RawPunchCard>(`/punch-cards/${userId}/punch`, bookingId ? { bookingId } : {});
    return mapCard(data);
  },

  /** Gives the free haircut: a full card goes back to 0. */
  redeem: async (userId: string): Promise<PunchCard> => {
    const { data } = await apiClient.post<RawPunchCard>(`/punch-cards/${userId}/redeem`);
    return mapCard(data);
  },

  /** Undoes the latest punch or redemption still in effect. */
  undo: async (userId: string): Promise<PunchCard> => {
    const { data } = await apiClient.post<RawPunchCard>(`/punch-cards/${userId}/undo`);
    return mapCard(data);
  },
};
