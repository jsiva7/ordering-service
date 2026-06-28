import type { MenuPort } from "@port/menu.port";
import type { OrderPort } from "@port/order.port";
import { generatorUtil, NotFoundError } from "@shared/utils";

import {
  assertStatusTransition,
  decodeOrderCursor,
  encodeOrderCursor,
  mapToOrder,
  mapToOrderPlacedEvent,
  mapToOrderRecord,
  mapToOrderSummary,
} from "./order.handler";
import type {
  ListOrdersQuery,
  Order,
  OrderId,
  PaginatedOrders,
  PlaceOrderInput,
  UpdateOrderStatusInput,
} from "./types";

export const place =
  (orderPort: OrderPort, menuPort: MenuPort) =>
  async (input: PlaceOrderInput): Promise<Order> => {
    const merchant = await menuPort.currentMerchant();

    const rows = await menuPort.findItems(input.items.map((item) => item.menuItemId));
    const record = mapToOrderRecord(input, merchant, rows, generatorUtil.uuid() as OrderId);

    await orderPort.save(record);

    await orderPort.publishOrderPlaced(mapToOrderPlacedEvent(record));

    return mapToOrder(record);
  };

export const get =
  (port: OrderPort) =>
  async (orderId: OrderId): Promise<Order> => {
    const record = await port.findById(orderId);
    if (!record) throw new NotFoundError({ orderId });

    return mapToOrder(record);
  };

export const updateStatus =
  (port: OrderPort) =>
  async (input: UpdateOrderStatusInput & { orderId: OrderId }): Promise<Order> => {
    const current = await port.findById(input.orderId);
    if (!current) throw new NotFoundError({ orderId: input.orderId });

    assertStatusTransition(current.status, input.status);

    const updated = await port.updateStatus(input.orderId, input.status);

    return mapToOrder(updated);
  };

export const list =
  (port: OrderPort) =>
  async (query: ListOrdersQuery): Promise<PaginatedOrders> => {
    const after = query.cursor ? decodeOrderCursor(query.cursor) : undefined;

    const rows = await port.list({
      limit: query.limit + 1,
      ...(query.status ? { status: query.status } : {}),
      ...(after ? { after } : {}),
    });

    const hasMore = rows.length > query.limit;
    const page = rows.slice(0, query.limit);
    const last = page.at(-1);
    const nextCursor = hasMore && last ? encodeOrderCursor(last) : null;

    return {
      data: page.map(mapToOrderSummary),
      page: { limit: query.limit, nextCursor, hasMore },
    };
  };
