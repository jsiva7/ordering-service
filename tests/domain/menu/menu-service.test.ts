import { MenuService } from "@domain/menu";
import { NotFoundError } from "@shared/utils";
import { describe, expect, it, vi } from "vitest";

import {
  buildMenuItemRow,
  buildMenuPort,
  categoryId,
  itemIds,
  merchant,
} from "./fixtures/menu-service.fixture";

describe("MenuService", () => {
  describe("getItem", () => {
    it("maps a row to a menu item with money as minor units", async () => {
      // Arrange
      const menu = buildMenuPort({
        findItem: vi.fn().mockResolvedValue(buildMenuItemRow({ priceCents: 700 })),
      });

      // Act
      const item = await MenuService.getItem(menu)(itemIds.espresso);

      // Assert
      expect(item.price).toEqual({ amount: 700, currency: "MYR" });
    });

    it("rejects with NotFound for an unknown id", async () => {
      // Arrange
      const menu = buildMenuPort({ findItem: vi.fn().mockResolvedValue(null) });

      // Act
      const get = MenuService.getItem(menu)(itemIds.missing);

      // Assert
      await expect(get).rejects.toBeInstanceOf(NotFoundError);
    });
  });

  describe("setItemAvailability", () => {
    it("loads the item, flips availability, and persists it", async () => {
      // Arrange
      const setItemAvailability = vi
        .fn()
        .mockResolvedValue(buildMenuItemRow({ isAvailable: false }));
      const menu = buildMenuPort({
        findItem: vi.fn().mockResolvedValue(buildMenuItemRow({ isAvailable: true })),
        setItemAvailability,
      });

      // Act
      const item = await MenuService.setItemAvailability(menu)({
        itemId: itemIds.espresso,
        available: false,
      });

      // Assert
      expect(item.available).toBe(false);
      expect(setItemAvailability).toHaveBeenCalledWith(itemIds.espresso, false);
    });

    it("rejects with NotFound before persisting anything", async () => {
      // Arrange
      const setItemAvailability = vi.fn().mockResolvedValue(buildMenuItemRow());
      const menu = buildMenuPort({
        findItem: vi.fn().mockResolvedValue(null),
        setItemAvailability,
      });

      // Act
      const update = MenuService.setItemAvailability(menu)({
        itemId: itemIds.missing,
        available: false,
      });

      // Assert
      await expect(update).rejects.toBeInstanceOf(NotFoundError);
      expect(setItemAvailability).not.toHaveBeenCalled();
    });
  });

  describe("getMenu", () => {
    it("returns the merchant and maps item prices", async () => {
      // Arrange
      const menu = buildMenuPort({
        getActiveMenu: vi.fn().mockResolvedValue({
          merchant,
          categories: [
            { id: categoryId, name: "Coffee", items: [buildMenuItemRow({ priceCents: 700 })] },
          ],
        }),
      });

      // Act
      const result = await MenuService.getMenu(menu)();

      // Assert
      expect(result.merchant.name).toBe("Test Cafe");
      expect(result.categories[0]?.items[0]?.price).toEqual({ amount: 700, currency: "MYR" });
    });
  });
});
