/**
 * Three shadow levels (boxShadow renders on iOS and Android on the new architecture).
 * Flat white groups on the cream page carry no shadow at all: elevation is for
 * things that float.
 */
export const elevation = {
  /** Secondary buttons and badges resting on glass. */
  soft: "0 2px 12px rgba(42,32,25,0.06)",
  /** Floating cards (barber notes) and the brand capsule. */
  raised: "0 6px 18px rgba(42,32,25,0.08)",
  /** The one hero card per screen. */
  hero: "0 18px 40px rgba(42,32,25,0.14)",
} as const;
