import { type ConnectionOptions, Queue } from "bullmq";

import { type OrderEvent, type OrderPlacedEvent } from "@domain/order/types";
import { env } from "@shared/config";

export const redisConnection = (): ConnectionOptions => ({
  host: env.REDIS_HOST,
  port: env.REDIS_PORT,
  maxRetriesPerRequest: null,
});

export type OrderQueue = Queue<OrderPlacedEvent, void, OrderEvent>;

export const orderQueue: OrderQueue = new Queue(env.ORDERS_QUEUE_NAME, {
  connection: redisConnection(),
});
