/**
 * Shared detail-card dimensions (the takeover view's tone card and its EQ
 * editor). Lives in its own module (no component imports) to keep the
 * dependency graph acyclic.
 *
 * Sizes follow the detail mock: a RADIUS_SHEET (28px) glass card, a 56px
 * chrome header (artwork thumb + title on the left, 28px capsules on the
 * right), 252px padded body. The back row above the card (28 + 8 gap) plus
 * header and body exactly fill the 344px middle band between the toolbar and
 * the dock, which clips: anything taller loses the card's bottom edge. Info
 * view drops knobs/model select and grows the body in the right column; the
 * ← BLOCK row sits above the card and is not included.
 */

export const CARD_WIDTH = 800;
/** Chrome row inside the card (thumb + title, then LITE/FULL, EQ, share, swap, trash, power). */
export const HEADER_HEIGHT = 56;
/** Body below the header hairline (padding inclusive). */
export const BODY_HEIGHT = 252;
/** Inset shared by the tone view and EQ views inside the card body. */
export const BODY_PADDING = 16;
/** Bordered card only; the ← BLOCK row sits above it and is not included. */
export const CARD_HEIGHT = HEADER_HEIGHT + BODY_HEIGHT;
/** Outer corner radius of the detail card: the sheet radius (theme.ts
    RADIUS_SHEET; repeated here because this module imports nothing). */
export const CARD_RADIUS = 28;
