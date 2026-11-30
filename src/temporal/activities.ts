import { Context } from "@temporalio/activity";
import { config } from "../config.js";
import type { SupplierHotel } from "../types.js";

const SUPPLIER_TIMEOUT_MS = 5000;

export async function fetchSupplierHotels(supplier: "A" | "B", city: string): Promise<SupplierHotel[]> {
  const url = new URL(`/supplier${supplier}/hotels`, config.supplierBaseUrl);
  url.searchParams.set("city", city);

  // Abort on our own timeout or when Temporal cancels the activity.
  const signal = AbortSignal.any([
    AbortSignal.timeout(SUPPLIER_TIMEOUT_MS),
    Context.current().cancellationSignal,
  ]);

  const res = await fetch(url, { signal });
  if (!res.ok) {
    throw new Error(`Supplier ${supplier} responded with HTTP ${res.status}`);
  }
  return (await res.json()) as SupplierHotel[];
}
