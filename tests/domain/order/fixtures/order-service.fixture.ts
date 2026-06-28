import type { CategoryId, Merchant, MenuItemId, MenuItemRow, MerchantId } from "@domain/menu/types";
import {
  type OrderId,
  type OrderRecord,
  OrderStatus,
  type OrderSummaryRow,
} from "@domain/order/types";
import type { MenuPort } from "@port/menu.port";
import type { OrderPort } from "@port/order.port";
import { vi } from "vitest";

import { testUtil } from "../../../setup/test.util";

export const categoryId = testUtil.mockUuid(800) as CategoryId;
export const merchant: Merchant = { id: testUtil.mockUuid(900) as MerchantId, name: "Test Cafe" };
export const orderId = testUtil.mockUuid(700) as OrderId;

export const itemIds = {
  espresso: testUtil.mockUuid(1) as MenuItemId,
  flatWhite: testUtil.mockUuid(3) as MenuItemId,
  missing: testUtil.mockUuid(99) as MenuItemId,
};

export const buildMenuItemRow = (overrides: Partial<MenuItemRow> = {}): MenuItemRow => ({
  id: itemIds.espresso,
  categoryId,
  name: "Espresso",
  description: null,
  priceCents: 700,
  currency: "MYR",
  isAvailable: true,
  ...overrides,
});

export const buildOrderRecord = (overrides: Partial<OrderRecord> = {}): OrderRecord => ({
  id: orderId,
  merchantId: merchant.id,
  customerName: "Aisha",
  status: OrderStatus.RECEIVED,
  currency: "MYR",
  totalCents: 1400,
  placedAt: new Date("2026-01-01T00:00:00Z"),
  lines: [
    {
      menuItemId: itemIds.espresso,
      name: "Espresso",
      quantity: 2,
      unitPriceCents: 700,
      lineTotalCents: 1400,
    },
  ],
  ...overrides,
});

export const buildOrderSummaryRow = (overrides: Partial<OrderSummaryRow> = {}): OrderSummaryRow => ({
  id: orderId,
  customerName: "Aisha",
  status: OrderStatus.RECEIVED,
  currency: "MYR",
  totalCents: 1400,
  placedAt: new Date("2026-01-01T00:00:00Z"),
  ...overrides,
});

const notStubbed = (name: string) => vi.fn(() => Promise.reject(new Error(`${name} not stubbed`)));

export const buildMenuPort = (overrides: Partial<MenuPort> = {}): MenuPort => ({
  currentMerchant: notStubbed("currentMerchant"),
  getActiveMenu: notStubbed("getActiveMenu"),
  findItem: notStubbed("findItem"),
  findItems: notStubbed("findItems"),
  setItemAvailability: notStubbed("setItemAvailability"),
  ...overrides,
});

export const buildOrderPort = (overrides: Partial<OrderPort> = {}): OrderPort => ({
  save: notStubbed("save"),
  findById: notStubbed("findById"),
  updateStatus: notStubbed("updateStatus"),
  publishOrderPlaced: notStubbed("publishOrderPlaced"),
  list: notStubbed("list"),
  ...overrides,
});
