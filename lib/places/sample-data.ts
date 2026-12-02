import raw from "@/data/sample-places.json";
import type { Comparison, DatasetMeta, Place, PlacesDataset } from "./types";

/**
 * The London guest/seed dataset. The JSON uses status "ranked" for visited
 * places; the app (and the database) call that "been", so it's mapped here.
 * JSON imports widen string unions to `string`, hence the assertions.
 */
type RawPlace = Omit<Place, "status" | "visitedOn"> & { status: "ranked" | "want" };

const rawPlaces = raw.places as RawPlace[];

export const sampleDataset: PlacesDataset = {
  meta: raw.meta as DatasetMeta,
  places: rawPlaces.map((p) => ({
    ...p,
    status: p.status === "ranked" ? "been" : "want",
    visitedOn: null,
  })),
  comparisons: raw.comparisons as Comparison[],
};
