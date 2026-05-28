import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import Fastify, { type FastifyInstance } from "fastify";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { loadJwtKeys } from "./config/auth.js";
import { getDb, getPgClient } from "./config/database.js";
import { loadEnv } from "./config/env.js";
import { createContainer, type AppContainer } from "./container.js";
import { createAuthenticateMiddleware } from "./middleware/auth.js";
import { registerLoggerHooks } from "./middleware/logger.js";
import { registerRateLimit } from "./middleware/rate-limit.js";
import { createExtractTenantMiddleware, requireTenant } from "./middleware/tenant.js";
import errorHandler from "./plugins/error-handler.js";
import swagger from "./plugins/swagger.js";
import { authRoutes } from "./routes/auth.routes.js";
import { dashboardRoutes } from "./routes/dashboard.routes.js";
import { metaRoutes } from "./routes/meta.routes.js";
import { refRoutes } from "./routes/ref.routes.js";
import { referenceRoutes } from "./routes/reference.routes.js";
import { paieRoutes } from "./routes/paie.routes.js";
import { rhRoutes } from "./routes/rh.routes.js";
import { workflowRoutes } from "./routes/workflow.routes.js";
import { successResponse } from "./types/api-response.js";
import type { JwtKeys } from "./config/auth.js";
import type { Env } from "./config/env.js";

export function loadJwtKeysFromEnv(): void {
  process.env.JWT_PRIVATE_KEY = loadKeyFromEnvOrFile(
    "JWT_PRIVATE_KEY",
    "JWT_PRIVATE_KEY_PATH",
  );
  process.env.JWT_PUBLIC_KEY = loadKeyFromEnvOrFile(
    "JWT_PUBLIC_KEY",
    "JWT_PUBLIC_KEY_PATH",
  );
}

function loadKeyFromEnvOrFile(envKey: string, filePathEnv: string): string {
  if (process.env[envKey]) {
    return process.env[envKey]!.replace(/\\n/g, "\n");
  }
  const filePath = process.env[filePathEnv];
  if (filePath) {
    return readFileSync(resolve(filePath), "utf8");
  }
  throw new Error(`Missing ${envKey} or ${filePathEnv}`);
}

export interface BuildAppResult {
  app: FastifyInstance;
  container: AppContainer;
  env: Env;
  keys: JwtKeys;
}

export interface BuildAppOptions {
  startWorkers?: boolean;
  enableLogger?: boolean;
}

export async function buildApp(options: BuildAppOptions = {}): Promise<BuildAppResult> {
  const { startWorkers = false, enableLogger = true } = options;

  if (!process.env.JWT_PRIVATE_KEY || !process.env.JWT_PUBLIC_KEY) {
    loadJwtKeysFromEnv();
  }

  const env = loadEnv();
  const keys = await loadJwtKeys(env);
  const db = getDb(env);
  const pgClient = getPgClient(env);
  const container = createContainer(db, pgClient, keys, env);

  const app = Fastify({
    logger: enableLogger
      ? {
          level: env.LOG_LEVEL,
          ...(env.NODE_ENV === "development"
            ? {
                transport: {
                  target: "pino-pretty",
                  options: { colorize: true, translateTime: "SYS:standard" },
                },
              }
            : {}),
        }
      : false,
    requestIdHeader: "x-correlation-id",
    genReqId: (req) =>
      (typeof req.headers["x-correlation-id"] === "string"
        ? req.headers["x-correlation-id"]
        : undefined) ?? crypto.randomUUID(),
  });

  app.decorate("db", db);

  await app.register(errorHandler);
  await app.register(helmet, { contentSecurityPolicy: false });
  await app.register(cors, { origin: true, credentials: true });
  await registerRateLimit(app, env);
  await app.register(swagger);

  if (enableLogger) {
    registerLoggerHooks(app);
  }

  const authenticate = createAuthenticateMiddleware(keys);
  const extractTenant = createExtractTenantMiddleware(pgClient);

  const healthHandler = async () =>
    successResponse({ status: "ok", service: "hiqore-api" });

  app.get("/health", healthHandler);
  app.get("/api/health", healthHandler);

  await app.register(
    async (authScope) => {
      await authRoutes(authScope, container.authController, keys);
    },
    { prefix: "/api/auth" },
  );

  await app.register(
    async (refScope) => {
      await refRoutes(refScope, container.referenceController);
    },
    { prefix: "/api/ref" },
  );

  await app.register(
    async (publicRoutes) => {
      await referenceRoutes(publicRoutes, container.referenceController);
    },
    { prefix: "/api/v1" },
  );

  await app.register(
    async (protectedRh) => {
      protectedRh.addHook("preHandler", authenticate);
      protectedRh.addHook("preHandler", extractTenant);
      protectedRh.addHook("preHandler", requireTenant());
      await rhRoutes(protectedRh, container.rhController);
    },
    { prefix: "/api/rh" },
  );

  await app.register(
    async (protectedPaie) => {
      protectedPaie.addHook("preHandler", authenticate);
      protectedPaie.addHook("preHandler", extractTenant);
      protectedPaie.addHook("preHandler", requireTenant());
      await paieRoutes(protectedPaie, container.paieController);
    },
    { prefix: "/api/paie" },
  );

  await app.register(
    async (protectedDashboard) => {
      protectedDashboard.addHook("preHandler", authenticate);
      protectedDashboard.addHook("preHandler", extractTenant);
      protectedDashboard.addHook("preHandler", requireTenant());
      await dashboardRoutes(protectedDashboard, container.dashboardController);
    },
    { prefix: "/api/dashboard" },
  );

  await app.register(
    async (protectedMeta) => {
      protectedMeta.addHook("preHandler", authenticate);
      protectedMeta.addHook("preHandler", extractTenant);
      protectedMeta.addHook("preHandler", requireTenant());
      await metaRoutes(protectedMeta, container.metaController);
    },
    { prefix: "/api/meta" },
  );

  await app.register(
    async (protectedWorkflow) => {
      protectedWorkflow.addHook("preHandler", authenticate);
      protectedWorkflow.addHook("preHandler", extractTenant);
      protectedWorkflow.addHook("preHandler", requireTenant());
      await workflowRoutes(protectedWorkflow, container.workflowController);
    },
    { prefix: "/api" },
  );

  if (startWorkers) {
    container.workflowService.startWorkers(app.log);
  }

  await app.ready();
  return { app, container, env, keys };
}
