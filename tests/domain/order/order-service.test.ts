import { OrderService } from "@domain/order";
import { OrderStatus } from "@domain/order/types";
import { ConflictError, NotFoundError } from "@shared/utils";
import { describe, expect, it, vi } from "vitest";

import {
  buildMenuItemRow,
  buildMenuPort,
  buildOrderPort,
  buildOrderRecord,
  buildOrderSummaryRow,
  itemIds,
  merchant,
  orderId,
} from "./fixtures/order-service.fixture";

describe("OrderService", () => {
  describe("place", () => {
    it("persists the order, calculates the total, and publishes one event", async () => {
      // Arrange
      const save = vi.fn().mockResolvedValue(undefined);
      const publishOrderPlaced = vi.fn().mockResolvedValue(undefined);
      const orders = buildOrderPort({ save, publishOrderPlaced });
      const menu = buildMenuPort({
        currentMerchant: vi.fn().mockResolvedValue(merchant),
        findItems: vi.fn().mockResolvedValue([
          buildMenuItemRow({ id: itemIds.espresso, priceCents: 700 }),
          buildMenuItemRow({ id: itemIds.flatWhite, name: "Flat White", priceCents: 1300 }),
        ]),
      });

      // Act
      const order = await OrderService.place(orders, menu)({
        customerName: "Aisha",
        items: [
          { menuItemId: itemIds.espresso, quantity: 2 },
          { menuItemId: itemIds.flatWhite, quantity: 1 },
        ],
      });

      // Assert
      expect(order.total.amount).toBe(2700);
      expect(save).toHaveBeenCalledTimes(1);
      expect(publishOrderPlaced).toHaveBeenCalledWith(
        expect.objectContaining({ totalCents: 2700, orderId: order.id }),
      );
    });

    it("rejects with NotFound when an item does not exist", async () => {
      // Arrange
      const orders = buildOrderPort();
      const menu = buildMenuPort({
        currentMerchant: vi.fn().mockResolvedValue(merchant),
        findItems: vi.fn().mockResolvedValue([]),
      });

      // Act
      const place = OrderService.place(orders, menu)({
        customerName: null,
        items: [{ menuItemId: itemIds.missing, quantity: 1 }],
      });

      // Assert
      await expect(place).rejects.toBeInstanceOf(NotFoundError);
    });

    it("rejects with Conflict and publishes nothing when an item is unavailable", async () => {
      // Arrange
      const publishOrderPlaced = vi.fn().mockResolvedValue(undefined);
      const orders = buildOrderPort({
        save: vi.fn().mockResolvedValue(undefined),
        publishOrderPlaced,
      });
      const menu = buildMenuPort({
        currentMerchant: vi.fn().mockResolvedValue(merchant),
        findItems: vi.fn().mockResolvedValue([buildMenuItemRow({ isAvailable: false })]),
      });

      // Act
      const place = OrderService.place(orders, menu)({
        customerName: null,
        items: [{ menuItemId: itemIds.espresso, quantity: 1 }],
      });

      // Assert
      await expect(place).rejects.toBeInstanceOf(ConflictError);
      expect(publishOrderPlaced).not.toHaveBeenCalled();
    });
  });

  describe("get", () => {
    it("returns the order when it exists", async () => {
      // Arrange
      const orders = buildOrderPort({ findById: vi.fn().mockResolvedValue(buildOrderRecord()) });

      // Act
      const order = await OrderService.get(orders)(orderId);

      // Assert
      expect(order.id).toBe(orderId);
      expect(order.total.amount).toBe(1400);
    });

    it("rejects with NotFound when it does not exist", async () => {
      // Arrange
      const orders = buildOrderPort({ findById: vi.fn().mockResolvedValue(null) });

      // Act
      const get = OrderService.get(orders)(orderId);

      // Assert
      await expect(get).rejects.toBeInstanceOf(NotFoundError);
    });
  });

  describe("updateStatus", () => {
    it("advances one step and persists the new status", async () => {
      // Arrange
      const updateStatus = vi
        .fn()
        .mockResolvedValue(buildOrderRecord({ status: OrderStatus.PREPARING }));
      const orders = buildOrderPort({
        findById: vi.fn().mockResolvedValue(buildOrderRecord({ status: OrderStatus.RECEIVED })),
        updateStatus,
      });

      // Act
      const order = await OrderService.updateStatus(orders)({
        orderId,
        status: OrderStatus.PREPARING,
      });

      // Assert
      expect(order.status).toBe(OrderStatus.PREPARING);
      expect(updateStatus).toHaveBeenCalledWith(orderId, OrderStatus.PREPARING);
    });

    it("rejects an illegal transition without persisting", async () => {
      // Arrange
      const updateStatus = vi.fn().mockResolvedValue(buildOrderRecord());
      const orders = buildOrderPort({
        findById: vi.fn().mockResolvedValue(buildOrderRecord({ status: OrderStatus.PREPARING })),
        updateStatus,
      });

      // Act
      const update = OrderService.updateStatus(orders)({
        orderId,
        status: OrderStatus.COMPLETED,
      });

      // Assert
      await expect(update).rejects.toBeInstanceOf(ConflictError);
      expect(updateStatus).not.toHaveBeenCalled();
    });
  });

  describe("list", () => {
    it("over-fetches by one to flag hasMore and emit a nextCursor", async () => {
      // Arrange
      const list = vi.fn().mockResolvedValue([buildOrderSummaryRow(), buildOrderSummaryRow()]);
      const orders = buildOrderPort({ list });

      // Act
      const result = await OrderService.list(orders)({ limit: 1 });

      // Assert
      expect(list).toHaveBeenCalledWith(expect.objectContaining({ limit: 2 }));
      expect(result.data).toHaveLength(1);
      expect(result.page.hasMore).toBe(true);
      expect(result.page.nextCursor).not.toBeNull();
    });

    it("reports the last page with no cursor", async () => {
      // Arrange
      const list = vi.fn().mockResolvedValue([buildOrderSummaryRow()]);
      const orders = buildOrderPort({ list });

      // Act
      const result = await OrderService.list(orders)({ limit: 20 });

      // Assert
      expect(result.page.hasMore).toBe(false);
      expect(result.page.nextCursor).toBeNull();
      expect(result.data[0]?.total.amount).toBe(1400);
    });
  });
});
