// Runs inside the Temporal workflow sandbox: keep it pure and free of Node-specific imports.
import type { HotelOffer, SupplierHotel, SupplierName } from "../types.js";

function normalizeName(name: string): string {
  return name.trim().toLowerCase();
}

function toOffer(hotel: SupplierHotel, supplier: SupplierName): HotelOffer {
  return {
    name: hotel.name,
    price: hotel.price,
    supplier,
    commissionPct: hotel.commissionPct,
  };
}

/**
 * Merges both suppliers' hotels into one offer per hotel name.
 * Overlapping names keep the cheaper offer; on equal price Supplier A wins.
 * Result is sorted by price ascending (ties by name for a stable order).
 */
export function dedupeHotels(aHotels: SupplierHotel[], bHotels: SupplierHotel[]): HotelOffer[] {
  const offers = new Map<string, HotelOffer>();

  for (const hotel of aHotels) {
    offers.set(normalizeName(hotel.name), toOffer(hotel, "Supplier A"));
  }

  for (const hotel of bHotels) {
    const key = normalizeName(hotel.name);
    const existing = offers.get(key);
    // Strictly cheaper is required to replace, so ties keep Supplier A.
    if (!existing || hotel.price < existing.price) {
      offers.set(key, toOffer(hotel, "Supplier B"));
    }
  }

  return [...offers.values()].sort((x, y) => x.price - y.price || x.name.localeCompare(y.name));
}
