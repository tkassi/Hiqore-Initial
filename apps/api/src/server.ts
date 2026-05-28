import "dotenv/config";
import { buildApp, loadJwtKeysFromEnv } from "./app.js";

async function bootstrap() {
  loadJwtKeysFromEnv();
  const { app, env } = await buildApp({ startWorkers: true, enableLogger: true });

  await app.listen({ port: env.PORT, host: env.HOST });
  app.log.info(`HiQoRe API listening on http://${env.HOST}:${env.PORT}`);
  app.log.info(`OpenAPI docs: http://${env.HOST}:${env.PORT}/api/docs`);
}

bootstrap().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
