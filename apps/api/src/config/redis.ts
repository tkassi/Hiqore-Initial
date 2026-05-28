import { Redis } from "ioredis";
import type { Env } from "./env.js";

let redisClient: Redis | null = null;

export function getRedis(env: Env): Redis {
  if (!redisClient) {
    redisClient = new Redis(env.REDIS_URL, { maxRetriesPerRequest: null });
  }
  return redisClient;
}
