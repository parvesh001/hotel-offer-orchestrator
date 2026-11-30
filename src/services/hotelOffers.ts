import { randomUUID } from "node:crypto";
import { config } from "../config.js";
import { getTemporalClient } from "../temporal/client.js";
// Type-only import: workflow code must only run inside the worker's sandbox.
import type { hotelOffersWorkflow } from "../temporal/workflows.js";
import type { HotelOffer } from "../types.js";

export async function getHotelOffers(city: string): Promise<HotelOffer[]> {
  const client = await getTemporalClient();
  return client.workflow.execute<typeof hotelOffersWorkflow>("hotelOffersWorkflow", {
    taskQueue: config.temporalTaskQueue,
    workflowId: `hotel-offers-${city}-${randomUUID()}`,
    args: [city],
  });
}
