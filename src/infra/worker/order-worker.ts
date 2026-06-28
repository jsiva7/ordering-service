import { type Job, Worker } from "bullmq";

import { OrderEvent, type OrderPlacedEvent } from "@domain/order/types";
import { redisConnection } from "@infra/messaging";
import { env } from "@shared/config";
import { logger } from "@shared/utils";

export const startOrderWorker = (): Worker<OrderPlacedEvent> => {
  const worker = new Worker<OrderPlacedEvent>(
    env.ORDERS_QUEUE_NAME,
    async (job: Job<OrderPlacedEvent>) => {
      if (job.name !== OrderEvent.PLACED) return;
      logOrderPlaced(job.data);
    },
    { connection: redisConnection() },
  );

  worker.on("failed", (job, error) => {
    logger.error("order event processing failed", { jobId: job?.id, error: error.message });
  });

  return worker;
};

const logOrderPlaced = (event: OrderPlacedEvent): void => {
  logger.info(`kitchen display — new order ${event.orderId}`, {
    event: OrderEvent.PLACED,
    orderId: event.orderId,
    customerName: event.customerName,
    itemCount: event.lines.reduce((sum, line) => sum + line.quantity, 0),
    total: formatAmount(event.totalCents, event.currency),
    lines: event.lines.map((line) => ({
      name: line.name,
      quantity: line.quantity,
      unitPrice: formatAmount(line.unitPriceCents, event.currency),
    })),
    placedAt: event.placedAt,
  });
};

const formatAmount = (cents: number, currency: string): string =>
  `${currency} ${(cents / 100).toFixed(2)}`;
