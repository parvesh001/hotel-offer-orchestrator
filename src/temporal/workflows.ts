import { proxyActivities } from "@temporalio/workflow";
import { dedupeHotels } from "../services/dedupe.js";
import type { HotelOffer } from "../types.js";
import type * as activities from "./activities.js";

const { fetchSupplierHotels } = proxyActivities<typeof activities>({
  startToCloseTimeout: "10 seconds",
  retry: {
    initialInterval: "500 milliseconds",
    maximumAttempts: 3,
  },
});

export async function hotelOffersWorkflow(city: string): Promise<HotelOffer[]> {
  const [aHotels, bHotels] = await Promise.all([
    fetchSupplierHotels("A", city),
    fetchSupplierHotels("B", city),
  ]);
  return dedupeHotels(aHotels, bHotels);
}
