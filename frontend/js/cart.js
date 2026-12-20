/*
 * Shopping cart, kept in localStorage until checkout (it is not a database table).
 * One line per variant: { variant_id, product_id, name, size, colour, price, quantity, stock }
 * Prices here are only for display: at checkout the SERVER takes the real prices from the database.
 */
const Cart = {
  items: function () {
    try {
      return JSON.parse(localStorage.getItem(Constants.CART_KEY)) || [];
    } catch (e) {
      return [];
    }
  },

  save: function (items) {
    localStorage.setItem(Constants.CART_KEY, JSON.stringify(items));
    Cart.updateBadge();
  },

  add: function (line) {
    const items = Cart.items();
    const existing = items.find(item => item.variant_id === line.variant_id);
    if (existing) {
      existing.quantity = Math.min(existing.quantity + line.quantity, line.stock);
    } else {
      items.push(line);
    }
    Cart.save(items);
  },

  setQuantity: function (variantId, quantity) {
    const items = Cart.items();
    const line = items.find(item => item.variant_id === variantId);
    if (line) line.quantity = Math.max(1, Math.min(quantity, line.stock));
    Cart.save(items);
  },

  remove: function (variantId) {
    Cart.save(Cart.items().filter(item => item.variant_id !== variantId));
  },

  clear: function () {
    Cart.save([]);
  },

  count: function () {
    return Cart.items().reduce((sum, item) => sum + item.quantity, 0);
  },

  /** Total in BAM */
  total: function () {
    return Cart.items().reduce((sum, item) => sum + item.quantity * Number(item.price), 0);
  },

  updateBadge: function () {
    const count = Cart.count();
    $("#cartBadge").text(count).toggleClass("d-none", count === 0);
  }
};
