function readPort(value: string | undefined, fallback: number): number {
  const port = Number(value ?? fallback);
  if (!Number.isInteger(port) || port <= 0) {
    throw new Error(`Invalid PORT: ${value}`);
  }
  return port;
}

export const config = {
  port: readPort(process.env.PORT, 3000),
  redisUrl: process.env.REDIS_URL ?? "redis://localhost:6379",
  temporalAddress: process.env.TEMPORAL_ADDRESS ?? "localhost:7233",
  temporalTaskQueue: process.env.TEMPORAL_TASK_QUEUE ?? "hotel-offers",
  supplierBaseUrl: process.env.SUPPLIER_BASE_URL ?? "http://localhost:3000",
} as const;
