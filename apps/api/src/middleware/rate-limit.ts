import rateLimit from "@fastify/rate-limit";
import type { FastifyInstance } from "fastify";
import type { Env } from "../config/env.js";

export async function registerRateLimit(app: FastifyInstance, env: Env) {
  await app.register(rateLimit, {
    max: env.RATE_LIMIT_MAX,
    timeWindow: env.RATE_LIMIT_WINDOW_MS,
    keyGenerator: (request) => {
      const userId = request.user?.id;
      const ip = request.ip;
      return userId ?? ip;
    },
  });
}
