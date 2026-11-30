export interface HotelsQuery {
  city: string;
  minPrice?: number;
  maxPrice?: number;
}

export type ParseResult = { ok: true; value: HotelsQuery } | { ok: false; error: string };

type PriceResult = { ok: true; value?: number } | { ok: false; error: string };

function parsePrice(name: string, raw: unknown): PriceResult {
  if (raw === undefined) {
    return { ok: true };
  }
  const value = typeof raw === "string" && raw.trim() !== "" ? Number(raw) : NaN;
  if (!Number.isFinite(value) || value < 0) {
    return { ok: false, error: `Query parameter '${name}' must be a number >= 0` };
  }
  return { ok: true, value };
}

/** Validates and normalizes the query string of GET /api/hotels. */
export function parseHotelsQuery(query: Record<string, unknown>): ParseResult {
  const city = typeof query.city === "string" ? query.city.trim().toLowerCase() : "";
  if (!city) {
    return { ok: false, error: "Query parameter 'city' is required" };
  }

  const min = parsePrice("minPrice", query.minPrice);
  if (!min.ok) return min;
  const max = parsePrice("maxPrice", query.maxPrice);
  if (!max.ok) return max;

  if (min.value !== undefined && max.value !== undefined && min.value > max.value) {
    return { ok: false, error: "'minPrice' must be less than or equal to 'maxPrice'" };
  }

  return { ok: true, value: { city, minPrice: min.value, maxPrice: max.value } };
}
