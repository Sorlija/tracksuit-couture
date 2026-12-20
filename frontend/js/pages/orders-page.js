/*
 * My orders: the backend returns ONLY the logged-in user's orders (GET /orders).
 * Customers can open an order and cancel it while it is still processing.
 */
const OrdersPage = {
  init: function () {
    OrdersPage.load();
    $("#orders-body").off("click").on("click", ".btn-view", function () {
      OrdersPage.openOrder($(this).data("id"));
    });
  },

  load: function () {
    RestClient.get("orders", function (orders) {
      $("#orders-body").html(orders.length === 0
        ? '<tr><td colspan="6">' + Utils.empty("bi-receipt", 'No orders yet. <a href="#shop" class="link-dark">Start shopping</a>') + "</td></tr>"
        : orders.map(order => `
          <tr>
            <td>#${order.id}</td>
            <td>${Utils.formatDate(order.created_at)}</td>
            <td>${order.item_count}</td>
            <td>${Utils.statusBadge(order.status)}</td>
            <td class="text-end">${Currency.format(order.total_amount)}</td>
            <td class="text-end"><button class="btn btn-sm btn-outline-dark btn-view" data-id="${order.id}"><i class="bi bi-eye"></i> View</button></td>
          </tr>`).join(""));
    });
  },

  openOrder: function (id) {
    RestClient.get("orders/" + id, function (order) {
      $("#my-order-number").text("#" + order.id);
      $("#my-order-status").html(Utils.statusBadge(order.status));
      $("#my-order-info").text(Utils.formatDate(order.created_at) + " · " + order.shipping_address + ", " + order.shipping_city
        + (order.shipping_zip ? " " + order.shipping_zip : "") + " · " + Utils.label(order.payment_method));
      $("#my-order-items").html(order.items.map(item => `
        <tr><td>${Utils.escape(item.product_name)}</td><td>${item.size}</td><td>${Utils.escape(item.colour)}</td>
            <td>${item.quantity}</td><td class="text-end">${Currency.format(item.line_total)}</td></tr>`).join(""));
      $("#my-order-total").html("Total: " + Currency.format(order.total_amount) + Currency.original(order.total_amount));

      $("#my-order-cancel").toggleClass("d-none", order.status !== "processing").off("click").on("click", function () {
        Utils.hideModal("#my-order-modal"); // one dialog at a time
        Utils.confirm("Cancel order #" + order.id + "? The items go back into stock.", function () {
          RestClient.put("orders/" + order.id, { status: "cancelled" }, function () {
            toastr.success("Order #" + order.id + " cancelled.");
            OrdersPage.load();
          });
        });
      });
      Utils.showModal("#my-order-modal");
    });
  }
};
