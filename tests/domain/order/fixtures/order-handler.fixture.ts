import type { CategoryId, Merchant, MenuItemId, MenuItemRow, MerchantId } from "@domain/menu/types";
import type { OrderId } from "@domain/order/types";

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
