import { randomUUID } from "node:crypto";
import { ApplicationFailure, WorkflowFailedError } from "@temporalio/client";
import { config } from "../config.js";
import { getTemporalClient } from "../temporal/client.js";
import { ALL_SUPPLIERS_UNAVAILABLE } from "../temporal/supplierResults.js";
// Type-only import: workflow code must only run inside the worker's sandbox.
import type { hotelOffersWorkflow } from "../temporal/workflows.js";
import type { HotelOffer } from "../types.js";

export class AllSuppliersUnavailableError extends Error {
  constructor(options?: ErrorOptions) {
    super("All suppliers are unavailable", options);
    this.name = "AllSuppliersUnavailableError";
  }
}

export async function getHotelOffers(city: string): Promise<HotelOffer[]> {
  const client = await getTemporalClient();
  try {
    return await client.workflow.execute<typeof hotelOffersWorkflow>("hotelOffersWorkflow", {
      taskQueue: config.temporalTaskQueue,
      workflowId: `hotel-offers-${city}-${randomUUID()}`,
      args: [city],
      // Upper bound so a request never hangs, e.g. when no worker is running.
      workflowExecutionTimeout: "15 seconds",
    });
  } catch (err) {
    if (
      err instanceof WorkflowFailedError &&
      err.cause instanceof ApplicationFailure &&
      err.cause.type === ALL_SUPPLIERS_UNAVAILABLE
    ) {
      throw new AllSuppliersUnavailableError({ cause: err });
    }
    throw err;
  }
}
