import { describe, expect, it } from "vitest";
import { parseHotelsQuery } from "../src/api/hotelsQuery.js";

describe("parseHotelsQuery price params", () => {
  it("accepts no price params", () => {
    expect(parseHotelsQuery({ city: "delhi" })).toEqual({
      ok: true,
      value: { city: "delhi", minPrice: undefined, maxPrice: undefined },
    });
  });

  it("accepts minPrice only", () => {
    expect(parseHotelsQuery({ city: "delhi", minPrice: "4000" })).toEqual({
      ok: true,
      value: { city: "delhi", minPrice: 4000, maxPrice: undefined },
    });
  });

  it("accepts maxPrice only", () => {
    expect(parseHotelsQuery({ city: "delhi", maxPrice: "6000" })).toEqual({
      ok: true,
      value: { city: "delhi", minPrice: undefined, maxPrice: 6000 },
    });
  });

  it("accepts both when minPrice <= maxPrice, including equal and zero", () => {
    expect(parseHotelsQuery({ city: "delhi", minPrice: "0", maxPrice: "6000.5" })).toMatchObject({
      ok: true,
      value: { minPrice: 0, maxPrice: 6000.5 },
    });
    expect(parseHotelsQuery({ city: "delhi", minPrice: "5000", maxPrice: "5000" }).ok).toBe(true);
  });

  it("rejects minPrice greater than maxPrice", () => {
    expect(parseHotelsQuery({ city: "delhi", minPrice: "6000", maxPrice: "4000" })).toEqual({
      ok: false,
      error: "'minPrice' must be less than or equal to 'maxPrice'",
    });
  });

  it("rejects negative prices", () => {
    expect(parseHotelsQuery({ city: "delhi", minPrice: "-1" })).toEqual({
      ok: false,
      error: "Query parameter 'minPrice' must be a number >= 0",
    });
  });

  it("rejects non-numeric prices", () => {
    expect(parseHotelsQuery({ city: "delhi", maxPrice: "abc" })).toEqual({
      ok: false,
      error: "Query parameter 'maxPrice' must be a number >= 0",
    });
    expect(parseHotelsQuery({ city: "delhi", minPrice: "Infinity" }).ok).toBe(false);
  });

  it("rejects empty or whitespace-only prices", () => {
    expect(parseHotelsQuery({ city: "delhi", minPrice: "" }).ok).toBe(false);
    expect(parseHotelsQuery({ city: "delhi", maxPrice: "  " }).ok).toBe(false);
  });
});
