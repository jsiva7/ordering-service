import { prisma } from "@infra/database";
import { buildServer } from "@infra/http";
import { orderQueue } from "@infra/messaging";
import { env } from "@shared/config";
import { logger } from "@shared/utils";

const app = buildServer();

const shutdown = async (signal: string): Promise<void> => {
  logger.info("shutting down http server", { signal });
  await app.close();
  await orderQueue.close();
  await prisma.$disconnect();
  process.exit(0);
};

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));

app
  .listen({ port: env.PORT, host: "0.0.0.0" })
  .then(() => logger.info("http server listening", { port: env.PORT }))
  .catch((error: unknown) => {
    logger.error("failed to start http server", { error: (error as Error).message });
    process.exit(1);
  });
