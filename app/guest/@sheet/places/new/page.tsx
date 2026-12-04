import type { Metadata } from "next";

import { GuestNewPlace } from "@/components/guest/guest-sheets";
import { Sheet } from "@/components/ui/sheet";

export const metadata: Metadata = { title: "Add a place (guest)" };

export default function GuestNewPlaceSheet() {
  return (
    <Sheet
      title="Add a place"
      description="Somewhere you've been, or somewhere you want to try."
      closeHref="/guest"
    >
      <GuestNewPlace />
    </Sheet>
  );
}
