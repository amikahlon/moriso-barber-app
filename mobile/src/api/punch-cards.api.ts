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

const mapCard = (raw: RawPunchCard): PunchCard => ({
  punches: raw.punches,
  size: raw.size,
  remaining: raw.remaining,
  isRewardReady: raw.isRewardReady,
});

export const punchCardsApi = {
  /** The signed-in customer's card. */
  getMine: async (): Promise<PunchCard> => {
    const { data } = await apiClient.get<RawPunchCard>("/punch-cards/me");
    return mapCard(data);
  },

  // ─── Admin ───────────────────────────────────────────────

  getForUser: async (userId: string): Promise<PunchCardWithHistory> => {
    const { data } = await apiClient.get<RawPunchCardWithHistory>(`/punch-cards/${userId}`);
    return { ...mapCard(data), history: data.history };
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
