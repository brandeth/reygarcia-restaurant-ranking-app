import { RestoreExplorerUrl } from "@/lib/places/explorer-url";

// /map itself: no sheet. This must be a page (not only default.tsx) so that
// client navigation back to /map (Cancel, ×, Escape, redirect after saving)
// actually clears the slot. default.tsx only applies on a full page load.
// Coming back here also puts the explorer's filters back in the URL.
export default function NoSheetOnMap() {
  return <RestoreExplorerUrl />;
}
