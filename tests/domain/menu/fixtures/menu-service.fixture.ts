import type { CategoryId, Merchant, MenuItemId, MenuItemRow, MerchantId } from "@domain/menu/types";
import type { MenuPort } from "@port/menu.port";
import { vi } from "vitest";

import { testUtil } from "../../../setup/test.util";

export const categoryId = testUtil.mockUuid(800) as CategoryId;
export const merchant: Merchant = { id: testUtil.mockUuid(900) as MerchantId, name: "Test Cafe" };

export const itemIds = {
  espresso: testUtil.mockUuid(1) as MenuItemId,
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

const notStubbed = (name: string) => vi.fn(() => Promise.reject(new Error(`${name} not stubbed`)));

export const buildMenuPort = (overrides: Partial<MenuPort> = {}): MenuPort => ({
  currentMerchant: notStubbed("currentMerchant"),
  getActiveMenu: notStubbed("getActiveMenu"),
  findItem: notStubbed("findItem"),
  findItems: notStubbed("findItems"),
  setItemAvailability: notStubbed("setItemAvailability"),
  ...overrides,
});
