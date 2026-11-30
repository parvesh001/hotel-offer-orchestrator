import { Router } from "express";
import { getHotelOffers } from "../services/hotelOffers.js";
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
  // Express 5 forwards rejected promises to the error middleware.
  const offers = await getHotelOffers(city);

  if (minPrice === undefined && maxPrice === undefined) {
    res.json(offers);
    return;
  }
  res.json(await findHotelsByPrice(city, minPrice, maxPrice));
});
