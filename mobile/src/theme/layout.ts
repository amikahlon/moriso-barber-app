/** 4pt grid. Screen padding is locked at 20 (airy). */
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32, huge: 40 } as const;

export const screenPadding = space.xl;

/** Gap between a screen's sections. */
export const sectionGap = space.xxxl;

/**
 * Shape lock, one radius per role:
 * sm 10 small fills · md 16 groups, tiles, surfaces · lg 24 the hero and floating cards ·
 * capsule for buttons, chips and badges.
 */
export const radius = { sm: 10, md: 16, lg: 24, capsule: 999 } as const;

/** Minimum touch target (Apple HIG). */
export const touchTarget = 44;

/** Group rows: the leading icon column, and where hairlines start so they clear it. */
export const rowIconColumn = 28;
export const rowSeparatorInset = space.lg + rowIconColumn + space.md;
