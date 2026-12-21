/*
 * Register: POST /auth/register -> the backend returns a token, so the user is logged in right away.
 */
const RegisterPage = {
  init: function () {
    $("#register-error").addClass("d-none");
    $("#register-form").off("submit").on("submit", function (e) {
      e.preventDefault();
      RegisterPage.register(Utils.formData("#register-form"));
    });
  },

  register: function (data) {
    if (data.password !== data.password_confirm) {
      $("#register-error").removeClass("d-none").text("Passwords do not match.");
      return;
    }
    RestClient.post("auth/register", data, function (result) {
      Auth.saveToken(result.token);
      $("#register-form")[0].reset();
      $(document).trigger("auth:changed");
      toastr.success("Welcome to Tracksuit Couture, " + result.user.first_name + "!");
      window.location.hash = "#shop";
    }, function (message) {
      $("#register-error").removeClass("d-none").text(message); // e.g. "This email is already registered."
    });
  }
};
