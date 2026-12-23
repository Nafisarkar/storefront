import app from "../src/index.ts";
import { neon } from "@neondatabase/serverless";

const sql = neon(process.env.DATABASE_URL!);
const stamp = Date.now();
const emailA = `test-a-${stamp}@example.com`;
const emailB = `test-b-${stamp}@example.com`;
const password = "password123";
const cartToken = `test-cart-token-${stamp}`;
const cartToken2 = `test-cart-token-2-${stamp}`;

type OptionValue = { id: number; value: string };
type ProductOption = { id: number; name: string; values: OptionValue[] };
type Product = {
  id: number;
  name: string;
  priceCents: number;
  categoryId: number | null;
  image: string | null;
  description: string | null;
  options: ProductOption[];
};
type CartItem = {
  id: number;
  productId: number;
  name: string;
  quantity: number;
  selectedOptions: { optionName: string; value: string }[];
};
type Cart = { items: CartItem[]; itemCount: number; totalCents: number };

let passed = 0;
function check(name: string, condition: boolean, detail?: unknown) {
  if (!condition) {
    console.error(`FAIL: ${name}`, detail ?? "");
    throw new Error(`Test failed: ${name}`);
  }
  passed++;
  console.log(`ok - ${name}`);
}

async function signUp(email: string, name: string) {
  const res = await app.request("http://localhost:3000/api/auth/sign-up/email", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: "http://localhost:5173" },
    body: JSON.stringify({ email, password, name }),
  });
  if (!res.ok) throw new Error(`signup failed: ${res.status} ${await res.text()}`);
  const cookie = res.headers.get("set-cookie")?.split(";")[0];
  if (!cookie) throw new Error("no session cookie");
  return cookie;
}

function req(cookie?: string, token?: string) {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (cookie) headers.Cookie = cookie;
  if (token) headers["X-Cart-Token"] = token;
  return {
    get: (path: string) => app.request(`http://localhost:3000${path}`, { headers }),
    post: (path: string, body?: unknown) =>
      app.request(`http://localhost:3000${path}`, { method: "POST", headers, body: JSON.stringify(body ?? {}) }),
    put: (path: string, body: unknown) =>
      app.request(`http://localhost:3000${path}`, { method: "PUT", headers, body: JSON.stringify(body) }),
    patch: (path: string, body: unknown) =>
      app.request(`http://localhost:3000${path}`, { method: "PATCH", headers, body: JSON.stringify(body) }),
    delete: (path: string) => app.request(`http://localhost:3000${path}`, { method: "DELETE", headers }),
  };
}

