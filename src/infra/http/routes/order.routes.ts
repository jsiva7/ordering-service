import type { FastifyPluginAsync } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";

import {
  ListOrdersQuerySchema,
  OrderParamsSchema,
  OrderSchema,
  OrderService,
  PaginatedOrdersSchema,
  PlaceOrderInputSchema,
  UpdateOrderStatusInputSchema,
} from "@domain/order";
import { MenuAdapter } from "@infra/adapter/menu";
import { OrderAdapter } from "@infra/adapter/order";
import { prisma } from "@infra/database";
import { orderQueue } from "@infra/messaging";

export const orderRoutes: FastifyPluginAsync = async (app) => {
  const router = app.withTypeProvider<ZodTypeProvider>();
  const orders = OrderAdapter(prisma, orderQueue);
  const menu = MenuAdapter(prisma);

  router.get(
    "/orders",
    {
      schema: {
        tags: ["orders"],
        querystring: ListOrdersQuerySchema,
        response: { 200: PaginatedOrdersSchema },
      },
    },
    async (request) => OrderService.list(orders)(request.query),
  );

  router.post(
    "/orders",
    { schema: { tags: ["orders"], body: PlaceOrderInputSchema, response: { 201: OrderSchema } } },
    async (request, reply) => {
      const order = await OrderService.place(orders, menu)(request.body);
      reply.code(201);
      return order;
    },
  );

  router.get(
    "/orders/:id",
    { schema: { tags: ["orders"], params: OrderParamsSchema, response: { 200: OrderSchema } } },
    async (request) => OrderService.get(orders)(request.params.id),
  );

  router.patch(
    "/orders/:id/status",
    {
      schema: {
        tags: ["orders"],
        params: OrderParamsSchema,
        body: UpdateOrderStatusInputSchema,
        response: { 200: OrderSchema },
      },
    },
    async (request) =>
      OrderService.updateStatus(orders)({
        orderId: request.params.id,
        status: request.body.status,
      }),
  );
};
