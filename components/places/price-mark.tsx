import { priceLabel } from "@/lib/places/format";
import type { PriceLevel } from "@/lib/places/types";

/** Four £ signs with the unused ones faded; renders nothing when unknown. */
export function PriceMark({ level, className = "text-sm" }: { level: PriceLevel | null; className?: string }) {
  if (level === null) return null;
  return (
    <span className={`font-semibold whitespace-nowrap ${className}`}>
      <span className="sr-only">Price: {priceLabel(level)?.split(",")[0]}</span>
      <span aria-hidden="true" className="text-text-primary">
        {"£".repeat(level)}
      </span>
      <span aria-hidden="true" className="text-border-strong">
        {"£".repeat(4 - level)}
      </span>
    </span>
  );
}
