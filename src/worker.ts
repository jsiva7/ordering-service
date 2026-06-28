import { startOrderWorker } from "@infra/worker";
import { env } from "@shared/config";
import { logger } from "@shared/utils";

const worker = startOrderWorker();

logger.info("order worker started", { queue: env.ORDERS_QUEUE_NAME });

const shutdown = async (signal: string): Promise<void> => {
  logger.info("shutting down order worker", { signal });
  await worker.close();
  process.exit(0);
};

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
