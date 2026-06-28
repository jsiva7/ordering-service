import type { FastifyPluginAsync } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";

import {
  MenuItemParamsSchema,
  MenuItemSchema,
  MenuItemV2Schema,
  MenuSchema,
  MenuService,
  MenuV2Schema,
  SetItemAvailabilityInputSchema,
} from "@domain/menu";
import { MenuAdapter } from "@infra/adapter/menu";
import { prisma } from "@infra/database";

export const menuRoutes: FastifyPluginAsync = async (app) => {
  const router = app.withTypeProvider<ZodTypeProvider>();
  const menu = MenuAdapter(prisma);

  router.get(
    "/v1/menu",
    { schema: { tags: ["menu"], response: { 200: MenuSchema } } },
    async () => MenuService.getMenu(menu)(),
  );

  router.get(
    "/v1/menu/items/:id",
    { schema: { tags: ["menu"], params: MenuItemParamsSchema, response: { 200: MenuItemSchema } } },
    async (request) => MenuService.getItem(menu)(request.params.id),
  );

  router.patch(
    "/v1/menu/items/:id",
    {
      schema: {
        tags: ["menu"],
        params: MenuItemParamsSchema,
        body: SetItemAvailabilityInputSchema,
        response: { 200: MenuItemSchema },
      },
    },
    async (request) =>
      MenuService.setItemAvailability(menu)({
        itemId: request.params.id,
        available: request.body.available,
      }),
  );

  router.get(
    "/v2/menu",
    { schema: { tags: ["menu"], response: { 200: MenuV2Schema } } },
    async () => MenuService.getMenuV2(menu)(),
  );

  router.get(
    "/v2/menu/items/:id",
    { schema: { tags: ["menu"], params: MenuItemParamsSchema, response: { 200: MenuItemV2Schema } } },
    async (request) => MenuService.getItemV2(menu)(request.params.id),
  );

  router.patch(
    "/v2/menu/items/:id",
    {
      schema: {
        tags: ["menu"],
        params: MenuItemParamsSchema,
        body: SetItemAvailabilityInputSchema,
        response: { 200: MenuItemV2Schema },
      },
    },
    async (request) =>
      MenuService.setItemAvailabilityV2(menu)({
        itemId: request.params.id,
        available: request.body.available,
      }),
  );
};
