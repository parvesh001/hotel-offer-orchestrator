import { describe, expect, it } from "vitest";
import { dedupeHotels } from "../src/services/dedupe.js";
import type { SupplierHotel } from "../src/types.js";

function hotel(hotelId: string, name: string, price: number, commissionPct = 10): SupplierHotel {
  return { hotelId, name, price, city: "delhi", commissionPct };
}

describe("dedupeHotels", () => {
  it("keeps Supplier A when A is cheaper", () => {
    const result = dedupeHotels([hotel("a1", "Holtin", 5000, 12)], [hotel("b1", "Holtin", 5500, 8)]);
    expect(result).toEqual([{ name: "Holtin", price: 5000, supplier: "Supplier A", commissionPct: 12 }]);
  });

  it("keeps Supplier B when B is cheaper", () => {
    const result = dedupeHotels([hotel("a1", "Holtin", 6000, 12)], [hotel("b1", "Holtin", 5500, 8)]);
    expect(result).toEqual([{ name: "Holtin", price: 5500, supplier: "Supplier B", commissionPct: 8 }]);
  });

  it("keeps Supplier A on equal price", () => {
    const result = dedupeHotels([hotel("a1", "Radison", 7000, 11)], [hotel("b1", "Radison", 7000, 12)]);
    expect(result).toEqual([{ name: "Radison", price: 7000, supplier: "Supplier A", commissionPct: 11 }]);
  });

  it("keeps hotels offered by only one supplier", () => {
    const result = dedupeHotels([hotel("a1", "Only A", 3000)], [hotel("b1", "Only B", 4000)]);
    expect(result.map((o) => [o.name, o.supplier])).toEqual([
      ["Only A", "Supplier A"],
      ["Only B", "Supplier B"],
    ]);
  });

  it("matches names case-insensitively and ignoring surrounding whitespace", () => {
    const result = dedupeHotels([hotel("a1", "Holtin Grand", 6000)], [hotel("b1", "  holtin GRAND ", 5800)]);
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ name: "  holtin GRAND ", price: 5800, supplier: "Supplier B" });
  });

  it("handles empty inputs", () => {
    expect(dedupeHotels([], [])).toEqual([]);
    expect(dedupeHotels([hotel("a1", "Holtin", 5000)], [])).toHaveLength(1);
    expect(dedupeHotels([], [hotel("b1", "Holtin", 5000)])).toHaveLength(1);
  });

  it("sorts the result by price ascending", () => {
    const result = dedupeHotels(
      [hotel("a1", "Mid", 5000), hotel("a2", "High", 9000)],
      [hotel("b1", "Low", 2000), hotel("b2", "High", 8000)],
    );
    expect(result.map((o) => o.price)).toEqual([2000, 5000, 8000]);
  });
});
