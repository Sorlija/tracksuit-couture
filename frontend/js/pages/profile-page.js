/*
 * Profile: own details (GET/PUT /auth/me) and personal order stats.
 */
const ProfilePage = {
  init: function () {
    ProfilePage.load();
    $("#profile-form").off("submit").on("submit", function (e) {
      e.preventDefault();
      ProfilePage.save(Utils.formData("#profile-form"));
    });
  },

  load: function () {
    RestClient.get("auth/me", function (user) {
      $("#profile-initials").text(Utils.initials(user));
      $("#profile-name").text(user.first_name + " " + user.last_name);
      $("#profile-email").text(user.email);
      $("#profile-role").text(user.role);
      $("#profile-since").text("Member since " + Utils.formatDate(user.created_at));
      Utils.fillForm("#profile-form", {
        first_name: user.first_name, last_name: user.last_name, email: user.email, phone: user.phone,
        address: user.address, city: user.city, preferred_currency: user.preferred_currency,
        password: "", password_confirm: ""
      });
    });
    RestClient.get("orders", function (orders) {
      const counted = orders.filter(o => o.status !== "cancelled");
      $("#profile-order-count").text(orders.length);
      $("#profile-spent").text(Currency.format(counted.reduce((sum, o) => sum + Number(o.total_amount), 0)));
    });
  },

  save: function (data) {
    if (data.password && data.password !== data.password_confirm) {
      toastr.error("Passwords do not match.");
      return;
    }
    RestClient.put("auth/me", data, function (user) {
      toastr.success("Profile saved.");
      Currency.select(user.preferred_currency); // re-renders the page in the new currency
      ProfilePage.load();
    });
  }
};
