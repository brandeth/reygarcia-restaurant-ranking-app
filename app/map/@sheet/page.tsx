// /map itself: no sheet. This must be a page (not only default.tsx) so that
// client navigation back to /map (Cancel, ×, Escape, redirect after saving)
// actually clears the slot. default.tsx only applies on a full page load.
export default function NoSheetOnMap() {
  return null;
}
