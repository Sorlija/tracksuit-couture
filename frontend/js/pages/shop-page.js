/*
 * Shop page: products from the API, filtered and sorted in the browser.
 */
const ShopPage = {
  products: [],
  variants: [],
  selectedSize: null,
  preselectCategory: null, // set by the home page when a category tile is clicked

  init: function () {
    ShopPage.loadData();

    $("#shop-search, #shop-sort").off("input change").on("input change", ShopPage.render);
    $("#shop-categories").off("change").on("change", "input", ShopPage.render);
    $("input[name=fit]").off("change").on("change", ShopPage.render);
    $("#shop-sizes").off("click").on("click", "button", function () {
      const size = $(this).data("size");
      ShopPage.selectedSize = ShopPage.selectedSize === size ? null : size; // click again = off
      $("#shop-sizes button").removeClass("active");
      if (ShopPage.selectedSize) $(this).addClass("active");
      ShopPage.render();
    });
    $("#shop-grid").off("click").on("click", "a[data-id]", function (e) {
      e.preventDefault();
      ProductPage.open($(this).data("id"));
    });
  },

  loadData: function () {
    RestClient.get("categories", function (categories) {
      const checked = ShopPage.preselectCategory;
      $("#shop-categories").html(categories.map(category => `
        <div class="form-check">
          <input class="form-check-input" type="checkbox" value="${category.id}" id="cat${category.id}" ${String(category.id) === checked ? "checked" : ""}>
          <label class="form-check-label" for="cat${category.id}">${Utils.escape(category.name)}</label>
        </div>`).join(""));
      ShopPage.preselectCategory = null;
      ShopPage.render();
    });
    // Variants are needed for the "size in stock" filter
    RestClient.get("variants", function (variants) {
      ShopPage.variants = variants;
      ShopPage.render();
    });
    RestClient.get("products?active=1", function (products) {
      ShopPage.products = products;
      ShopPage.render();
    });
  },

  render: function () {
    const search = ($("#shop-search").val() || "").toLowerCase();
    const categories = $("#shop-categories input:checked").map((i, el) => el.value).get();
    const fit = $("input[name=fit]:checked").val();
    const size = ShopPage.selectedSize;

    let products = ShopPage.products.filter(product =>
      (product.name.toLowerCase().includes(search) || product.category_name.toLowerCase().includes(search)) &&
      (categories.length === 0 || categories.includes(String(product.category_id))) &&
      (!fit || product.fit === fit) &&
      (!size || ShopPage.variants.some(v => v.product_id === product.id && v.size === size && v.stock_quantity > 0))
    );

    const sort = $("#shop-sort").val();
    if (sort === "price-asc") products.sort((a, b) => a.price - b.price);
    if (sort === "price-desc") products.sort((a, b) => b.price - a.price);
    if (sort === "rating") products.sort((a, b) => Number(b.avg_rating || 0) - Number(a.avg_rating || 0));

    $("#shop-count").text(products.length + " product" + (products.length === 1 ? "" : "s"));
    $("#shop-grid").html(products.length === 0
      ? '<div class="col-12">' + Utils.empty("bi-search", "No tracksuits match your filters.") + "</div>"
      : products.map(product => '<div class="col-6 col-md-4">' + ShopPage.card(product) + "</div>").join(""));
  },

  /** One product card (also used on the home page). */
  card: function (product) {
    const rating = product.review_count > 0
      ? '<div class="small">' + Utils.stars(product.avg_rating) + ' <span class="text-secondary">(' + product.review_count + ")</span></div>"
      : "";
    return `
      <div class="card tc-card h-100"><a href="#product" data-id="${product.id}">
        ${Utils.productThumb(product)}
        <div class="card-body">
          <small class="text-secondary">${Utils.escape(product.category_name)}</small>
          <h6 class="mb-1">${Utils.escape(product.name)}</h6>
          ${rating}
          <span class="tc-price">${Currency.format(product.price)}</span>
        </div>
      </a></div>`;
  }
};
