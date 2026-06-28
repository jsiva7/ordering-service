import {
  assertStatusTransition,
  mapToOrderRecord,
  toOrderLineRecords,
} from "@domain/order/order.handler";
import { OrderStatus, type PlaceOrderInput } from "@domain/order/types";
import { ConflictError, NotFoundError } from "@shared/utils";
import { describe, expect, it } from "vitest";

import { buildMenuItemRow, itemIds, merchant, orderId } from "./fixtures/order-handler.fixture";

describe("OrderHandler", () => {
  describe("toOrderLineRecords", () => {
    it("prices each line and multiplies by quantity", () => {
      // Arrange
      const items = [{ menuItemId: itemIds.espresso, quantity: 2 }];
      const rows = [buildMenuItemRow({ id: itemIds.espresso, priceCents: 700 })];

      // Act
      const lines = toOrderLineRecords(items, rows);

      // Assert
      expect(lines[0]?.lineTotalCents).toBe(1400);
    });

    it("throws NotFound when a requested item does not exist", () => {
      // Arrange
      const items = [{ menuItemId: itemIds.missing, quantity: 1 }];

      // Act
      const run = () => toOrderLineRecords(items, []);

      // Assert
      expect(run).toThrow(NotFoundError);
    });

    it("throws Conflict when a requested item is unavailable", () => {
      // Arrange
      const items = [{ menuItemId: itemIds.espresso, quantity: 1 }];
      const rows = [buildMenuItemRow({ isAvailable: false })];

      // Act
      const run = () => toOrderLineRecords(items, rows);

      // Assert
      expect(run).toThrow(ConflictError);
    });
  });

  describe("mapToOrderRecord", () => {
    it("sums line totals across items and starts in received", () => {
      // Arrange
      const input: PlaceOrderInput = {
        customerName: "Aisha",
        items: [
          { menuItemId: itemIds.espresso, quantity: 2 },
          { menuItemId: itemIds.flatWhite, quantity: 1 },
        ],
      };
      const rows = [
        buildMenuItemRow({ id: itemIds.espresso, priceCents: 700 }),
        buildMenuItemRow({ id: itemIds.flatWhite, name: "Flat White", priceCents: 1300 }),
      ];

      // Act
      const record = mapToOrderRecord(input, merchant, rows, orderId);

      // Assert
      expect(record.totalCents).toBe(2700);
      expect(record.status).toBe(OrderStatus.RECEIVED);
    });
  });

  describe("assertStatusTransition", () => {
    it("allows each forward step", () => {
      // Arrange
      const steps: ReadonlyArray<[OrderStatus, OrderStatus]> = [
        [OrderStatus.RECEIVED, OrderStatus.PREPARING],
        [OrderStatus.PREPARING, OrderStatus.READY],
        [OrderStatus.READY, OrderStatus.COMPLETED],
      ];

      // Act
      const run = () => steps.forEach(([from, to]) => assertStatusTransition(from, to));

      // Assert
      expect(run).not.toThrow();
    });

    it("rejects skipping a step", () => {
      // Arrange
      const from = OrderStatus.RECEIVED;

      // Act
      const run = () => assertStatusTransition(from, OrderStatus.READY);

      // Assert
      expect(run).toThrow(ConflictError);
    });

    it("rejects moving backwards", () => {
      // Arrange
      const from = OrderStatus.READY;

      // Act
      const run = () => assertStatusTransition(from, OrderStatus.PREPARING);

      // Assert
      expect(run).toThrow(ConflictError);
    });
  });
});
