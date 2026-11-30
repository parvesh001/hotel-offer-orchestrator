import { extname } from "node:path";
import { fileURLToPath } from "node:url";
import { DefaultLogger, NativeConnection, Runtime, Worker } from "@temporalio/worker";
import { config } from "../config.js";
import { logger } from "../logger.js";
import * as activities from "./activities.js";

// Route SDK, workflow (`log`) and activity (`Context.log`) logs through pino as one-line JSON.
Runtime.install({
  logger: new DefaultLogger("INFO", ({ level, message, meta }) => {
    // The SDK passes errors as `error`; pino only serializes them under `err`.
    const { error, ...rest } = meta ?? {};
    const fields = error === undefined ? rest : { ...rest, err: error };
    logger[level.toLowerCase() as Lowercase<typeof level>](fields, message);
  }),
});

// Resolve workflows next to this file: workflows.ts under tsx, workflows.js from dist.
const workflowsPath = fileURLToPath(
  new URL(`./workflows${extname(fileURLToPath(import.meta.url))}`, import.meta.url),
);

async function run() {
  const connection = await NativeConnection.connect({ address: config.temporalAddress });
  try {
    const worker = await Worker.create({
      connection,
      taskQueue: config.temporalTaskQueue,
      workflowsPath,
      activities,
    });
    logger.info(`Worker polling task queue "${config.temporalTaskQueue}"`);
    // Resolves after SIGINT/SIGTERM triggers a graceful shutdown.
    await worker.run();
  } finally {
    await connection.close();
  }
}

run().catch((err) => {
  logger.error({ err }, "Worker failed");
  process.exit(1);
});
