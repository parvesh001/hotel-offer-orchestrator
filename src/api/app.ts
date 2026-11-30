import express, { type NextFunction, type Request, type Response } from "express";
import { pinoHttp } from "pino-http";
import { logger } from "../logger.js";
import { defaultHealthChecks, getHealth, type HealthChecks } from "../services/health.js";
import { hotelsRouter } from "./hotels.js";
import { suppliersRouter } from "./suppliers.js";

export interface AppOptions {
  healthChecks?: HealthChecks;
}

export function createApp({ healthChecks = defaultHealthChecks }: AppOptions = {}) {
  const app = express();

  app.use(pinoHttp({ logger }));
  app.use(express.json());

  app.get("/health", async (_req, res) => {
    const report = await getHealth(healthChecks);
    res.status(report.status === "ok" ? 200 : 503).json(report);
  });

  app.use(suppliersRouter);
  app.use(hotelsRouter);

  app.use((_req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  // Express recognises error handlers by their 4-argument signature.
  app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
    // Client errors raised by Express middleware (e.g. malformed JSON) carry a 4xx status.
    const status = (err as { status?: unknown }).status;
    if (typeof status === "number" && status >= 400 && status < 500) {
      req.log.warn({ err }, "Client error");
      res.status(status).json({ error: (err as Error).message });
      return;
    }

    req.log.error({ err }, "Unhandled error");
    res.status(500).json({ error: "Internal server error" });
  });

  return app;
}
