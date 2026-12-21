/*
 * Small helpers used by many pages.
 */
const Utils = {
  /**
   * Makes text safe to put into HTML. Everything that comes from the database goes through this,
   * so a product name like "<script>..." is shown as text and never runs (XSS protection).
   */
  escape: function (value) {
    return String(value === null || value === undefined ? "" : value)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  },

  /** All fields of a <form> as an object: { name: "...", price: "..." } */
  formData: function (formSelector) {
    return Object.fromEntries(new FormData($(formSelector)[0]).entries());
  },

  /** Puts the values of an object into the form fields with the same name. */
  fillForm: function (formSelector, data) {
    const form = $(formSelector);
    Object.keys(data).forEach(function (key) {
      const field = form.find('[name="' + key + '"]');
      if (field.attr("type") === "checkbox") {
        field.prop("checked", Number(data[key]) === 1 || data[key] === true);
      } else {
        field.val(data[key] === null ? "" : data[key]);
      }
    });
  },

  showModal: function (selector) {
    bootstrap.Modal.getOrCreateInstance(document.querySelector(selector)).show();
  },

  hideModal: function (selector) {
    bootstrap.Modal.getOrCreateInstance(document.querySelector(selector)).hide();
  },

  /** Asks "Are you sure?" in a Bootstrap modal and runs onConfirm if the user clicks Yes. */
  confirm: function (message, onConfirm) {
    $("#confirm-message").text(message);
    $("#confirm-yes").off("click").on("click", function () {
      Utils.hideModal("#confirm-modal");
      onConfirm();
    });
    Utils.showModal("#confirm-modal");
  },

  /** Product picture: the real image if there is one, otherwise a coloured placeholder. */
  productThumb: function (product, extraClass) {
    const colours = ["bg-black-tc", "bg-navy-tc", "bg-cream-tc", "bg-grey-tc", "bg-burgundy-tc", "bg-olive-tc"];
    const css = "tc-thumb " + (extraClass || "") + " " + colours[Number(product.id) % colours.length];
    if (product.image_url) {
      return '<div class="' + css + '"><img class="tc-photo" src="' + Utils.escape(product.image_url) + '" alt=""></div>';
    }
    return '<div class="' + css + '"><img src="assets/img/tracksuit.svg" alt=""></div>';
  },

  stars: function (rating) {
    let html = "";
    for (let i = 1; i <= 5; i++) {
      if (rating >= i) html += '<i class="bi bi-star-fill"></i>';
      else if (rating >= i - 0.5) html += '<i class="bi bi-star-half"></i>';
      else html += '<i class="bi bi-star"></i>';
    }
    return '<span class="text-warning">' + html + "</span>";
  },

  statusBadge: function (status) {
    const css = { processing: "text-bg-warning", shipped: "text-bg-info", delivered: "text-bg-success", cancelled: "text-bg-secondary" };
    return '<span class="badge ' + (css[status] || "text-bg-light") + '">' + Utils.escape(status) + "</span>";
  },

  /** "2026-11-14 20:15:00" -> "14.11.2026" */
  formatDate: function (value) {
    if (!value) return "-";
    const [y, m, d] = String(value).substring(0, 10).split("-");
    return d + "." + m + "." + y;
  },

  initials: function (user) {
    return ((user.first_name || "?")[0] + (user.last_name || "")[0]).toUpperCase();
  },

  /** "cash_on_delivery" -> "Cash on delivery" */
  label: function (value) {
    const text = String(value || "").replace(/_/g, " ");
    return text.charAt(0).toUpperCase() + text.slice(1);
  },

  /** Empty-state row/box with an icon. */
  empty: function (icon, text) {
    return '<div class="text-center text-secondary py-5"><i class="bi ' + icon + ' fs-1 d-block mb-2"></i>' + text + "</div>";
  }
};
