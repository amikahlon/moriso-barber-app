/**
 * "HH:mm" from what the server sends for a time: "09:30:00", "09:30", or a
 * full ISO date-time. Anything else gives "".
 */
export const extractTime = (raw: unknown): string => {
  if (typeof raw !== "string") return "";
  if (raw.includes("T")) return raw.split("T")[1].slice(0, 5);
  return raw.slice(0, 5);
};
