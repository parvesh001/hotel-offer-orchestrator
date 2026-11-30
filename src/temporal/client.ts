import { Client, Connection } from "@temporalio/client";
import { config } from "../config.js";

let clientPromise: Promise<Client> | undefined;

/** Returns a shared Temporal client, connecting on first use. */
export function getTemporalClient(): Promise<Client> {
  clientPromise ??= Connection.connect({ address: config.temporalAddress })
    .then((connection) => new Client({ connection }))
    .catch((err: unknown) => {
      clientPromise = undefined; // allow a retry on the next request
      throw err;
    });
  return clientPromise;
}
