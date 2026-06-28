import type {
  ActiveMenuRow,
  Menu,
  MenuItem,
  MenuItemRow,
  MenuItemV2,
  MenuV2,
  Money,
} from "./types";

export const mapToMoney = (cents: number, currency: string): Money => ({
  amount: cents,
  currency,
});

export const mapToMenuItem = (row: MenuItemRow): MenuItem => ({
  id: row.id,
  categoryId: row.categoryId,
  name: row.name,
  description: row.description,
  price: mapToMoney(row.priceCents, row.currency),
  available: row.isAvailable,
});

export const mapToMenu = (row: ActiveMenuRow): Menu => ({
  merchant: row.merchant,
  categories: row.categories.map((category) => ({
    id: category.id,
    name: category.name,
    items: category.items.map(mapToMenuItem),
  })),
});

export const mapToMenuItemV2 = (item: MenuItem): MenuItemV2 => ({
  id: item.id,
  categoryId: item.categoryId,
  name: item.name,
  description: item.description,
  price: {
    minorUnits: item.price.amount,
    currency: item.price.currency,
    display: `${item.price.currency} ${(item.price.amount / 100).toFixed(2)}`,
  },
  inStock: item.available,
});

export const mapToMenuV2 = (menu: Menu): MenuV2 => ({
  merchant: menu.merchant,
  categories: menu.categories.map((category) => ({
    id: category.id,
    name: category.name,
    items: category.items.map(mapToMenuItemV2),
  })),
});
