/*
 * Checkout: shipping form (pre-filled from the profile) -> POST /orders.
 * Only variant ids and quantities are sent; the server takes the prices from the database.
 */
const CheckoutPage = {
  init: function () {
    if (Cart.items().length === 0) {
      toastr.info("Your cart is empty.");
      window.location.hash = "#shop";
      return;
    }
    CheckoutPage.renderSummary();

    // Pre-fill the address from the profile
    RestClient.get("auth/me", function (user) {
      if (!$("#coAddress").val()) $("#coAddress").val(user.address || "");
      if (!$("#coCity").val()) $("#coCity").val(user.city || "");
    });

    $("#checkout-form").off("submit").on("submit", function (e) {
      e.preventDefault();
      CheckoutPage.placeOrder(Utils.formData("#checkout-form"));
    });
  },

  renderSummary: function () {
    $("#checkout-lines").html(Cart.items().map(item => `
      <div class="d-flex justify-content-between small">
        <span>${Utils.escape(item.name)} (${item.size}, ${Utils.escape(item.colour)}) x${item.quantity}</span>
        <span>${Currency.format(item.price * item.quantity)}</span>
      </div>`).join(""));
    $("#checkout-total").html(Currency.format(Cart.total()) + Currency.original(Cart.total()));
  },

  placeOrder: function (form) {
    const order = {
      shipping_address: form.shipping_address,
      shipping_city: form.shipping_city,
      shipping_zip: form.shipping_zip,
      payment_method: form.payment_method,
      items: Cart.items().map(item => ({ variant_id: item.variant_id, quantity: item.quantity }))
    };
    $("#checkout-submit").prop("disabled", true);
    RestClient.post("orders", order, function (created) {
      Cart.clear();
      toastr.success("Order #" + created.id + " placed. Total: " + Currency.format(created.total_amount));
      $("#checkout-form")[0].reset();
      $("#checkout-submit").prop("disabled", false);
      window.location.hash = "#orders";
    }, function (message) {
      $("#checkout-submit").prop("disabled", false);
      toastr.error(message); // e.g. "Only 2 left of ..." when stock changed meanwhile
    });
  }
};
