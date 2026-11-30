import { config } from "../config.js";
import { logger } from "../logger.js";
import { createApp } from "./app.js";

const server = createApp().listen(config.port, () => {
  logger.info(`API listening on port ${config.port}`);
});

function shutdown(signal: string) {
  logger.info(`${signal} received, shutting down`);
  server.close(() => process.exit(0));
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
