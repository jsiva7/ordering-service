import type { MenuPort } from "@port/menu.port";
import { NotFoundError } from "@shared/utils";

import { mapToMenu, mapToMenuItem, mapToMenuItemV2, mapToMenuV2 } from "./menu.handler";
import type {
  Menu,
  MenuItem,
  MenuItemId,
  MenuItemV2,
  MenuV2,
  SetItemAvailabilityInput,
} from "./types";

export const getMenu =
  (port: MenuPort) =>
  async (): Promise<Menu> =>
    mapToMenu(await port.getActiveMenu());

export const getItem =
  (port: MenuPort) =>
  async (itemId: MenuItemId): Promise<MenuItem> => {
    const row = await port.findItem(itemId);
    if (!row) throw new NotFoundError({ menuItemId: itemId });

    return mapToMenuItem(row);
  };

export const setItemAvailability =
  (port: MenuPort) =>
  async (input: SetItemAvailabilityInput & { itemId: MenuItemId }): Promise<MenuItem> => {
    const existing = await port.findItem(input.itemId);
    if (!existing) throw new NotFoundError({ menuItemId: input.itemId });

    const row = await port.setItemAvailability(input.itemId, input.available);

    return mapToMenuItem(row);
  };

export const getMenuV2 =
  (port: MenuPort) =>
  async (): Promise<MenuV2> =>
    mapToMenuV2(await getMenu(port)());

export const getItemV2 =
  (port: MenuPort) =>
  async (itemId: MenuItemId): Promise<MenuItemV2> =>
    mapToMenuItemV2(await getItem(port)(itemId));

export const setItemAvailabilityV2 =
  (port: MenuPort) =>
  async (input: SetItemAvailabilityInput & { itemId: MenuItemId }): Promise<MenuItemV2> =>
    mapToMenuItemV2(await setItemAvailability(port)(input));

