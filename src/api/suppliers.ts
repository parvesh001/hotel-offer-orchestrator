import { Router, type Response } from "express";
import { config } from "../config.js";
import { supplierAHotels } from "../data/supplierA.js";
import { supplierBHotels } from "../data/supplierB.js";
import type { SupplierHotel } from "../types.js";

function filterByCity(hotels: SupplierHotel[], city: unknown): SupplierHotel[] {
  const wanted = typeof city === "string" ? city.trim().toLowerCase() : "";
  return wanted ? hotels.filter((hotel) => hotel.city === wanted) : hotels;
}

function sendUnavailable(res: Response, supplier: "A" | "B") {
  res.status(503).json({ error: `Supplier ${supplier} is unavailable` });
}

export const suppliersRouter = Router();

suppliersRouter.get("/supplierA/hotels", (req, res) => {
  if (config.supplierADown) return sendUnavailable(res, "A");
  res.json(filterByCity(supplierAHotels, req.query.city));
});

suppliersRouter.get("/supplierB/hotels", (req, res) => {
  if (config.supplierBDown) return sendUnavailable(res, "B");
  res.json(filterByCity(supplierBHotels, req.query.city));
});
