import { z } from "zod";

// ── Branded IDs ──

export const MerchantIdSchema = z.uuid().brand<"MerchantId">();
export const CategoryIdSchema = z.uuid().brand<"CategoryId">();
export const MenuItemIdSchema = z.uuid().brand<"MenuItemId">();

// ── Nested / leaf schemas ──

export const MoneySchema = z.object({
  amount: z.number().int().nonnegative(),
  currency: z.string().length(3),
});

// ── Client input ──

export const MenuItemParamsSchema = z.object({
  id: MenuItemIdSchema,
});

export const SetItemAvailabilityInputSchema = z.object({
  available: z.boolean(),
});

// ── Response DTOs ──

export const MerchantSchema = z.object({
  id: MerchantIdSchema,
  name: z.string(),
});

export const MenuItemSchema = z.object({
  id: MenuItemIdSchema,
  categoryId: CategoryIdSchema,
  name: z.string(),
  description: z.string().nullable(),
  price: MoneySchema,
  available: z.boolean(),
});

export const MenuCategorySchema = z.object({
  id: CategoryIdSchema,
  name: z.string(),
  items: z.array(MenuItemSchema),
});

export const MenuSchema = z.object({
  merchant: MerchantSchema,
  categories: z.array(MenuCategorySchema),
});

// ── Response DTOs (v2) ──

export const MoneyV2Schema = z.object({
  minorUnits: z.number().int().nonnegative(),
  currency: z.string().length(3),
  display: z.string(),
});

export const MenuItemV2Schema = z.object({
  id: MenuItemIdSchema,
  categoryId: CategoryIdSchema,
  name: z.string(),
  description: z.string().nullable(),
  price: MoneyV2Schema,
  inStock: z.boolean(),
});

export const MenuCategoryV2Schema = z.object({
  id: CategoryIdSchema,
  name: z.string(),
  items: z.array(MenuItemV2Schema),
});

export const MenuV2Schema = z.object({
  merchant: MerchantSchema,
  categories: z.array(MenuCategoryV2Schema),
});

// ── Read-model rows ──

export const MenuItemRowSchema = z.object({
  id: MenuItemIdSchema,
  categoryId: CategoryIdSchema,
  name: z.string(),
  description: z.string().nullable(),
  priceCents: z.number().int(),
  currency: z.string(),
  isAvailable: z.boolean(),
});

export const MenuCategoryRowSchema = z.object({
  id: CategoryIdSchema,
  name: z.string(),
  items: z.array(MenuItemRowSchema),
});

export const ActiveMenuRowSchema = z.object({
  merchant: MerchantSchema,
  categories: z.array(MenuCategoryRowSchema),
});

// ── Inferred types ──

// Branded IDs
export type MerchantId = z.infer<typeof MerchantIdSchema>;
export type CategoryId = z.infer<typeof CategoryIdSchema>;
export type MenuItemId = z.infer<typeof MenuItemIdSchema>;

// Nested / leaf
export type Money = z.infer<typeof MoneySchema>;

// Client input
export type MenuItemParams = z.infer<typeof MenuItemParamsSchema>;
export type SetItemAvailabilityInput = z.infer<typeof SetItemAvailabilityInputSchema>;

// Response DTOs
export type Merchant = z.infer<typeof MerchantSchema>;
export type MenuItem = z.infer<typeof MenuItemSchema>;
export type MenuCategory = z.infer<typeof MenuCategorySchema>;
export type Menu = z.infer<typeof MenuSchema>;

// Response DTOs (v2)
export type MoneyV2 = z.infer<typeof MoneyV2Schema>;
export type MenuItemV2 = z.infer<typeof MenuItemV2Schema>;
export type MenuCategoryV2 = z.infer<typeof MenuCategoryV2Schema>;
export type MenuV2 = z.infer<typeof MenuV2Schema>;

// Read-model rows
export type MenuItemRow = z.infer<typeof MenuItemRowSchema>;
export type MenuCategoryRow = z.infer<typeof MenuCategoryRowSchema>;
export type ActiveMenuRow = z.infer<typeof ActiveMenuRowSchema>;
