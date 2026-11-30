// Runs inside the Temporal workflow sandbox: keep it pure and free of Node-specific imports.
import { ApplicationFailure } from "@temporalio/workflow";
import type { SupplierHotel } from "../types.js";

export const ALL_SUPPLIERS_UNAVAILABLE = "AllSuppliersUnavailable";

export interface SupplierFailure {
  supplier: "A" | "B";
  reason: string;
}

export interface CombinedSupplierResults {
  aHotels: SupplierHotel[];
  bHotels: SupplierHotel[];
  failures: SupplierFailure[];
}

// Activity failures wrap the real error; report the innermost message.
function describeError(err: unknown): string {
  let current = err;
  while (current instanceof Error && current.cause instanceof Error) {
    current = current.cause;
  }
  return current instanceof Error ? current.message : String(current);
}

/**
 * Turns both suppliers' settled results into hotel lists.
 * A failed supplier contributes no hotels; if both failed, throws a non-retryable failure.
 */
export function combineSupplierResults(
  a: PromiseSettledResult<SupplierHotel[]>,
  b: PromiseSettledResult<SupplierHotel[]>,
): CombinedSupplierResults {
  const failures: SupplierFailure[] = [];
  if (a.status === "rejected") failures.push({ supplier: "A", reason: describeError(a.reason) });
  if (b.status === "rejected") failures.push({ supplier: "B", reason: describeError(b.reason) });

  if (a.status === "rejected" && b.status === "rejected") {
    throw ApplicationFailure.create({
      type: ALL_SUPPLIERS_UNAVAILABLE,
      message: "All suppliers are unavailable",
      nonRetryable: true,
      details: failures,
    });
  }

  return {
    aHotels: a.status === "fulfilled" ? a.value : [],
    bHotels: b.status === "fulfilled" ? b.value : [],
    failures,
  };
}
