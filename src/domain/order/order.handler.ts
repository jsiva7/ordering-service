import type { MenuItemId, MenuItemRow, Merchant, Money } from "@domain/menu/types";
import { ConflictError, NotFoundError, ValidationError } from "@shared/utils";

import {
  type Order,
  type OrderId,
  type OrderLineRecord,
  type OrderPlacedEvent,
  type OrderRecord,
  OrderStatus,
  type OrderSummary,
  type OrderSummaryRow,
  type PlaceOrderInput,
  type PlaceOrderItemInput,
} from "./types";

const ALLOWED_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  [OrderStatus.RECEIVED]: [OrderStatus.PREPARING],
  [OrderStatus.PREPARING]: [OrderStatus.READY],
  [OrderStatus.READY]: [OrderStatus.COMPLETED],
  [OrderStatus.COMPLETED]: [],
};

export const assertStatusTransition = (from: OrderStatus, to: OrderStatus): void => {
  if (!ALLOWED_TRANSITIONS[from].includes(to)) {
    throw new ConflictError({ from, to });
  }
};

export const toOrderLineRecords = (
  items: PlaceOrderItemInput[],
  rows: MenuItemRow[],
): OrderLineRecord[] => {
  const rowsById = new Map<MenuItemId, MenuItemRow>(rows.map((row) => [row.id, row]));

  return items.map((item) => {
    const row = rowsById.get(item.menuItemId);
    if (!row) throw new NotFoundError({ menuItemId: item.menuItemId });
    if (!row.isAvailable) throw new ConflictError({ menuItemId: row.id, name: row.name });

    return {
      menuItemId: row.id,
      name: row.name,
      quantity: item.quantity,
      unitPriceCents: row.priceCents,
      lineTotalCents: row.priceCents * item.quantity,
    };
  });
};

export const mapToOrderRecord = (
  input: PlaceOrderInput,
  merchant: Merchant,
  rows: MenuItemRow[],
  orderId: OrderId,
): OrderRecord => {
  const lines = toOrderLineRecords(input.items, rows);

  return {
    id: orderId,
    merchantId: merchant.id,
    customerName: input.customerName,
    status: OrderStatus.RECEIVED,
    currency: resolveCurrency(rows),
    totalCents: lines.reduce((sum, line) => sum + line.lineTotalCents, 0),
    placedAt: new Date(),
    lines,
  };
};

export const mapToOrder = (record: OrderRecord): Order => ({
  id: record.id,
  status: record.status,
  customerName: record.customerName,
  total: money(record.totalCents, record.currency),
  placedAt: record.placedAt,
  lines: record.lines.map((line) => ({
    menuItemId: line.menuItemId,
    name: line.name,
    quantity: line.quantity,
    unitPrice: money(line.unitPriceCents, record.currency),
    lineTotal: money(line.lineTotalCents, record.currency),
  })),
});

export const mapToOrderPlacedEvent = (record: OrderRecord): OrderPlacedEvent => ({
  orderId: record.id,
  merchantId: record.merchantId,
  customerName: record.customerName,
  status: record.status,
  currency: record.currency,
  totalCents: record.totalCents,
  placedAt: record.placedAt.toISOString(),
  lines: record.lines.map((line) => ({
    menuItemId: line.menuItemId,
    name: line.name,
    quantity: line.quantity,
    unitPriceCents: line.unitPriceCents,
  })),
});

export const mapToOrderSummary = (row: OrderSummaryRow): OrderSummary => ({
  id: row.id,
  status: row.status,
  customerName: row.customerName,
  total: money(row.totalCents, row.currency),
  placedAt: row.placedAt,
});

export const encodeOrderCursor = (row: { placedAt: Date; id: OrderId }): string =>
  Buffer.from(`${row.placedAt.toISOString()}|${row.id}`).toString("base64url");

export const decodeOrderCursor = (cursor: string): { createdAt: Date; id: string } => {
  const [iso, id] = Buffer.from(cursor, "base64url").toString("utf8").split("|");
  const createdAt = iso ? new Date(iso) : new Date(NaN);
  if (!id || Number.isNaN(createdAt.getTime())) {
    throw new ValidationError({ cursor: "malformed pagination cursor" });
  }

  return { createdAt, id };
};

// ── Private helpers ──

const money = (cents: number, currency: string): Money => ({ amount: cents, currency });

const resolveCurrency = (rows: MenuItemRow[]): string => rows[0]?.currency ?? "MYR";
