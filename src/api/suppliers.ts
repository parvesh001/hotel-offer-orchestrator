import { Router } from "express";
import { supplierAHotels } from "../data/supplierA.js";
import { supplierBHotels } from "../data/supplierB.js";
import type { SupplierHotel } from "../types.js";

function filterByCity(hotels: SupplierHotel[], city: unknown): SupplierHotel[] {
  const wanted = typeof city === "string" ? city.trim().toLowerCase() : "";
  return wanted ? hotels.filter((hotel) => hotel.city === wanted) : hotels;
}

export const suppliersRouter = Router();

suppliersRouter.get("/supplierA/hotels", (req, res) => {
  res.json(filterByCity(supplierAHotels, req.query.city));
});

suppliersRouter.get("/supplierB/hotels", (req, res) => {
  res.json(filterByCity(supplierBHotels, req.query.city));
});
