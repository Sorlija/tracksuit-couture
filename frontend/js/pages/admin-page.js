/*
 * Admin dashboard: stats + full CRUD for products, variants, categories, orders (with their
 * items), users and reviews. Every change is an AJAX call to an admin-only API route.
 */
const AdminPage = {
  products: [],
  variants: [],
  categories: [],
  orders: [],
  users: [],
  reviews: [],
  orderId: null, // order open in the order modal

  init: function () {
    AdminPage.loadAll();
    AdminPage.bindEvents();
  },

  loadAll: function () {
    AdminPage.loadCategories();
    AdminPage.loadProducts();
    AdminPage.loadVariants();
    AdminPage.loadOrders();
    AdminPage.loadUsers();
    AdminPage.loadReviews();
  },

  bindEvents: function () {
    // "Add" buttons
    $("#add-product").off("click").on("click", () => AdminPage.openProduct(null));
    $("#add-variant").off("click").on("click", () => AdminPage.openVariant(null));
    $("#add-category").off("click").on("click", () => AdminPage.openCategory(null));
    $("#add-user").off("click").on("click", () => AdminPage.openUser(null));

    // Forms
    AdminPage.onSubmit("#product-form", AdminPage.saveProduct);
    AdminPage.onSubmit("#variant-form", AdminPage.saveVariant);
    AdminPage.onSubmit("#category-form", AdminPage.saveCategory);
    AdminPage.onSubmit("#user-form", AdminPage.saveUser);

    // Edit / delete buttons inside the tables (created later -> delegated events)
    $("#admin-products").off("click")
      .on("click", ".btn-edit", function () { AdminPage.openProduct($(this).data("id")); })
      .on("click", ".btn-delete", function () { AdminPage.remove("products", $(this).data("id"), "this product", AdminPage.loadProducts); });
    $("#admin-variants").off("click")
      .on("click", ".btn-edit", function () { AdminPage.openVariant($(this).data("id")); })
      .on("click", ".btn-delete", function () { AdminPage.remove("variants", $(this).data("id"), "this variant", AdminPage.loadVariants); });
    $("#admin-categories").off("click")
      .on("click", ".btn-edit", function () { AdminPage.openCategory($(this).data("id")); })
      .on("click", ".btn-delete", function () { AdminPage.remove("categories", $(this).data("id"), "this category", AdminPage.loadCategories); });
    $("#admin-users").off("click")
      .on("click", ".btn-edit", function () { AdminPage.openUser($(this).data("id")); })
      .on("click", ".btn-delete", function () { AdminPage.remove("users", $(this).data("id"), "this user", AdminPage.loadUsers); });
    $("#admin-reviews").off("click")
      .on("click", ".btn-delete", function () { AdminPage.remove("reviews", $(this).data("id"), "this review", AdminPage.loadReviews); });
    $("#admin-orders").off("click")
      .on("click", ".btn-edit", function () { AdminPage.openOrder($(this).data("id")); })
      .on("click", ".btn-delete", function () { AdminPage.remove("orders", $(this).data("id"), "this order (stock is put back if it was not delivered)", AdminPage.afterOrderChange); });

    $("#variant-filter").off("change").on("change", AdminPage.renderVariants);
    $("#order-filter").off("change").on("change", AdminPage.renderOrders);

    // Order modal: status + order items
    $("#om-save-status").off("click").on("click", AdminPage.saveOrderStatus);
    $("#om-add-item").off("click").on("click", AdminPage.addOrderItem);
    $("#om-items").off("change click")
      .on("change", ".om-qty", function () { AdminPage.updateOrderItem($(this).data("id"), parseInt($(this).val(), 10)); })
      .on("click", ".btn-remove-item", function () { AdminPage.removeOrderItem($(this).data("id")); });
  },

  onSubmit: function (form, handler) {
    $(form).off("submit").on("submit", function (e) {
      e.preventDefault();
      handler(Utils.formData(form));
    });
  },

  /** POST for new items (no id), PUT for existing ones. */
  save: function (resource, id, data, modal, label, reload) {
    const done = function () {
      Utils.hideModal(modal);
      toastr.success(label + (id ? " saved." : " added."));
      reload();
    };
    if (id) {
      RestClient.put(resource + "/" + id, data, done);
    } else {
      RestClient.post(resource, data, done);
    }
  },

  remove: function (resource, id, what, reload) {
    Utils.confirm("Delete " + what + "?", function () {
      RestClient.delete(resource + "/" + id, function () {
        toastr.success("Deleted.");
        reload();
      });
    });
  },

  actions: function (id, canEdit = true, canDelete = true) {
    return (canEdit ? `<button class="btn btn-sm btn-outline-dark btn-edit" data-id="${id}" title="Edit"><i class="bi bi-pencil"></i></button> ` : "")
      + (canDelete ? `<button class="btn btn-sm btn-outline-danger btn-delete" data-id="${id}" title="Delete"><i class="bi bi-trash"></i></button>` : "");
  },

  renderStats: function () {
    const revenue = AdminPage.orders.filter(o => o.status !== "cancelled").reduce((sum, o) => sum + Number(o.total_amount), 0);
    $("#stat-revenue").text(Currency.format(revenue));
    $("#stat-processing").text(AdminPage.orders.filter(o => o.status === "processing").length);
    $("#stat-customers").text(AdminPage.users.filter(u => u.role === Constants.CUSTOMER_ROLE).length);
    $("#stat-lowstock").text(AdminPage.variants.filter(v => v.stock_quantity <= 3).length);
  },

  // ---------- Products ----------
  loadProducts: function () {
    RestClient.get("products", function (products) {
      AdminPage.products = products;
      $("#admin-products").html(products.map(p => `
        <tr><td>${p.id}</td><td>${Utils.escape(p.name)}</td><td>${Utils.escape(p.category_name)}</td><td>${p.fit}</td>
            <td>${p.price}</td><td>${Number(p.is_active) === 1 ? '<i class="bi bi-check-circle text-success"></i>' : '<i class="bi bi-x-circle text-secondary"></i>'}</td>
            <td class="text-end">${AdminPage.actions(p.id)}</td></tr>`).join(""));
      // Product lists in the variant form and filter
      const options = products.map(p => `<option value="${p.id}">${Utils.escape(p.name)}</option>`).join("");
      const filter = $("#variant-filter").val();
      $("#vmProduct").html(options);
      $("#variant-filter").html('<option value="">All products</option>' + options).val(filter || "");
      AdminPage.renderVariants();
    });
  },

  openProduct: function (id) {
    $("#product-form")[0].reset();
    $("#product-form [name=id]").val("");
    if (id) {
      const p = AdminPage.products.find(x => x.id === id);
      Utils.fillForm("#product-form", { id: p.id, name: p.name, category_id: p.category_id, fit: p.fit, price: p.price, image_url: p.image_url, description: p.description, is_active: p.is_active });
    }
    $("#product-modal-title").text(id ? "Edit product" : "Add product");
    Utils.showModal("#product-modal");
  },

  saveProduct: function (form) {
    const data = {
      name: form.name, category_id: Number(form.category_id), fit: form.fit, price: Number(form.price),
      image_url: form.image_url, description: form.description, is_active: form.is_active === "on"
    };
    AdminPage.save("products", form.id, data, "#product-modal", "Product", function () {
      AdminPage.loadProducts();
      AdminPage.loadCategories(); // product counts
    });
  },

  // ---------- Variants ----------
  loadVariants: function () {
    RestClient.get("variants", function (variants) {
      AdminPage.variants = variants;
      AdminPage.renderVariants();
      AdminPage.renderStats();
    });
  },

  productName: function (productId) {
    const p = AdminPage.products.find(x => x.id === productId);
    return p ? p.name : "#" + productId;
  },

  renderVariants: function () {
    const productId = $("#variant-filter").val();
    const variants = AdminPage.variants.filter(v => !productId || String(v.product_id) === productId);
    $("#admin-variants").html(variants.map(v => `
      <tr><td>${Utils.escape(v.sku)}</td><td>${Utils.escape(AdminPage.productName(v.product_id))}</td><td>${v.size}</td><td>${Utils.escape(v.colour)}</td>
          <td class="${v.stock_quantity <= 3 ? "text-danger fw-bold" : ""}">${v.stock_quantity}</td>
          <td class="text-end">${AdminPage.actions(v.id)}</td></tr>`).join(""));
    // Variant list for "add item" in the order modal
    $("#om-variant").html(AdminPage.variants.map(v =>
      `<option value="${v.id}">${Utils.escape(AdminPage.productName(v.product_id))} - ${v.size} / ${Utils.escape(v.colour)} (${v.stock_quantity} in stock)</option>`).join(""));
  },

  openVariant: function (id) {
    $("#variant-form")[0].reset();
    $("#variant-form [name=id]").val("");
    if (id) {
      const v = AdminPage.variants.find(x => x.id === id);
      Utils.fillForm("#variant-form", { id: v.id, product_id: v.product_id, size: v.size, colour: v.colour, stock_quantity: v.stock_quantity, sku: v.sku });
    } else if ($("#variant-filter").val()) {
      $("#vmProduct").val($("#variant-filter").val());
    }
    $("#variant-modal-title").text(id ? "Edit variant" : "Add variant");
    Utils.showModal("#variant-modal");
  },

  saveVariant: function (form) {
    const data = { product_id: Number(form.product_id), size: form.size, colour: form.colour, stock_quantity: Number(form.stock_quantity) };
    if (form.sku) data.sku = form.sku;
    AdminPage.save("variants", form.id, data, "#variant-modal", "Variant", AdminPage.loadVariants);
  },

  // ---------- Categories ----------
  loadCategories: function () {
    RestClient.get("categories", function (categories) {
      AdminPage.categories = categories;
      $("#admin-categories").html(categories.map(c => `
        <tr><td>${c.id}</td><td>${Utils.escape(c.name)}</td><td>${Utils.escape(c.description || "")}</td><td>${c.product_count}</td>
            <td class="text-end">${AdminPage.actions(c.id)}</td></tr>`).join(""));
      $("#pmCategory").html(categories.map(c => `<option value="${c.id}">${Utils.escape(c.name)}</option>`).join(""));
    });
  },

  openCategory: function (id) {
    $("#category-form")[0].reset();
    $("#category-form [name=id]").val("");
    if (id) {
      const c = AdminPage.categories.find(x => x.id === id);
      Utils.fillForm("#category-form", { id: c.id, name: c.name, description: c.description });
    }
    $("#category-modal-title").text(id ? "Edit category" : "Add category");
    Utils.showModal("#category-modal");
  },

  saveCategory: function (form) {
    AdminPage.save("categories", form.id, { name: form.name, description: form.description }, "#category-modal", "Category", AdminPage.loadCategories);
  },

  // ---------- Orders (+ order items) ----------
  loadOrders: function () {
    RestClient.get("orders", function (orders) {
      AdminPage.orders = orders;
      AdminPage.renderOrders();
      AdminPage.renderStats();
    });
  },

  renderOrders: function () {
    const status = $("#order-filter").val();
    const orders = AdminPage.orders.filter(o => !status || o.status === status);
    $("#admin-orders").html(orders.length === 0 ? '<tr><td colspan="7" class="text-center text-secondary py-4">No orders.</td></tr>' : orders.map(o => `
      <tr><td>#${o.id}</td><td>${Utils.escape(o.customer_email)}</td><td>${Utils.formatDate(o.created_at)}</td><td>${o.item_count}</td>
          <td>${o.total_amount}</td><td>${Utils.statusBadge(o.status)}</td>
          <td class="text-end">${AdminPage.actions(o.id)}</td></tr>`).join(""));
  },

  /** Reload the list, stats and variant stock after anything that changes an order. */
  afterOrderChange: function () {
    AdminPage.loadOrders();
    AdminPage.loadVariants();
  },

  openOrder: function (id) {
    AdminPage.orderId = id;
    AdminPage.renderOrderModal(function () {
      Utils.showModal("#order-modal");
    });
  },

  renderOrderModal: function (onDone) {
    RestClient.get("orders/" + AdminPage.orderId, function (order) {
      const editable = order.status === "processing";
      $("#om-number").html("#" + order.id + " " + Utils.statusBadge(order.status));
      const customer = AdminPage.users.find(u => u.id === order.user_id);
      $("#om-info").text((customer ? customer.email : "user #" + order.user_id) + " · " + Utils.formatDate(order.created_at)
        + " · " + order.shipping_address + ", " + order.shipping_city + " · " + Utils.label(order.payment_method));
      $("#om-status").val(order.status);
      $("#om-items").html(order.items.map(item => `
        <tr><td>${Utils.escape(item.product_name)}</td><td>${item.size} / ${Utils.escape(item.colour)}</td>
            <td><input type="number" class="form-control form-control-sm om-qty" min="1" value="${item.quantity}" data-id="${item.id}" ${editable ? "" : "disabled"} aria-label="Quantity"></td>
            <td class="text-end">${item.line_total}</td>
            <td class="text-end">${editable ? `<button class="btn btn-sm btn-link text-danger btn-remove-item" data-id="${item.id}" title="Remove item"><i class="bi bi-x-lg"></i></button>` : ""}</td></tr>`).join(""));
      $("#om-add-row").toggleClass("d-none", !editable);
      $("#om-total").text("Total: " + order.total_amount + " BAM");
      if (onDone) onDone();
    });
  },

  saveOrderStatus: function () {
    RestClient.put("orders/" + AdminPage.orderId, { status: $("#om-status").val() }, function () {
      toastr.success("Status updated.");
      AdminPage.renderOrderModal();
      AdminPage.afterOrderChange();
    }, function (message) {
      toastr.error(message); // e.g. "An order that is processing cannot be changed to delivered."
      AdminPage.renderOrderModal();
    });
  },

  addOrderItem: function () {
    const data = { order_id: AdminPage.orderId, variant_id: Number($("#om-variant").val()), quantity: parseInt($("#om-qty").val(), 10) };
    RestClient.post("order-items", data, function () {
      toastr.success("Item added.");
      AdminPage.renderOrderModal();
      AdminPage.afterOrderChange();
    });
  },

  updateOrderItem: function (id, quantity) {
    RestClient.put("order-items/" + id, { quantity: quantity }, function () {
      toastr.success("Quantity updated.");
      AdminPage.renderOrderModal();
      AdminPage.afterOrderChange();
    }, function (message) {
      toastr.error(message);
      AdminPage.renderOrderModal();
    });
  },

  removeOrderItem: function (id) {
    RestClient.delete("order-items/" + id, function () {
      toastr.success("Item removed.");
      AdminPage.renderOrderModal();
      AdminPage.afterOrderChange();
    });
  },

  // ---------- Users ----------
  loadUsers: function () {
    RestClient.get("users", function (users) {
      AdminPage.users = users;
      const me = Auth.getUser();
      $("#admin-users").html(users.map(u => `
        <tr><td>${u.id}</td><td>${Utils.escape(u.first_name)} ${Utils.escape(u.last_name)}</td><td>${Utils.escape(u.email)}</td>
            <td><span class="badge ${u.role === Constants.ADMIN_ROLE ? "text-bg-dark" : "text-bg-secondary"}">${u.role}</span></td>
            <td>${Utils.escape(u.city || "")}</td><td>${Utils.formatDate(u.created_at)}</td>
            <td class="text-end">${AdminPage.actions(u.id, true, u.id !== me.id)}</td></tr>`).join(""));
      AdminPage.renderStats();
    });
  },

  openUser: function (id) {
    $("#user-form")[0].reset();
    $("#user-form [name=id]").val("");
    if (id) {
      const u = AdminPage.users.find(x => x.id === id);
      Utils.fillForm("#user-form", { id: u.id, first_name: u.first_name, last_name: u.last_name, email: u.email, role: u.role, city: u.city, phone: u.phone });
    }
    $("#umPassword").prop("required", !id);
    $("#umPasswordHelp").text(id ? "Leave empty to keep the current password." : "At least 8 characters.");
    $("#user-modal-title").text(id ? "Edit user" : "Add user");
    Utils.showModal("#user-modal");
  },

  saveUser: function (form) {
    const data = { first_name: form.first_name, last_name: form.last_name, email: form.email, role: form.role, city: form.city, phone: form.phone };
    if (form.password) data.password = form.password;
    AdminPage.save("users", form.id, data, "#user-modal", "User", AdminPage.loadUsers);
  },

  // ---------- Reviews ----------
  loadReviews: function () {
    RestClient.get("reviews", function (reviews) {
      AdminPage.reviews = reviews;
      $("#admin-reviews").html(reviews.map(r => `
        <tr><td>${r.id}</td><td>${Utils.escape(r.product_name)}</td><td>${Utils.escape(r.user_email)}</td><td>${Utils.stars(r.rating)}</td>
            <td class="text-wrap" style="min-width:200px">${Utils.escape(r.comment || "")}</td><td>${Utils.formatDate(r.created_at)}</td>
            <td class="text-end">${AdminPage.actions(r.id, false, true)}</td></tr>`).join(""));
    });
  }
};
