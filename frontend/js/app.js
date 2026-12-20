/*
 * Application bootstrap.
 *
 * spapp shows one <section> per URL hash (#shop, #cart...). For every view we register an
 * onReady callback: it runs EVERY time the view is shown and loads fresh data with AJAX.
 */
$(document).ready(function () {
  const DEFAULT_VIEW = "home";
  const GUEST_VIEWS = ["login", "register"];              // logged-in users are sent home
  const AUTH_VIEWS = ["checkout", "profile", "orders"];   // need a login
  const ADMIN_VIEWS = ["admin"];                          // admins only

  // view id -> page object with an init() function
  const PAGES = {
    home: HomePage,
    shop: ShopPage,
    product: ProductPage,
    cart: CartPage,
    checkout: CheckoutPage,
    login: LoginPage,
    register: RegisterPage,
    profile: ProfilePage,
    orders: OrdersPage,
    admin: AdminPage
  };

  const TITLES = {
    home: "Home", shop: "Shop", product: "Product", cart: "Cart", checkout: "Checkout",
    login: "Log in", register: "Register", profile: "Profile", orders: "My Orders",
    admin: "Admin", error_404: "Page not found"
  };

  toastr.options = { positionClass: "toast-bottom-right", timeOut: 3500 };

  const app = $.spapp({
    templateDir: "./views/",
    defaultView: DEFAULT_VIEW,
    pageNotFound: "error_404"
  });

  function currentView() {
    return location.hash.slice(1) || DEFAULT_VIEW;
  }

  /** Is the current user allowed to open this view? If not, send them somewhere else. */
  function canOpen(view) {
    if (GUEST_VIEWS.includes(view) && Auth.isLoggedIn()) {
      window.location.hash = "#home";
      return false;
    }
    if ((AUTH_VIEWS.includes(view) || ADMIN_VIEWS.includes(view)) && !Auth.isLoggedIn()) {
      toastr.warning("Please log in first.");
      window.location.hash = "#login";
      return false;
    }
    if (ADMIN_VIEWS.includes(view) && !Auth.isAdmin()) {
      toastr.error("This page is only available to administrators.");
      window.location.hash = "#home";
      return false;
    }
    return true;
  }

  Object.keys(PAGES).forEach(function (view) {
    app.route({
      view: view,
      onReady: function () {
        if (canOpen(view)) PAGES[view].init();
      }
    });
  });

  /** Navbar, role classes and page title: depend on the view and on the logged-in user. */
  function updateLayout() {
    const view = currentView();
    const user = Auth.getUser();

    $("body")
      .toggleClass("logged-in", user !== null)
      .toggleClass("role-admin", user !== null && user.role === Constants.ADMIN_ROLE)
      .toggleClass("role-customer", user !== null && user.role === Constants.CUSTOMER_ROLE);

    if (user) {
      $("#navUserName").text(user.first_name);
      $("#navUserRole").text(user.email + " (" + user.role + ")");
    }

    $(".navbar .nav-link").removeClass("active").filter('[data-page="' + view + '"]').addClass("active");
    document.title = (TITLES[view] || "Tracksuit Couture") + " | Tracksuit Couture";

    const menu = document.getElementById("mainNav");
    if (menu.classList.contains("show")) {
      bootstrap.Collapse.getOrCreateInstance(menu).hide();
    }
    window.scrollTo(0, 0); // sections are anchors; start at the top instead of jumping down
    Cart.updateBadge();
  }

  window.addEventListener("hashchange", updateLayout);
  $(document).on("auth:changed", updateLayout);

  // Currency picker (external API): re-open the current page so all prices are shown again
  $("#currencySelect").on("change", function () {
    Currency.select($(this).val());
  });
  $(document).on("currency:changed", function () {
    const view = currentView();
    if (PAGES[view] && canOpen(view)) PAGES[view].init();
  });

  $("#logoutLink").on("click", function (e) {
    e.preventDefault();
    Auth.logout();
  });

  updateLayout();
  // Load the exchange rates first, so the first page already shows the right prices
  Currency.load(function () {
    app.run();
  });
});
