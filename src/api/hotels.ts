import { Router } from "express";
import { AllSuppliersUnavailableError, getHotelOffers } from "../services/hotelOffers.js";
import { findHotelsByPrice } from "../services/hotelStore.js";
import { parseHotelsQuery } from "./hotelsQuery.js";

export const hotelsRouter = Router();

hotelsRouter.get("/api/hotels", async (req, res) => {
  const parsed = parseHotelsQuery(req.query);
  if (!parsed.ok) {
    res.status(400).json({ error: parsed.error });
    return;
  }
  const { city, minPrice, maxPrice } = parsed.value;

  // Always run the workflow: it fetches fresh offers and saves them to Redis.
  // Other errors are forwarded to the error middleware by Express 5.
  let offers;
  try {
    offers = await getHotelOffers(city);
  } catch (err) {
    if (err instanceof AllSuppliersUnavailableError) {
      req.log.warn({ city }, "All suppliers unavailable");
      res.status(502).json({ error: err.message });
      return;
    }
    throw err;
  }

  if (minPrice === undefined && maxPrice === undefined) {
    res.json(offers);
    return;
  }
  res.json(await findHotelsByPrice(city, minPrice, maxPrice));
});
