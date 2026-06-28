import { MenuItemIdSchema, MerchantIdSchema, MoneySchema } from "@domain/menu/types";
import { z } from "zod";

import { OrderStatus } from "./order.enum";

// ── Branded IDs ──

export const OrderIdSchema = z.uuid().brand<"OrderId">();

// ── Client input ──

export const PlaceOrderItemInputSchema = z.object({
  menuItemId: MenuItemIdSchema,
  quantity: z.number().int().positive(),
});

export const PlaceOrderInputSchema = z.object({
  customerName: z
    .string()
    .trim()
    .min(1)
    .max(120)
    .nullish()
    .transform((value) => value ?? null),
  items: z.array(PlaceOrderItemInputSchema).min(1),
});

export const OrderParamsSchema = z.object({
  id: OrderIdSchema,
});

export const UpdateOrderStatusInputSchema = z.object({
  status: z.enum(OrderStatus),
});

export const ListOrdersQuerySchema = z.object({
  status: z.enum(OrderStatus).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  cursor: z.string().optional(),
});

// ── Response DTOs ──

export const OrderLineSchema = z.object({
  menuItemId: MenuItemIdSchema,
  name: z.string(),
  quantity: z.number().int().positive(),
  unitPrice: MoneySchema,
  lineTotal: MoneySchema,
});

export const OrderSchema = z.object({
  id: OrderIdSchema,
  status: z.enum(OrderStatus),
  customerName: z.string().nullable(),
  total: MoneySchema,
  placedAt: z.date(),
  lines: z.array(OrderLineSchema),
});

export const OrderSummarySchema = z.object({
  id: OrderIdSchema,
  status: z.enum(OrderStatus),
  customerName: z.string().nullable(),
  total: MoneySchema,
  placedAt: z.date(),
});

export const PaginatedOrdersSchema = z.object({
  data: z.array(OrderSummarySchema),
  page: z.object({
    limit: z.number().int(),
    nextCursor: z.string().nullable(),
    hasMore: z.boolean(),
  }),
});

// ── Write-side records ──

export const OrderLineRecordSchema = z.object({
  menuItemId: MenuItemIdSchema,
  name: z.string(),
  quantity: z.number().int().positive(),
  unitPriceCents: z.number().int().nonnegative(),
  lineTotalCents: z.number().int().nonnegative(),
});

export const OrderRecordSchema = z.object({
  id: OrderIdSchema,
  merchantId: MerchantIdSchema,
  customerName: z.string().nullable(),
  status: z.enum(OrderStatus),
  currency: z.string(),
  totalCents: z.number().int().nonnegative(),
  placedAt: z.date(),
  lines: z.array(OrderLineRecordSchema),
});

// ── Read-model rows ──

export const OrderSummaryRowSchema = z.object({
  id: OrderIdSchema,
  customerName: z.string().nullable(),
  status: z.enum(OrderStatus),
  currency: z.string(),
  totalCents: z.number().int().nonnegative(),
  placedAt: z.date(),
});

// ── Events ──

export const OrderPlacedEventSchema = z.object({
  orderId: OrderIdSchema,
  merchantId: MerchantIdSchema,
  customerName: z.string().nullable(),
  status: z.enum(OrderStatus),
  currency: z.string(),
  totalCents: z.number().int().nonnegative(),
  placedAt: z.string(),
  lines: z.array(
    z.object({
      menuItemId: MenuItemIdSchema,
      name: z.string(),
      quantity: z.number().int().positive(),
      unitPriceCents: z.number().int().nonnegative(),
    }),
  ),
});

// ── Inferred types ──

// Branded IDs
export type OrderId = z.infer<typeof OrderIdSchema>;

// Client input
export type PlaceOrderItemInput = z.infer<typeof PlaceOrderItemInputSchema>;
export type PlaceOrderInput = z.infer<typeof PlaceOrderInputSchema>;
export type OrderParams = z.infer<typeof OrderParamsSchema>;
export type UpdateOrderStatusInput = z.infer<typeof UpdateOrderStatusInputSchema>;
export type ListOrdersQuery = z.infer<typeof ListOrdersQuerySchema>;

// Response DTOs
export type OrderLine = z.infer<typeof OrderLineSchema>;
export type Order = z.infer<typeof OrderSchema>;
export type OrderSummary = z.infer<typeof OrderSummarySchema>;
export type PaginatedOrders = z.infer<typeof PaginatedOrdersSchema>;

// Write-side records
export type OrderLineRecord = z.infer<typeof OrderLineRecordSchema>;
export type OrderRecord = z.infer<typeof OrderRecordSchema>;

// Read-model rows
export type OrderSummaryRow = z.infer<typeof OrderSummaryRowSchema>;

// Events
export type OrderPlacedEvent = z.infer<typeof OrderPlacedEventSchema>;
