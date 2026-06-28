import type { Prisma } from "@prisma/client";
import type { MenuItemId, MerchantId } from "@domain/menu/types";
import {
  type OrderId,
  OrderEvent,
  type OrderPlacedEvent,
  type OrderRecord,
  type OrderStatus,
  type OrderSummaryRow,
} from "@domain/order/types";
import type { Database } from "@infra/database";
import type { OrderQueue } from "@infra/messaging";
import type { OrderPort } from "@port/order.port";

type OrderRow = Prisma.OrderGetPayload<{ include: { items: true } }>;

export const OrderAdapter = (db: Database, queue: OrderQueue): OrderPort => ({
  save: async (record: OrderRecord): Promise<void> => {
    await db.order.create({
      data: {
        id: record.id,
        merchantId: record.merchantId,
        customerName: record.customerName,
        status: record.status,
        totalCents: record.totalCents,
        currency: record.currency,
        createdAt: record.placedAt,
        items: {
          create: record.lines.map((line) => ({
            menuItemId: line.menuItemId,
            name: line.name,
            unitPriceCents: line.unitPriceCents,
            quantity: line.quantity,
            lineTotalCents: line.lineTotalCents,
          })),
        },
      },
    });
  },

  findById: async (orderId: OrderId): Promise<OrderRecord | null> => {
    const row = await db.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });
    return row ? toOrderRecord(row) : null;
  },

  updateStatus: async (orderId: OrderId, status: OrderStatus): Promise<OrderRecord> => {
    const row = await db.order.update({
      where: { id: orderId },
      data: { status },
      include: { items: true },
    });
    return toOrderRecord(row);
  },

  publishOrderPlaced: async (event: OrderPlacedEvent): Promise<void> => {
    await queue.add(OrderEvent.PLACED, event, {
      jobId: event.orderId,
      removeOnComplete: true,
      removeOnFail: 100,
    });
  },

  list: async (params): Promise<OrderSummaryRow[]> => {
    const where: Prisma.OrderWhereInput = {
      ...(params.status ? { status: params.status } : {}),
      ...(params.after
        ? {
            OR: [
              { createdAt: { lt: params.after.createdAt } },
              { createdAt: params.after.createdAt, id: { lt: params.after.id } },
            ],
          }
        : {}),
    };

    const rows = await db.order.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: params.limit,
    });

    return rows.map(toOrderSummaryRow);
  },
});

const toOrderSummaryRow = (row: {
  id: string;
  customerName: string | null;
  status: string;
  currency: string;
  totalCents: number;
  createdAt: Date;
}): OrderSummaryRow => ({
  id: row.id as OrderId,
  customerName: row.customerName,
  status: row.status as OrderStatus,
  currency: row.currency,
  totalCents: row.totalCents,
  placedAt: row.createdAt,
});

const toOrderRecord = (row: OrderRow): OrderRecord => ({
  id: row.id as OrderId,
  merchantId: row.merchantId as MerchantId,
  customerName: row.customerName,
  status: row.status as OrderStatus,
  currency: row.currency,
  totalCents: row.totalCents,
  placedAt: row.createdAt,
  lines: row.items.map((item) => ({
    menuItemId: item.menuItemId as MenuItemId,
    name: item.name,
    quantity: item.quantity,
    unitPriceCents: item.unitPriceCents,
    lineTotalCents: item.lineTotalCents,
  })),
});
