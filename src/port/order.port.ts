import type {
  OrderId,
  OrderPlacedEvent,
  OrderRecord,
  OrderStatus,
  OrderSummaryRow,
} from "@domain/order/types";

export interface ListOrdersParams {
  status?: OrderStatus;
  limit: number;
  after?: { createdAt: Date; id: string };
}

export interface OrderPort {
  save: (record: OrderRecord) => Promise<void>;
  findById: (orderId: OrderId) => Promise<OrderRecord | null>;
  updateStatus: (orderId: OrderId, status: OrderStatus) => Promise<OrderRecord>;
  publishOrderPlaced: (event: OrderPlacedEvent) => Promise<void>;
  list: (params: ListOrdersParams) => Promise<OrderSummaryRow[]>;
}
