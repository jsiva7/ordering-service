import type { ActiveMenuRow, Merchant, MenuItemId, MenuItemRow } from "@domain/menu/types";

export interface MenuPort {
  currentMerchant: () => Promise<Merchant>;
  getActiveMenu: () => Promise<ActiveMenuRow>;
  findItem: (itemId: MenuItemId) => Promise<MenuItemRow | null>;
  findItems: (itemIds: MenuItemId[]) => Promise<MenuItemRow[]>;
  setItemAvailability: (itemId: MenuItemId, available: boolean) => Promise<MenuItemRow>;
}
