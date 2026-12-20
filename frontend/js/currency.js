/*
 * EXTERNAL API feature: show prices in the customer's currency.
 *
 * All prices are stored in BAM. The rates come from OUR backend (GET /currency/rates),
 * which calls Frankfurter. If Frankfurter is down, the backend still returns BAM and EUR
 * (fixed peg), so the shop keeps working and USD/GBP are simply disabled in the picker.
 */
const Currency = {
  rates: { BAM: 1 },   // filled by load()
  live: true,

  /** Selected currency: localStorage -> BAM. */
  selected: function () {
    const code = localStorage.getItem(Constants.CURRENCY_KEY) || "BAM";
    return Currency.rates[code] ? code : "BAM";
  },

  select: function (code) {
    localStorage.setItem(Constants.CURRENCY_KEY, code);
    $("#currencySelect").val(Currency.selected());
    $(document).trigger("currency:changed");
  },

  load: function (onDone) {
    RestClient.get("currency/rates", function (data) {
      Currency.rates = data.rates;
      Currency.live = data.live;
      Currency.renderPicker();
      if (!data.live && data.message) {
        toastr.info(data.message);
      }
      if (onDone) onDone();
    }, function () {
      // Even our own endpoint failed: keep BAM only, the shop still works
      Currency.rates = { BAM: 1 };
      Currency.renderPicker();
      if (onDone) onDone();
    });
  },

  renderPicker: function () {
    const codes = ["BAM", "EUR", "USD", "GBP"];
    $("#currencySelect").html(codes.map(code =>
      '<option value="' + code + '"' + (Currency.rates[code] ? "" : " disabled") + ">" + code + "</option>"
    ).join("")).val(Currency.selected());
  },

  /** 289 -> "147.76 EUR" in the selected currency */
  format: function (amountBam) {
    const code = Currency.selected();
    const value = Number(amountBam) * Currency.rates[code];
    return value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " " + code;
  },

  /** Small grey "(289.00 BAM)" note next to converted prices; empty when BAM is selected. */
  original: function (amountBam) {
    if (Currency.selected() === "BAM") return "";
    return '<small class="text-secondary ms-1">(' + Number(amountBam).toFixed(2) + " BAM)</small>";
  }
};
