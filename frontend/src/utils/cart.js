export function getCartItems(cart) {
  if (Array.isArray(cart)) return cart;

  const items = cart?.items || cart?.cart?.items;
  return Array.isArray(items) ? items : [];
}

export function getItemId(item) {
  return item?.dish_id ?? item?.id ?? item?.dish?.id ?? null;
}

export function getItemName(item) {
  const id = getItemId(item);

  return (
    item?.dish_name ||
    item?.name ||
    item?.dish?.name ||
    (id != null ? `Dish ${id}` : "Food item")
  );
}

export function getItemPrice(item) {
  return Number(
    item?.price ??
    item?.unit_price ??
    item?.dish?.price ??
    0
  );
}

export function getCartTotal(cart, items = getCartItems(cart)) {
  const total = cart?.total_amount ?? cart?.total;

  if (total != null) return Number(total);

  return items.reduce(
    (sum, item) =>
      sum + getItemPrice(item) * Number(item?.quantity || 1),
    0
  );
}

export function parseToolPayload(result) {
  if (!result) return {};

  if (typeof result === "string") {
    try {
      return JSON.parse(result);
    } catch {
      return { message: result };
    }
  }

  if (Array.isArray(result.content)) {
    for (const item of result.content) {
      const text = typeof item === "string" ? item : item?.text;

      if (typeof text !== "string") continue;

      try {
        return JSON.parse(text);
      } catch {
        continue;
      }
    }
  }

  return result;
}
