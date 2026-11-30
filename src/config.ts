function readPositiveInt(name: string, value: string | undefined, fallback: number): number {
  const parsed = Number(value ?? fallback);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(`Invalid ${name}: ${value}`);
  }
  return parsed;
}

function readBool(value: string | undefined): boolean {
  return value?.trim().toLowerCase() === "true";
}

export const config = {
  port: readPositiveInt("PORT", process.env.PORT, 3000),
  redisUrl: process.env.REDIS_URL ?? "redis://localhost:6379",
  // Only for cleaning up old keys; every request still runs the workflow.
  hotelsTtlSeconds: readPositiveInt("HOTELS_TTL_SECONDS", process.env.HOTELS_TTL_SECONDS, 600),
  temporalAddress: process.env.TEMPORAL_ADDRESS ?? "localhost:7233",
  temporalTaskQueue: process.env.TEMPORAL_TASK_QUEUE ?? "hotel-offers",
  supplierBaseUrl: process.env.SUPPLIER_BASE_URL ?? "http://localhost:3000",
  // Mock-only switches to simulate an unavailable supplier.
  supplierADown: readBool(process.env.SUPPLIER_A_DOWN),
  supplierBDown: readBool(process.env.SUPPLIER_B_DOWN),
} as const;
