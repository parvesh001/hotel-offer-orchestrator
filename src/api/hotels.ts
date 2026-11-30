import { Router } from "express";
import { getHotelOffers } from "../services/hotelOffers.js";

export const hotelsRouter = Router();

hotelsRouter.get("/api/hotels", async (req, res) => {
  const city = typeof req.query.city === "string" ? req.query.city.trim().toLowerCase() : "";
  if (!city) {
    res.status(400).json({ error: "Query parameter 'city' is required" });
    return;
  }

  // Express 5 forwards rejected promises to the error middleware.
  res.json(await getHotelOffers(city));
});
