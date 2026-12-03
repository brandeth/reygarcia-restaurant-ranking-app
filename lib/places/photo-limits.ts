/** Shared by the browser (which shrinks photos) and the server (which checks them). */

/** Matches the place-photos bucket limit. */
export const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
/** Longest side of the stored photo, and the side of its square thumbnail. */
export const PHOTO_SIDE = 1600;
export const THUMB_SIDE = 160;
