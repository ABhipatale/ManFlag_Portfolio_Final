const KEY = "manflag_customer_v1";

/** Name and number kept on the customer's own device, so the next order is faster to place. */
export const rememberedCustomer = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
};

export const rememberCustomer = (details) => {
  try {
    if (details) localStorage.setItem(KEY, JSON.stringify(details));
    else localStorage.removeItem(KEY);
  } catch {
    // private browsing: nothing to remember
  }
};

/** Same rule as the server: 10 digits, with an optional 0 or +91 in front. */
export const isMobileNumber = (text) => /^(?:0|91)?[6-9]\d{9}$/.test(String(text).replace(/\D/g, ""));
