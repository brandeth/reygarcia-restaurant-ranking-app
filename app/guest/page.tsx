import type { Metadata } from "next";

import { GuestExplorer } from "@/components/guest/guest-explorer";
import { sampleDataset } from "@/lib/places/sample-data";

export const metadata: Metadata = {
  title: "London (guest)",
};

// The London sample, editable for this tab only (see lib/places/guest-store.ts).
export default function GuestPage() {
  return (
    <>
      <h1 className="sr-only">{sampleDataset.meta.city} food map (guest)</h1>
      <GuestExplorer />
    </>
  );
}
