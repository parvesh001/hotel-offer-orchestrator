import { Redis } from "ioredis";
import { config } from "../config.js";
import type { HotelOffer } from "../types.js";

let redis: Redis | undefined;

function getRedis(): Redis {
  redis ??= new Redis(config.redisUrl);
  return redis;
}

export async function pingRedis(): Promise<void> {
  await getRedis().ping();
}

function hotelsKey(city: string): string {
  return `hotels:${city}`;
}

// Fixed field order so identical offers always serialize to the same member.
function serialize(offer: HotelOffer): string {
  return JSON.stringify({
    name: offer.name,
    price: offer.price,
    supplier: offer.supplier,
    commissionPct: offer.commissionPct,
  });
}

/** Replaces the city's offers atomically: sorted set with price as score. */
export async function saveHotels(city: string, offers: HotelOffer[]): Promise<void> {
  const key = hotelsKey(city);
  const tx = getRedis().multi().del(key);
  if (offers.length > 0) {
    tx.zadd(key, ...offers.flatMap((offer) => [offer.price, serialize(offer)]));
  }
  tx.expire(key, config.hotelsTtlSeconds);

  const results = await tx.exec();
  const failed = results?.find(([err]) => err);
  if (!results || failed) {
    throw failed?.[0] ?? new Error(`Redis transaction for ${key} was aborted`);
  }
}

/** Offers with min <= price <= max, cheapest first. Missing bounds are open. */
export async function findHotelsByPrice(city: string, min?: number, max?: number): Promise<HotelOffer[]> {
  const members = await getRedis().zrangebyscore(hotelsKey(city), min ?? "-inf", max ?? "+inf");
  return members.map((member) => JSON.parse(member) as HotelOffer);
}
