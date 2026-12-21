/*
 * Login: POST /auth/login -> save the JWT -> go to the shop (admins: dashboard).
 */
const LoginPage = {
  init: function () {
    $("#login-error").addClass("d-none");
    $("#login-form").off("submit").on("submit", function (e) {
      e.preventDefault();
      LoginPage.login(Utils.formData("#login-form"));
    });
  },

  login: function (credentials) {
    RestClient.post("auth/login", credentials, function (result) {
      Auth.saveToken(result.token);
      $("#login-form")[0].reset();
      // Show prices in the user's preferred currency
      if (result.user.preferred_currency) Currency.select(result.user.preferred_currency);
      $(document).trigger("auth:changed");
      toastr.success("Welcome back, " + result.user.first_name + "!");
      window.location.hash = result.user.role === Constants.ADMIN_ROLE ? "#admin" : "#home";
    }, function (message) {
      $("#login-error").removeClass("d-none").text(message); // "Invalid email or password."
    });
  }
};
