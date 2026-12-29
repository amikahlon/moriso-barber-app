import { apiClient } from "./client";

export interface AdminUser {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  role: "admin" | "customer";
  notes?: string;
  createdAt: string;
  birthDate?: string;
  /** Punches on the punch card; undefined on a server without punch cards. */
  punchCount?: number;
}

interface RawUser {
  id: string;
  full_name: string | null;
  phone: string | null;
  email: string | null;
  role: "admin" | "customer";
  notes: string | null;
  created_at: string;
  birth_date: string | null;
  punch_count?: number;
}

/**
 * Strings are always strings: screens call .trim(), .replace() and
 * .toLowerCase() on them (search, initials), and a null from the server
 * (a customer who left the phone empty) would crash the list.
 */
const mapUser = (raw: RawUser): AdminUser => ({
  id: raw.id,
  fullName: raw.full_name ?? "",
  phone: raw.phone ?? "",
  email: raw.email ?? "",
  role: raw.role,
  notes: raw.notes ?? undefined,
  createdAt: raw.created_at ?? "",
  birthDate: raw.birth_date ?? undefined,
  punchCount: raw.punch_count,
});

export const usersApi = {
  getAll: async (): Promise<AdminUser[]> => {
    const { data } = await apiClient.get<RawUser[]>("/users");
    return (Array.isArray(data) ? data : []).map(mapUser);
  },

  removeMe: async (): Promise<void> => {
    await apiClient.delete("/users/me");
  },
};
