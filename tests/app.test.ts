import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/api/app.js";
import type { HealthChecks } from "../src/services/health.js";

const up = async () => {};

// Mutated per test so the same server can report different dependency states.
const healthChecks: HealthChecks = { supplierA: up, supplierB: up, redis: up };

let server: Server;
let baseUrl: string;

beforeAll(() => {
  server = createApp({ healthChecks }).listen(0);
  const { port } = server.address() as AddressInfo;
  baseUrl = `http://localhost:${port}`;
});

afterAll(() => {
  server.close();
});

describe("app", () => {
  it("GET /health returns 200 ok when everything is up", async () => {
    Object.assign(healthChecks, { supplierA: up, supplierB: up, redis: up });
    const res = await fetch(`${baseUrl}/health`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      status: "ok",
      suppliers: { supplierA: "up", supplierB: "up" },
      redis: "up",
    });
  });

  it("GET /health returns 503 degraded when a dependency is down", async () => {
    Object.assign(healthChecks, {
      supplierA: up,
      supplierB: async () => {
        throw new Error("HTTP 503");
      },
      redis: up,
    });
    const res = await fetch(`${baseUrl}/health`);
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({
      status: "degraded",
      suppliers: { supplierA: "up", supplierB: "down" },
      redis: "up",
    });
  });

  it("unknown route returns 404 JSON", async () => {
    const res = await fetch(`${baseUrl}/nope`);
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "Not found" });
  });
});
