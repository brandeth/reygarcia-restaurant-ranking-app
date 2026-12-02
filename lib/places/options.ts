import type { CuisineGroup, PriceLevel } from "./types";

/** Cuisine families: each drives an avatar tint (see brand kit). */
export const CUISINE_GROUPS: { value: CuisineGroup; label: string }[] = [
  { value: "british", label: "British" },
  { value: "spanish", label: "Spanish & Basque" },
  { value: "italian", label: "Italian" },
  { value: "european", label: "French & European" },
  { value: "thai", label: "Thai & Southeast Asian" },
  { value: "indian", label: "Indian & Pakistani" },
  { value: "easian", label: "Chinese, Japanese & East Asian" },
  { value: "mideast", label: "Middle Eastern & Turkish" },
  { value: "african", label: "African" },
  { value: "seafood", label: "Seafood" },
  { value: "other", label: "Other" },
];

export const PRICE_OPTIONS: { value: PriceLevel; symbols: string; label: string }[] = [
  { value: 1, symbols: "£", label: "Cheap eats" },
  { value: 2, symbols: "££", label: "Mid" },
  { value: 3, symbols: "£££", label: "Pricey" },
  { value: 4, symbols: "££££", label: "Splurge" },
];

/** Suggestions for the free-text cuisine field. */
export const CUISINE_SUGGESTIONS = [
  "Basque", "British", "Chinese", "French", "Georgian", "Greek", "Indian", "Italian",
  "Japanese", "Korean", "Lebanese", "Mexican", "Middle Eastern", "Nigerian", "Pakistani",
  "Persian", "Peruvian", "Punjabi", "Seafood", "Spanish", "Taiwanese", "Thai", "Turkish",
  "Vietnamese",
];
