/*
 * Frontend configuration.
 *
 * The backend folder lives next to the frontend folder:
 *   http://localhost:8000/frontend/                     -> http://localhost:8000/backend/
 *   http://localhost/tracksuit-couture/frontend/        -> http://localhost/tracksuit-couture/backend/
 * so the API URL is calculated from the current page address (no editing needed after deployment).
 */
const Constants = {
  API_BASE_URL: window.location.origin + window.location.pathname.replace(/frontend\/.*$/, "backend/"),
  ADMIN_ROLE: "admin",
  CUSTOMER_ROLE: "customer",
  TOKEN_KEY: "tc_token",
  CART_KEY: "tc_cart",
  CURRENCY_KEY: "tc_currency",
  SELECTED_PRODUCT_KEY: "tc_selected_product"
};
