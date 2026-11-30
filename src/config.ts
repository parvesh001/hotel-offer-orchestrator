function readPositiveInt(name: string, value: string | undefined, fallback: number): number {
  const parsed = Number(value ?? fallback);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(`Invalid ${name}: ${value}`);
  }
  return parsed;
}

export const config = {
  port: readPositiveInt("PORT", process.env.PORT, 3000),
  redisUrl: process.env.REDIS_URL ?? "redis://localhost:6379",
  // Only for cleaning up old keys; every request still runs the workflow.
  hotelsTtlSeconds: readPositiveInt("HOTELS_TTL_SECONDS", process.env.HOTELS_TTL_SECONDS, 600),
  temporalAddress: process.env.TEMPORAL_ADDRESS ?? "localhost:7233",
  temporalTaskQueue: process.env.TEMPORAL_TASK_QUEUE ?? "hotel-offers",
  supplierBaseUrl: process.env.SUPPLIER_BASE_URL ?? "http://localhost:3000",
} as const;
