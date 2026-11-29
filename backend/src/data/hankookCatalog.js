import "../../../hankook-city/menu-data.js";

const categories = globalThis.HANKOOK_MENU;
if (!categories) {
  throw new Error("Hankook menu data was not loaded.");
}

const dishes = Object.values(categories).flatMap((category) => category.dishes);
export const hankookMenuCatalog = new Map(
  dishes.map(({ id, name, price }) => [id, { name, price }])
);
export const legacyHankookDishIds = new Map(
  dishes.flatMap((dish) => (dish.legacyIds || []).map((legacyId) => [legacyId, dish.id]))
);
