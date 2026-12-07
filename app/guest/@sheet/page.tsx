import { RestoreExplorerUrl } from "@/lib/places/explorer-url";

// /guest itself: no sheet. A page (not only default.tsx), so client navigation
// back to /guest clears the slot. See app/map/@sheet/page.tsx.
export default function NoSheetOnGuest() {
  return <RestoreExplorerUrl />;
}
