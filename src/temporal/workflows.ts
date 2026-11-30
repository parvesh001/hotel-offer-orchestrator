import { log, proxyActivities } from "@temporalio/workflow";
import { dedupeHotels } from "../services/dedupe.js";
import type { HotelOffer } from "../types.js";
import type * as activities from "./activities.js";
import { combineSupplierResults } from "./supplierResults.js";

// Supplier calls are fast, so a down supplier gives up in ~1.5s (3 attempts: 0.5s + 1s backoff).
const { fetchSupplierHotels, saveHotelsToRedis } = proxyActivities<typeof activities>({
  startToCloseTimeout: "3 seconds",
  retry: {
    initialInterval: "500 milliseconds",
    backoffCoefficient: 2,
    maximumAttempts: 3,
  },
});

export async function hotelOffersWorkflow(city: string): Promise<HotelOffer[]> {
  log.info("Hotel offers workflow started", { city });

  const [aResult, bResult] = await Promise.allSettled([
    fetchSupplierHotels("A", city),
    fetchSupplierHotels("B", city),
  ]);
  const { aHotels, bHotels, failures } = combineSupplierResults(aResult, bResult);

  for (const { supplier, reason } of failures) {
    log.warn("Supplier unavailable, continuing without it", { city, supplier, reason });
  }
  log.info("Supplier results", {
    city,
    supplierA: aResult.status === "fulfilled" ? aHotels.length : "failed",
    supplierB: bResult.status === "fulfilled" ? bHotels.length : "failed",
  });

  const offers = dedupeHotels(aHotels, bHotels);
  log.info("Hotels deduped", { city, count: offers.length });

  await saveHotelsToRedis(city, offers);
  return offers;
}
