import type { MenuItem as PrismaMenuItem } from "@prisma/client";
import type {
  ActiveMenuRow,
  CategoryId,
  Merchant,
  MerchantId,
  MenuItemId,
  MenuItemRow,
} from "@domain/menu/types";
import type { Database } from "@infra/database";
import type { MenuPort } from "@port/menu.port";
import { NotFoundError } from "@shared/utils";

export const MenuAdapter = (db: Database): MenuPort => ({
  currentMerchant: async (): Promise<Merchant> => {
    const merchant = await db.merchant.findFirst({ orderBy: { createdAt: "asc" } });
    if (!merchant) throw new NotFoundError({ merchant: "none provisioned" });

    return { id: merchant.id as MerchantId, name: merchant.name };
  },

  getActiveMenu: async (): Promise<ActiveMenuRow> => {
    const merchant = await db.merchant.findFirst({
      orderBy: { createdAt: "asc" },
      include: {
        categories: {
          orderBy: { sortOrder: "asc" },
          include: { menuItems: { orderBy: { name: "asc" } } },
        },
      },
    });
    if (!merchant) throw new NotFoundError({ merchant: "none provisioned" });

    return {
      merchant: { id: merchant.id as MerchantId, name: merchant.name },
      categories: merchant.categories.map((category) => ({
        id: category.id as CategoryId,
        name: category.name,
        items: category.menuItems.map(toMenuItemRow),
      })),
    };
  },

  findItem: async (itemId: MenuItemId): Promise<MenuItemRow | null> => {
    const row = await db.menuItem.findUnique({ where: { id: itemId } });
    return row ? toMenuItemRow(row) : null;
  },

  findItems: async (itemIds: MenuItemId[]): Promise<MenuItemRow[]> => {
    const rows = await db.menuItem.findMany({ where: { id: { in: itemIds } } });
    return rows.map(toMenuItemRow);
  },

  setItemAvailability: async (itemId: MenuItemId, available: boolean): Promise<MenuItemRow> => {
    const row = await db.menuItem.update({
      where: { id: itemId },
      data: { isAvailable: available },
    });
    return toMenuItemRow(row);
  },
});

const toMenuItemRow = (row: PrismaMenuItem): MenuItemRow => ({
  id: row.id as MenuItemId,
  categoryId: row.categoryId as CategoryId,
  name: row.name,
  description: row.description,
  priceCents: row.priceCents,
  currency: row.currency,
  isAvailable: row.isAvailable,
});
