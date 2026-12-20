/*
 * Home page: personalised greeting, categories and featured products, all from the API.
 */
const HomePage = {
  init: function () {
    const user = Auth.getUser();
    $("#home-greeting").text(user ? "Welcome back, " + user.first_name + "!" : "");

    HomePage.loadCategories();
    HomePage.loadFeatured();

    // Clicking a category opens the shop filtered by that category
    $("#home-categories").off("click").on("click", "a[data-id]", function (e) {
      e.preventDefault();
      ShopPage.preselectCategory = String($(this).data("id"));
      window.location.hash = "#shop";
    });
    $("#home-featured").off("click").on("click", "a[data-id]", function (e) {
      e.preventDefault();
      ProductPage.open($(this).data("id"));
    });
  },

  loadCategories: function () {
    const colours = ["bg-black-tc", "bg-burgundy-tc", "bg-olive-tc", "bg-navy-tc", "bg-grey-tc", "bg-cream-tc"];
    RestClient.get("categories", function (categories) {
      $("#home-categories").html(categories.map((category, index) => `
        <div class="col-6 col-md-3">
          <a href="#shop" data-id="${category.id}" class="tc-category-tile ${colours[index % colours.length]}">
            <h3 class="mb-0">${Utils.escape(category.name)}</h3>
            <span class="small">${category.product_count} product${Number(category.product_count) === 1 ? "" : "s"}</span>
          </a>
        </div>`).join(""));
    });
  },

  loadFeatured: function () {
    RestClient.get("products?active=1", function (products) {
      // Featured = the 4 best rated products
      const featured = products.slice().sort((a, b) => Number(b.avg_rating || 0) - Number(a.avg_rating || 0)).slice(0, 4);
      $("#home-featured").html(featured.map(product => `
        <div class="col-6 col-lg-3">${ShopPage.card(product)}</div>`).join(""));
    });
  }
};
