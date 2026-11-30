import { config } from "../config.js";
import { pingRedis } from "./hotelStore.js";

const CHECK_TIMEOUT_MS = 2000;

/** Each check resolves when the dependency is healthy and rejects otherwise. */
export interface HealthChecks {
  supplierA: () => Promise<void>;
  supplierB: () => Promise<void>;
  redis: () => Promise<void>;
}

type Status = "up" | "down";

export interface HealthReport {
  status: "ok" | "degraded";
  suppliers: { supplierA: Status; supplierB: Status };
  redis: Status;
}

async function checkSupplier(supplier: "A" | "B"): Promise<void> {
  const url = new URL(`/supplier${supplier}/hotels`, config.supplierBaseUrl);
  const res = await fetch(url, { signal: AbortSignal.timeout(CHECK_TIMEOUT_MS) });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
}

export const defaultHealthChecks: HealthChecks = {
  supplierA: () => checkSupplier("A"),
  supplierB: () => checkSupplier("B"),
  redis: pingRedis,
};

/** Runs a check with a timeout; never throws. */
async function probe(check: () => Promise<void>): Promise<Status> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("Health check timed out")), CHECK_TIMEOUT_MS);
  });
  try {
    await Promise.race([check(), timeout]);
    return "up";
  } catch {
    return "down";
  } finally {
    clearTimeout(timer);
  }
}

export async function getHealth(checks: HealthChecks): Promise<HealthReport> {
  const [supplierA, supplierB, redis] = await Promise.all([
    probe(checks.supplierA),
    probe(checks.supplierB),
    probe(checks.redis),
  ]);
  const allUp = supplierA === "up" && supplierB === "up" && redis === "up";
  return { status: allUp ? "ok" : "degraded", suppliers: { supplierA, supplierB }, redis };
}
