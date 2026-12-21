/*
 * Cart page: lines from localStorage (js/cart.js), prices in the selected currency.
 */
const CartPage = {
  init: function () {
    CartPage.render();

    $("#cart-body").off("change click")
      .on("change", ".cart-qty", function () {
        Cart.setQuantity($(this).data("id"), parseInt($(this).val(), 10) || 1);
        CartPage.render();
      })
      .on("click", ".btn-remove", function () {
        Cart.remove($(this).data("id"));
        CartPage.render();
      })
      .on("click", "a[data-product]", function (e) {
        e.preventDefault();
        ProductPage.open($(this).data("product"));
      });
  },

  render: function () {
    const items = Cart.items();
    $("#cart-body").html(items.length === 0
      ? '<tr><td colspan="5">' + Utils.empty("bi-bag", 'Your cart is empty. <a href="#shop" class="link-dark">Go shopping</a>') + "</td></tr>"
      : items.map(item => `
        <tr>
          <td>
            <div class="d-flex align-items-center gap-3">
              ${Utils.productThumb({ id: item.product_id }, "sm")}
              <div><a href="#product" class="link-dark fw-semibold" data-product="${item.product_id}">${Utils.escape(item.name)}</a><br>
                <small class="text-secondary">${Utils.escape(item.colour)}</small></div>
            </div>
          </td>
          <td>${item.size}</td>
          <td><input type="number" class="form-control form-control-sm cart-qty" style="width:70px" min="1" max="${item.stock}"
                     value="${item.quantity}" data-id="${item.variant_id}" aria-label="Quantity"></td>
          <td class="text-end">${Currency.format(item.price * item.quantity)}</td>
          <td class="text-end"><button class="btn btn-sm btn-link text-danger btn-remove" data-id="${item.variant_id}" aria-label="Remove"><i class="bi bi-trash"></i></button></td>
        </tr>`).join(""));

    const total = Cart.total();
    $("#cart-subtotal, #cart-total").text(Currency.format(total));
    $("#cart-total-bam").html(Currency.original(total));
    $("#cart-checkout").toggleClass("disabled", items.length === 0);
  }
};
