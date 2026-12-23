import { asc, eq, inArray } from "drizzle-orm";
import { db } from "../db/db";
import { productOptionValuesTable, productOptionsTable } from "../db/schema";

export type ProductOptionWithValues = {
  id: number;
  name: string;
  values: { id: number; value: string }[];
};

export type ProductOptionInput = {
  name: string;
  values: string[];
};

/** Loads options + values for a set of products, grouped by product id. */
export async function getProductOptionsMap(productIds: number[]) {
  const map = new Map<number, ProductOptionWithValues[]>();
  if (productIds.length === 0) return map;

  const options = await db
    .select()
    .from(productOptionsTable)
    .where(inArray(productOptionsTable.productId, productIds))
    .orderBy(asc(productOptionsTable.id));

  if (options.length === 0) return map;

  const values = await db
    .select()
    .from(productOptionValuesTable)
    .where(
      inArray(
        productOptionValuesTable.optionId,
        options.map((option) => option.id),
      ),
    )
    .orderBy(asc(productOptionValuesTable.id));

  const valuesByOption = new Map<number, { id: number; value: string }[]>();
  for (const row of values) {
    const list = valuesByOption.get(row.optionId) ?? [];
    list.push({ id: row.id, value: row.value });
    valuesByOption.set(row.optionId, list);
  }

  for (const option of options) {
    const list = map.get(option.productId) ?? [];
    list.push({
      id: option.id,
      name: option.name,
      values: valuesByOption.get(option.id) ?? [],
    });
    map.set(option.productId, list);
  }

  return map;
}

/** Returns products with their `options` array attached. */
export async function withProductOptions<T extends { id: number }>(products: T[]) {
  const map = await getProductOptionsMap(products.map((product) => product.id));
  return products.map((product) => ({
    ...product,
    options: map.get(product.id) ?? [],
  }));
}

/** Validates duplicate option names/values. Returns an error message or normalized options. */
export function validateProductOptions(options: ProductOptionInput[]) {
  const seenNames = new Set<string>();
  const normalized: ProductOptionInput[] = [];

  for (const option of options) {
    const name = option.name.trim();
    const nameKey = name.toLowerCase();
    if (seenNames.has(nameKey)) {
      return { error: `Duplicate option name: ${name}` } as const;
    }
    seenNames.add(nameKey);

    const seenValues = new Set<string>();
    const values: string[] = [];
    for (const rawValue of option.values) {
      const value = rawValue.trim();
      const valueKey = value.toLowerCase();
      if (seenValues.has(valueKey)) {
        return {
          error: `Duplicate value "${value}" in option "${name}"`,
        } as const;
      }
      seenValues.add(valueKey);
      values.push(value);
    }

    if (values.length === 0) {
      return { error: `Option "${name}" needs at least one value` } as const;
    }
    normalized.push({ name, values });
  }

  return { options: normalized } as const;
}

export async function insertProductOptions(productId: number, options: ProductOptionInput[]) {
  for (const option of options) {
    const [inserted] = await db
      .insert(productOptionsTable)
      .values({ productId, name: option.name })
      .returning();
    if (!inserted) throw new Error("Could not create product option");

    if (option.values.length > 0) {
      await db.insert(productOptionValuesTable).values(
        option.values.map((value) => ({ optionId: inserted.id, value })),
      );
    }
  }
}

export async function replaceProductOptions(productId: number, options: ProductOptionInput[]) {
  await db.delete(productOptionsTable).where(eq(productOptionsTable.productId, productId));
  await insertProductOptions(productId, options);
}
