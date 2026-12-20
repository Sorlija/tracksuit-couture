/*
 * Product page: product, its variants (colour + size + stock) and reviews.
 * spapp URLs cannot carry an id (#product/3 does not work), so the selected product id
 * is saved in localStorage before opening the page (same idea as the course example).
 */
const ProductPage = {
  productId: null,
  product: null,
  variants: [],
  colour: null,
  variant: null,

  /** Called from the shop/home cards. */
  open: function (id) {
    localStorage.setItem(Constants.SELECTED_PRODUCT_KEY, id);
    if (window.location.hash === "#product") {
      ProductPage.init();      // already on the page: just reload it
    } else {
      window.location.hash = "#product";
    }
  },

  init: function () {
    ProductPage.productId = localStorage.getItem(Constants.SELECTED_PRODUCT_KEY);
    if (!ProductPage.productId) {
      window.location.hash = "#shop";
      return;
    }
    ProductPage.loadProduct();
    ProductPage.loadReviews();

    $("#product-colours").off("click").on("click", ".tc-swatch", function () {
      ProductPage.colour = $(this).data("colour");
      ProductPage.variant = null;
      ProductPage.renderVariants();
    });
    $("#product-sizes").off("click").on("click", ".tc-size", function () {
      ProductPage.variant = ProductPage.variants.find(v => v.id === $(this).data("id"));
      ProductPage.renderVariants();
    });
    $("#product-add").off("click").on("click", ProductPage.addToCart);
    $("#review-form").off("submit").on("submit", function (e) {
      e.preventDefault();
      ProductPage.saveReview(Utils.formData("#review-form"));
    });
    $("#review-list").off("click").on("click", ".btn-delete-review", function () {
      ProductPage.deleteReview($(this).data("id"));
    });
  },

  loadProduct: function () {
    RestClient.get("products/" + ProductPage.productId, function (product) {
      ProductPage.product = product;
      $("#product-crumb, #product-name").text(product.name);
      $("#product-description").text(product.description || "");
      $("#product-image").html(Utils.productThumb(product, "lg rounded-4"));
      $("#product-price").text(Currency.format(product.price));
      $("#product-price-bam").html(Currency.original(product.price));
      RestClient.get("categories/" + product.category_id, function (category) {
        $("#product-category").text(category.name);
      });
    }, function (message) {
      toastr.error(message);
      window.location.hash = "#shop";
    });

    RestClient.get("products/" + ProductPage.productId + "/variants", function (variants) {
      ProductPage.variants = variants;
      // Start with the first colour that is in stock
      const firstInStock = variants.find(v => v.stock_quantity > 0) || variants[0];
      ProductPage.colour = firstInStock ? firstInStock.colour : null;
      ProductPage.variant = null;
      ProductPage.renderVariants();
    });
  },

  renderVariants: function () {
    const colours = [...new Set(ProductPage.variants.map(v => v.colour))];
    const swatch = { Black: "#111", Navy: "#1d2a4d", Burgundy: "#6b2230", Cream: "#efe6d2", Grey: "#8a8a90", Olive: "#5d6138", Red: "#b3261e", White: "#fff" };
    $("#product-colour-name").text(ProductPage.colour || "-");
    $("#product-colours").html(colours.map(colour => `
      <span class="tc-swatch ${colour === ProductPage.colour ? "active" : ""}" data-colour="${Utils.escape(colour)}"
            title="${Utils.escape(colour)}" style="background:${swatch[colour] || "#ccc"}"></span>`).join(""));

    const sizes = ProductPage.variants.filter(v => v.colour === ProductPage.colour);
    $("#product-sizes").html(sizes.length === 0 ? '<span class="text-secondary">No sizes available.</span>' : sizes.map(v => `
      <button type="button" class="btn btn-outline-dark tc-size ${ProductPage.variant && ProductPage.variant.id === v.id ? "active" : ""}"
              data-id="${v.id}" ${v.stock_quantity > 0 ? "" : "disabled"}>${v.size}</button>`).join(""));

    const v = ProductPage.variant;
    if (!v) {
      $("#product-stock").attr("class", "small mb-4 text-secondary").text("Pick a size.");
    } else {
      $("#product-stock").attr("class", "small mb-4 text-success").html('<i class="bi bi-check-circle"></i> In stock (' + v.stock_quantity + " left in " + v.size + ")");
      $("#product-qty").attr("max", v.stock_quantity);
    }
    $("#product-add").prop("disabled", !v);
  },

  addToCart: function () {
    const v = ProductPage.variant;
    const quantity = parseInt($("#product-qty").val(), 10);
    if (!v || !(quantity >= 1)) {
      toastr.warning("Pick a size and a quantity of at least 1.");
      return;
    }
    if (quantity > v.stock_quantity) {
      toastr.warning("Only " + v.stock_quantity + " left in this size.");
      return;
    }
    Cart.add({
      variant_id: v.id, product_id: ProductPage.product.id, name: ProductPage.product.name,
      size: v.size, colour: v.colour, price: ProductPage.product.price, quantity: quantity, stock: v.stock_quantity
    });
    toastr.success(ProductPage.product.name + " (" + v.size + ", " + v.colour + ") added to your cart.");
  },

  loadReviews: function () {
    const user = Auth.getUser();
    RestClient.get("products/" + ProductPage.productId + "/reviews", function (reviews) {
      const average = reviews.length ? reviews.reduce((sum, r) => sum + Number(r.rating), 0) / reviews.length : 0;
      $("#product-rating").html(reviews.length
        ? Utils.stars(average) + ' <span class="text-secondary ms-1">' + average.toFixed(1) + " (" + reviews.length + " review" + (reviews.length === 1 ? "" : "s") + ")</span>"
        : '<span class="text-secondary">No reviews yet</span>');

      $("#review-list").html(reviews.length === 0 ? '<p class="text-secondary">Be the first to review this tracksuit.</p>' : reviews.map(r => {
        const canDelete = user && (user.role === Constants.ADMIN_ROLE || user.id === r.user_id);
        return `
          <div class="card border-0 p-3 mb-3">
            <div class="d-flex justify-content-between">
              <strong>${Utils.escape(r.first_name)} ${Utils.escape(r.last_initial)}.</strong>
              <span>
                <small class="text-secondary">${Utils.formatDate(r.created_at)}</small>
                ${canDelete ? `<button class="btn btn-sm btn-link text-danger btn-delete-review" data-id="${r.id}" title="Delete review"><i class="bi bi-trash"></i></button>` : ""}
              </span>
            </div>
            <div class="small">${Utils.stars(r.rating)}</div>
            <p class="mb-0 mt-1">${Utils.escape(r.comment || "")}</p>
          </div>`;
      }).join(""));

      // If I already reviewed this product, the form edits my review (one review per user per product)
      const mine = user ? reviews.find(r => r.user_id === user.id) : null;
      $("#review-form")[0].reset();
      $("#review-form [name=id]").val(mine ? mine.id : "");
      if (mine) Utils.fillForm("#review-form", { rating: mine.rating, comment: mine.comment });
      $("#review-form-title").text(mine ? "Edit your review" : "Write a review");
    });
  },

  saveReview: function (review) {
    const done = function () {
      toastr.success("Review saved.");
      ProductPage.loadReviews();
    };
    const data = { rating: Number(review.rating), comment: review.comment };
    if (review.id) {
      RestClient.put("reviews/" + review.id, data, done);
    } else {
      data.product_id = Number(ProductPage.productId);
      RestClient.post("reviews", data, done);
    }
  },

  deleteReview: function (id) {
    Utils.confirm("Delete this review?", function () {
      RestClient.delete("reviews/" + id, function () {
        toastr.success("Review deleted.");
        ProductPage.loadReviews();
      });
    });
  }
};
