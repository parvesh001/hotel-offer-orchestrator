import { ApplicationFailure } from "@temporalio/workflow";
import { describe, expect, it } from "vitest";
import { combineSupplierResults } from "../src/temporal/supplierResults.js";
import type { SupplierHotel } from "../src/types.js";

const aHotels: SupplierHotel[] = [{ hotelId: "a1", name: "Holtin", price: 6000, city: "delhi", commissionPct: 10 }];
const bHotels: SupplierHotel[] = [{ hotelId: "b1", name: "Radison", price: 5500, city: "delhi", commissionPct: 12 }];

const ok = (value: SupplierHotel[]): PromiseSettledResult<SupplierHotel[]> => ({ status: "fulfilled", value });
const failed = (message: string): PromiseSettledResult<SupplierHotel[]> => ({
  status: "rejected",
  reason: new Error("Activity task failed", { cause: new Error(message) }),
});

describe("combineSupplierResults", () => {
  it("returns both suppliers' hotels when both succeed", () => {
    expect(combineSupplierResults(ok(aHotels), ok(bHotels))).toEqual({ aHotels, bHotels, failures: [] });
  });

  it("continues with Supplier B when Supplier A fails", () => {
    expect(combineSupplierResults(failed("HTTP 503"), ok(bHotels))).toEqual({
      aHotels: [],
      bHotels,
      failures: [{ supplier: "A", reason: "HTTP 503" }],
    });
  });

  it("continues with Supplier A when Supplier B fails", () => {
    expect(combineSupplierResults(ok(aHotels), failed("timeout"))).toEqual({
      aHotels,
      bHotels: [],
      failures: [{ supplier: "B", reason: "timeout" }],
    });
  });

  it("throws a non-retryable AllSuppliersUnavailable failure when both fail", () => {
    let thrown: unknown;
    try {
      combineSupplierResults(failed("HTTP 503"), failed("HTTP 503"));
    } catch (err) {
      thrown = err;
    }
    expect(thrown).toBeInstanceOf(ApplicationFailure);
    expect(thrown).toMatchObject({ type: "AllSuppliersUnavailable", nonRetryable: true });
  });
});