try {
  // --- Setup users and stores ---
  const cookieA = await signUp(emailA, "Owner A");
  const cookieB = await signUp(emailB, "Owner B");
  const apiA = req(cookieA);
  const apiB = req(cookieB);
  const anon = req(undefined, cartToken);
  const anon2 = req(undefined, cartToken2);

  const slugA = `test-shop-a-${stamp}`;

  const unauthCreate = await anon.post("/api/store/register", { name: "Nope", slug: "nope-shop" });
  check("register requires auth", unauthCreate.status === 401);

  const createStore = await apiA.post("/api/store/register", { name: "Shop A", slug: slugA });
  check("create store", createStore.status === 201, await createStore.clone().text());
  const storeA = (await createStore.json()) as {
    id: number;
    name: string;
    slug: string;
    backgroundColor: string;
    accentColor: string;
  };
  check("store response has no ownerId", !("ownerId" in storeA));
  check(
    "store defaults to dark theme",
    storeA.backgroundColor === "#0a0a0a" && storeA.accentColor === "#ffffff",
  );

  // Theme settings
  const themeRes = await apiA.put(`/api/store/${storeA.id}/theme`, {
    backgroundColor: "#0B1F33",
    accentColor: "#38BDF8",
  });
  const themeBody = (await themeRes.json()) as { backgroundColor: string; accentColor: string };
  check(
    "owner updates store theme",
    themeRes.status === 200 &&
      themeBody.backgroundColor === "#0b1f33" &&
      themeBody.accentColor === "#38bdf8",
    themeBody,
  );
  const badTheme = await apiA.put(`/api/store/${storeA.id}/theme`, {
    backgroundColor: "black",
    accentColor: "#fff",
  });
  check("invalid theme color rejected", badTheme.status === 400);
  const foreignTheme = await apiB.put(`/api/store/${storeA.id}/theme`, {
    backgroundColor: "#ffffff",
    accentColor: "#000000",
  });
  check("B cannot update A theme", foreignTheme.status === 404);

  const listB = await apiB.get("/api/store");
  const storesB = (await listB.json()) as { id: number }[];
  check("B cannot see A's stores", listB.status === 200 && !storesB.some((s) => s.id === storeA.id));

  const foreignCatalog = await apiB.get(`/api/store/${storeA.id}/catalog`);
  check("B cannot read A catalog", foreignCatalog.status === 404);
  const foreignDelete = await apiB.delete(`/api/store/${storeA.id}`);
  check("B cannot delete A store", foreignDelete.status === 404);

  const catalog0 = await apiA.get(`/api/store/${storeA.id}/catalog`);
  const catalog0Body = (await catalog0.json()) as { categories: unknown[]; products: unknown[] };
  check("owner catalog loads", catalog0.status === 200 && catalog0Body.categories.length === 0 && catalog0Body.products.length === 0);

  // Categories
  const catRes = await apiA.post(`/api/store/${storeA.id}/categories`, { name: "Electronics" });
  check("add category", catRes.status === 201, await catRes.clone().text());
  const category = (await catRes.json()) as { id: number; name: string };
  const catDup = await apiA.post(`/api/store/${storeA.id}/categories`, { name: "Electronics" });
  check("duplicate category rejected", catDup.status === 409);
  const catEmpty = await apiA.post(`/api/store/${storeA.id}/categories`, { name: "   " });
  check("empty category rejected", catEmpty.status === 400);

  // Products with options
  const prodRes = await apiA.post(`/api/store/${storeA.id}/products`, {
    name: "Keyboard",
    description: "Mechanical keyboard",
    priceCents: 12999,
    image: "https://example.com/keyboard.png",
    categoryId: category.id,
    options: [
      { name: "Size", values: ["S", "M", "L"] },
      { name: "Color", values: ["Black", "White"] },
    ],
  });
  check("add product with options", prodRes.status === 201, await prodRes.clone().text());
  const product = (await prodRes.json()) as Product;
  check(
    "product options saved",
    product.categoryId === category.id &&
      product.options.length === 2 &&
      product.options[0]?.name === "Size" &&
      product.options[0]?.values.length === 3 &&
      product.options[1]?.name === "Color" &&
      product.options[1]?.values.length === 2,
    product.options,
  );

  const dupOption = await apiA.post(`/api/store/${storeA.id}/products`, {
    name: "Bad Options",
    priceCents: 100,
    options: [
      { name: "Size", values: ["S"] },
      { name: "size", values: ["M"] },
    ],
  });
  check("duplicate option name rejected", dupOption.status === 400);

  const dupValue = await apiA.post(`/api/store/${storeA.id}/products`, {
    name: "Bad Values",
    priceCents: 100,
    options: [{ name: "Color", values: ["Red", "red"] }],
  });
  check("duplicate option value rejected", dupValue.status === 400);

  const prod2Res = await apiA.post(`/api/store/${storeA.id}/products`, {
    name: "Mouse",
    description: "",
    priceCents: 4999,
    image: "",
    categoryId: null,
  });
  check("add uncategorized product", prod2Res.status === 201, await prod2Res.clone().text());
  const product2 = (await prod2Res.json()) as Product;
  check(
    "empty description/image normalized and options default empty",
    product2.categoryId === null && product2.description === null && product2.options.length === 0,
  );

  const badCatProduct = await apiA.post(`/api/store/${storeA.id}/products`, {
    name: "Bad",
    priceCents: 100,
    categoryId: 999999,
  });
  check("invalid category rejected", badCatProduct.status === 400);
  const badPrice = await apiA.post(`/api/store/${storeA.id}/products`, { name: "Bad", priceCents: -5 });
  check("negative price rejected", badPrice.status === 400);

  // Update product (new category, price, and replacement options)
  const cat2Res = await apiA.post(`/api/store/${storeA.id}/categories`, { name: "Accessories" });
  const category2 = (await cat2Res.json()) as { id: number };
  const updRes = await apiA.put(`/api/store/${storeA.id}/products/${product.id}`, {
    name: "Mechanical Keyboard",
    description: "Updated",
    priceCents: 13999,
    image: "",
    categoryId: category2.id,
    options: [
      { name: "Size", values: ["S", "M", "L"] },
      { name: "Color", values: ["Black", "White"] },
    ],
  });
  const updated = (await updRes.json()) as Product;
  check(
    "update product and options",
    updRes.status === 200 &&
      updated.name === "Mechanical Keyboard" &&
      updated.priceCents === 13999 &&
      updated.categoryId === category2.id &&
      updated.image === null &&
      updated.options.length === 2 &&
      updated.options[0]?.values.length === 3,
    updated,
  );

  const sizeOption = updated.options.find((o) => o.name === "Size")!;
  const colorOption = updated.options.find((o) => o.name === "Color")!;
  const sizeS = sizeOption.values[0]!;
  const colorBlack = colorOption.values[0]!;
  const colorWhite = colorOption.values[1]!;

  const updForeign = await apiB.put(`/api/store/${storeA.id}/products/${product.id}`, {
    name: "Hacked",
    priceCents: 1,
    categoryId: null,
  });
  check("B cannot update A product", updForeign.status === 404);

  // Public storefront catalog
  const publicRes = await anon.get(`/api/storefront/${slugA}`);
  const publicBody = (await publicRes.json()) as {
    store: { id: number; name: string; slug: string; backgroundColor: string; accentColor: string };
    categories: { id: number }[];
    products: Product[];
  };
  check(
    "public storefront loads catalog with options",
    publicRes.status === 200 &&
      publicBody.store.id === storeA.id &&
      publicBody.categories.length === 2 &&
      publicBody.products.length === 2 &&
      publicBody.products.find((p) => p.id === product.id)?.options.length === 2,
  );
  check(
    "public storefront exposes theme colors",
    publicBody.store.backgroundColor === "#0b1f33" && publicBody.store.accentColor === "#38bdf8",
    publicBody.store,
  );
  check("public storefront does not expose ownerId", !("ownerId" in publicBody.store));
  const publicMissing = await anon.get("/api/storefront/does-not-exist-xyz");
  check("unknown storefront 404", publicMissing.status === 404);

  // Product detail page endpoint
  const productPage = await anon.get(`/api/storefront/${slugA}/products/${product.id}`);
  const productPageBody = (await productPage.json()) as {
    store: { id: number };
    product: Product;
    category: { id: number; name: string } | null;
  };
  check(
    "public product page with options",
    productPage.status === 200 &&
      productPageBody.product.id === product.id &&
      productPageBody.product.options.length === 2 &&
      productPageBody.category?.name === "Accessories" &&
      !("ownerId" in productPageBody.store),
    productPageBody,
  );
  const missingProduct = await anon.get(`/api/storefront/${slugA}/products/999999`);
  check("unknown product 404", missingProduct.status === 404);

  const slugB = `test-shop-b-${stamp}`;
  const storeBRes = await apiB.post("/api/store/register", { name: "Shop B", slug: slugB });
  const storeB = (await storeBRes.json()) as { id: number };
  const productBRes = await apiB.post(`/api/store/${storeB.id}/products`, {
    name: "B Product",
    priceCents: 500,
    categoryId: null,
  });
  const productB = (await productBRes.json()) as { id: number };
  const crossStoreProduct = await anon.get(`/api/storefront/${slugA}/products/${productB.id}`);
  check("cannot view another store's product via wrong store", crossStoreProduct.status === 404);

  // Cart flow with options
  const cartEmpty = await anon.get(`/api/storefront/${slugA}/cart`);
  const emptyBody = (await cartEmpty.json()) as Cart;
  check("empty cart", cartEmpty.status === 200 && emptyBody.items.length === 0 && emptyBody.totalCents === 0);

  const noToken = await req().post(`/api/storefront/${slugA}/cart/items`, { productId: product.id });
  check("add to cart requires token", noToken.status === 400);

  const missingSelection = await anon.post(`/api/storefront/${slugA}/cart/items`, { productId: product.id });
  check("required option selection enforced", missingSelection.status === 400);

  const partialSelection = await anon.post(`/api/storefront/${slugA}/cart/items`, {
    productId: product.id,
    selections: [{ optionId: sizeOption.id, valueId: sizeS.id }],
  });
  check("all options must be selected", partialSelection.status === 400);

  const invalidSelection = await anon.post(`/api/storefront/${slugA}/cart/items`, {
    productId: product.id,
    selections: [
      { optionId: sizeOption.id, valueId: colorBlack.id },
      { optionId: colorOption.id, valueId: colorBlack.id },
    ],
  });
  check("value must belong to its option", invalidSelection.status === 400);

  const selectionsBlack = [
    { optionId: sizeOption.id, valueId: sizeS.id },
    { optionId: colorOption.id, valueId: colorBlack.id },
  ];
  const selectionsWhite = [
    { optionId: sizeOption.id, valueId: sizeS.id },
    { optionId: colorOption.id, valueId: colorWhite.id },
  ];

  const add1 = await anon.post(`/api/storefront/${slugA}/cart/items`, {
    productId: product.id,
    selections: selectionsBlack,
  });
  const add1Body = (await add1.json()) as Cart;
  check(
    "add optioned product to cart",
    add1.status === 200 &&
      add1Body.itemCount === 1 &&
      add1Body.totalCents === 13999 &&
      add1Body.items[0]?.quantity === 1 &&
      add1Body.items[0]?.selectedOptions.some((o) => o.optionName === "Size" && o.value === "S") &&
      add1Body.items[0]?.selectedOptions.some((o) => o.optionName === "Color" && o.value === "Black"),
    add1Body,
  );

  const add2 = await anon.post(`/api/storefront/${slugA}/cart/items`, {
    productId: product.id,
    quantity: 2,
    selections: selectionsBlack,
  });
  const add2Body = (await add2.json()) as Cart;
  check(
    "same product and options increments quantity",
    add2Body.itemCount === 3 && add2Body.totalCents === 13999 * 3 && add2Body.items.length === 1,
    add2Body,
  );

  const addWhite = await anon.post(`/api/storefront/${slugA}/cart/items`, {
    productId: product.id,
    selections: selectionsWhite,
  });
  const addWhiteBody = (await addWhite.json()) as Cart;
  check(
    "same product different options is a separate line",
    addWhiteBody.items.length === 2 && addWhiteBody.itemCount === 4 && addWhiteBody.totalCents === 13999 * 4,
    addWhiteBody,
  );

  const addOther = await anon.post(`/api/storefront/${slugA}/cart/items`, { productId: product2.id });
  const addOtherBody = (await addOther.json()) as Cart;
  const blackLine = addOtherBody.items.find(
    (item) => item.selectedOptions.some((o) => o.optionName === "Color" && o.value === "Black"),
  )!;
  const whiteLine = addOtherBody.items.find(
    (item) => item.selectedOptions.some((o) => o.optionName === "Color" && o.value === "White"),
  )!;
  const plainLine = addOtherBody.items.find((item) => item.productId === product2.id)!;
  check(
    "add second product",
    addOtherBody.items.length === 3 &&
      addOtherBody.itemCount === 5 &&
      addOtherBody.totalCents === 13999 * 4 + 4999,
    addOtherBody,
  );

  const foreignProduct = await anon.post(`/api/storefront/${slugA}/cart/items`, { productId: 999999 });
  check("cannot add non-existent product", foreignProduct.status === 404);

  const cartIsolated = await anon2.get(`/api/storefront/${slugA}/cart`);
  const isoBody = (await cartIsolated.json()) as Cart;
  check("carts isolated by token", isoBody.items.length === 0);

  const patchQty = await anon.patch(`/api/storefront/${slugA}/cart/items/${blackLine.id}`, { quantity: 5 });
  const patchBody = (await patchQty.json()) as Cart;
  check(
    "update cart line quantity",
    patchQty.status === 200 &&
      patchBody.items.find((item) => item.id === blackLine.id)?.quantity === 5 &&
      patchBody.itemCount === 7,
    patchBody,
  );

  const delItem = await anon.delete(`/api/storefront/${slugA}/cart/items/${plainLine.id}`);
  const delBody = (await delItem.json()) as Cart;
  check(
    "remove cart line",
    delItem.status === 200 && delBody.items.length === 2 && delBody.itemCount === 6,
  );
  check("white line still separate", whiteLine.quantity === 1 && blackLine.id !== whiteLine.id);

  const deleteProd2 = await apiA.delete(`/api/store/${storeA.id}/products/${product2.id}`);
  check("delete product", deleteProd2.status === 200);

  // Delete category sets product categoryId null, options remain
  const delCat = await apiA.delete(`/api/store/${storeA.id}/categories/${category2.id}`);
  check("delete category", delCat.status === 200);
  const catalogAfter = await apiA.get(`/api/store/${storeA.id}/catalog`);
  const afterBody = (await catalogAfter.json()) as { products: Product[] };
  const productAfter = afterBody.products.find((p) => p.id === product.id);
  check(
    "deleting category unassigns product and keeps options",
    productAfter?.categoryId === null && productAfter?.options.length === 2,
  );

  console.log(`\nAll ${passed} API tests passed.`);
} finally {
  await sql`delete from "user" where email in (${emailA}, ${emailB})`;
}
