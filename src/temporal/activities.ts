import { Context } from "@temporalio/activity";
import { config } from "../config.js";
import { saveHotels } from "../services/hotelStore.js";
import type { HotelOffer, SupplierHotel } from "../types.js";

const SUPPLIER_TIMEOUT_MS = 2000;

export async function fetchSupplierHotels(supplier: "A" | "B", city: string): Promise<SupplierHotel[]> {
  const { log, cancellationSignal, info } = Context.current();
  const url = new URL(`/supplier${supplier}/hotels`, config.supplierBaseUrl);
  url.searchParams.set("city", city);

  const startedAt = Date.now();
  log.info("Supplier call started", { supplier, city, attempt: info.attempt });

  try {
    // Abort on our own timeout or when Temporal cancels the activity.
    const signal = AbortSignal.any([AbortSignal.timeout(SUPPLIER_TIMEOUT_MS), cancellationSignal]);
    const res = await fetch(url, { signal });
    if (!res.ok) {
      throw new Error(`Supplier ${supplier} responded with HTTP ${res.status}`);
    }
    const hotels = (await res.json()) as SupplierHotel[];
    log.info("Supplier call finished", { supplier, city, count: hotels.length, durationMs: Date.now() - startedAt });
    return hotels;
  } catch (err) {
    log.warn("Supplier call failed", {
      supplier,
      city,
      attempt: info.attempt,
      reason: err instanceof Error ? err.message : String(err),
      durationMs: Date.now() - startedAt,
    });
    throw err;
  }
}

export async function saveHotelsToRedis(city: string, offers: HotelOffer[]): Promise<void> {
  await saveHotels(city, offers);
  Context.current().log.info("Hotels saved to Redis", { city, count: offers.length });
}
