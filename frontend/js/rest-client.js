/*
 * RestClient: the ONLY place that calls $.ajax.
 *
 *   RestClient.get("products", function (products) { ... });
 *   RestClient.post("orders", { items: [...] }, function (order) { ... }, function (message) { ... });
 *
 * - sends and receives JSON
 * - adds "Authorization: Bearer <token>" to every request
 * - 401 -> token missing/invalid/expired -> back to the login page
 * - 403 -> friendly "no permission" message
 */
const RestClient = {
  request: function (method, url, data, onSuccess, onError) {
    $.ajax({
      url: Constants.API_BASE_URL + url,
      type: method,
      contentType: "application/json",
      dataType: "json",
      data: data ? JSON.stringify(data) : undefined,
      beforeSend: function (xhr) {
        const token = Auth.getToken();
        if (token) {
          xhr.setRequestHeader("Authorization", "Bearer " + token);
        }
      },
      success: function (response) {
        if (onSuccess) onSuccess(response);
      },
      error: function (xhr) {
        RestClient.handleError(xhr, url, onError);
      }
    });
  },

  get: function (url, onSuccess, onError) {
    RestClient.request("GET", url, null, onSuccess, onError);
  },
  post: function (url, data, onSuccess, onError) {
    RestClient.request("POST", url, data, onSuccess, onError);
  },
  put: function (url, data, onSuccess, onError) {
    RestClient.request("PUT", url, data, onSuccess, onError);
  },
  delete: function (url, onSuccess, onError) {
    RestClient.request("DELETE", url, null, onSuccess, onError);
  },

  handleError: function (xhr, url, onError) {
    const body = xhr.responseJSON || {};
    let message = body.error
      || (xhr.status === 0 ? "Cannot reach the server. Is the backend running?" : "Unexpected error (" + xhr.status + ").");
    // Validation errors: show the field messages, e.g. "Price must be a number of 0 or more."
    if (body.details) {
      message = Object.values(body.details).join(" ");
    }

    // 401 on a normal request = the session is over. (On the login form it means "wrong password".)
    if (xhr.status === 401 && url !== "auth/login") {
      Auth.clear();
      toastr.warning("Please log in to continue.");
      $(document).trigger("auth:changed");
      window.location.hash = "#login";
      return;
    }
    if (xhr.status === 403) {
      toastr.error(body.error || "You do not have permission to do this.");
      return;
    }
    if (onError) {
      onError(message, xhr);
    } else {
      toastr.error(message);
    }
  }
};
