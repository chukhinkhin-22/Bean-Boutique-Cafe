const CART_KEY = "cart";
const COUPON_CODE_KEY = "bean_boutique_coupon_code";
const LEGACY_COUPON_CODE_KEY = "bean_boutique_first_order_coupon_code";
const COUPON_USED_KEY = "bean_boutique_first_order_coupon_used";
const ACTIVE_COUPON_KEY = "bean_boutique_active_coupon";
const FIRST_ORDER_CODE = "FIRST50";
const CART_ACTION_STATUS_ID = "cartActionStatus";
const COUPON_RULES = {
  FIRST50: { discountRate: 0.5, minSubtotal: 0, oneTime: true },
  WELCOME10: { discountRate: 0.1, minSubtotal: 0, oneTime: false },
  BEANBUNDLE20: { discountRate: 0.2, minSubtotal: 45, oneTime: false },
  GEAR15: { discountRate: 0.15, minSubtotal: 100, oneTime: false }
};

const PRODUCT_CATALOG = {
  "Sunrise Blend": { price: 12.0, image: "Images/item(1).png" },
  "Midnight Roast": { price: 15.0, image: "Images/coffee blend.jpg" },
  "Ethiopian Bloom": { price: 17.0, image: "Images/item(1).png" },
  "Velvet Mocha": { price: 14.0, image: "Images/coffee blend.jpg" },
  "House Espresso": { price: 14.0, image: "Images/item(1).png" },
  "Citrus Peak": { price: 15.5, image: "Images/coffee blend.jpg" },
  "Hazelnut Comfort": { price: 13.5, image: "Images/item(1).png" },
  "Rainforest Decaf": { price: 13.0, image: "Images/coffee blend.jpg" },
  "Espresso Machine": { price: 249.0, image: "Images/Expresso Machine.jpg" },
  "French Press": { price: 42.0, image: "Images/French Press.jpg" },
  "Pour Over Kit": { price: 58.0, image: "Images/Pour Over Kit.jpg" },
  "Coffee Grinder": { price: 69.0, image: "Images/coffee grinder.jpg" }
};

const cartPageElements = {};
const couponState = {
  applied: false,
  code: ""
};

const formatCurrency = (value) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value);

const slugify = (value) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const safeReadJSON = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      return fallback;
    }
    return JSON.parse(raw);
  } catch (error) {
    return fallback;
  }
};

const safeWriteJSON = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    // Ignore storage errors and keep cart usable in-memory.
  }
};

const safeReadValue = (key) => {
  try {
    return localStorage.getItem(key);
  } catch (error) {
    return null;
  }
};

const safeWriteValue = (key, value) => {
  try {
    localStorage.setItem(key, value);
  } catch (error) {
    // Ignore storage errors and keep cart usable in-memory.
  }
};

const safeRemoveValue = (key) => {
  try {
    localStorage.removeItem(key);
  } catch (error) {
    // Ignore storage errors and keep cart usable in-memory.
  }
};

const ensureCartActionStatusRegion = () => {
  if (!document.body) {
    return null;
  }

  let region = document.getElementById(CART_ACTION_STATUS_ID);
  if (region) {
    return region;
  }

  region = document.createElement("p");
  region.id = CART_ACTION_STATUS_ID;
  region.className = "sr-only";
  region.setAttribute("role", "status");
  region.setAttribute("aria-live", "polite");
  region.setAttribute("aria-atomic", "true");
  document.body.appendChild(region);
  return region;
};

const announceCartAction = (message) => {
  const region = ensureCartActionStatusRegion();
  if (!region) {
    return;
  }

  // Reset first so repeated messages are announced consistently.
  region.textContent = "";
  window.setTimeout(() => {
    region.textContent = message;
  }, 20);
};

const getCouponRule = (code) => {
  if (!code) {
    return null;
  }
  return COUPON_RULES[String(code).toUpperCase()] || null;
};

const getCouponUsedKey = (code) => {
  const normalized = String(code || "").toUpperCase();
  if (normalized === FIRST_ORDER_CODE) {
    return COUPON_USED_KEY;
  }
  return `bean_boutique_coupon_used_${normalized}`;
};

const isCouponUsed = (code) => {
  const key = getCouponUsedKey(code);
  return safeReadValue(key) === "true";
};

const buildItemFromName = (name) => {
  const normalizedName = String(name || "").trim() || "Coffee Item";
  const catalogItem = PRODUCT_CATALOG[normalizedName] || null;
  return {
    id: slugify(normalizedName),
    name: normalizedName,
    price: catalogItem ? Number(catalogItem.price) : 0,
    qty: 1,
    image: catalogItem ? catalogItem.image : "Images/item(1).png"
  };
};

const normalizeSingleItem = (item) => {
  if (typeof item === "string") {
    return buildItemFromName(item);
  }

  if (!item || typeof item !== "object") {
    return null;
  }

  const fallbackName = typeof item.product === "string" ? item.product : "Coffee Item";
  const name = String(item.name || fallbackName).trim() || "Coffee Item";
  const catalogItem = PRODUCT_CATALOG[name] || null;
  const parsedPrice = Number(item.price);
  const price = Number.isFinite(parsedPrice) && parsedPrice >= 0 ? parsedPrice : catalogItem ? catalogItem.price : 0;
  const parsedQty = Number(item.qty);
  const qty = Number.isInteger(parsedQty) && parsedQty > 0 ? parsedQty : 1;

  return {
    id: String(item.id || slugify(name)),
    name,
    price,
    qty,
    image: item.image || (catalogItem ? catalogItem.image : "Images/item(1).png")
  };
};

const mergeCartItems = (items) => {
  const merged = new Map();

  items.forEach((item) => {
    if (!item) {
      return;
    }

    const key = item.id;
    const existing = merged.get(key);
    if (existing) {
      existing.qty += item.qty;
    } else {
      merged.set(key, { ...item });
    }
  });

  return Array.from(merged.values());
};

const getCart = () => {
  const rawCart = safeReadJSON(CART_KEY, []);
  const normalized = Array.isArray(rawCart) ? rawCart.map(normalizeSingleItem).filter(Boolean) : [];
  const merged = mergeCartItems(normalized);
  safeWriteJSON(CART_KEY, merged);
  return merged;
};

const setCart = (cart) => {
  safeWriteJSON(CART_KEY, cart);
};

const findPriceInCard = (card) => {
  const salePrice = card.querySelector(".price-sale");
  const regularPrice = card.querySelector(".price-regular");
  const originalPrice = card.querySelector(".price-original");
  const source = salePrice || regularPrice || originalPrice;
  if (!source) {
    return 0;
  }

  const numberText = source.textContent.replace(/[^0-9.]/g, "");
  const parsed = Number(numberText);
  return Number.isFinite(parsed) ? parsed : 0;
};

const createItemFromCoffeeCard = (card) => {
  const title = card.querySelector("h3");
  const image = card.querySelector("img");
  const name = title ? title.textContent.trim() : "Coffee Item";
  return {
    id: slugify(name),
    name,
    price: findPriceInCard(card),
    qty: 1,
    image: image ? image.getAttribute("src") || "Images/item(1).png" : "Images/item(1).png"
  };
};

const flashAddedState = (button) => {
  if (!button) {
    return;
  }

  const originalText = button.textContent;
  button.textContent = "Added";
  button.disabled = true;

  window.setTimeout(() => {
    button.textContent = originalText;
    button.disabled = false;
  }, 700);
};

const initCoffeeAddToCartButtons = () => {
  const coffeeCards = document.querySelectorAll(".coffee-catalog .card");
  if (!coffeeCards.length) {
    return;
  }

  coffeeCards.forEach((card) => {
    const button = card.querySelector("button");
    if (!button || button.dataset.cartBound === "true") {
      return;
    }

    button.dataset.cartBound = "true";
    button.addEventListener("click", () => {
      addToCart(createItemFromCoffeeCard(card));
      flashAddedState(button);
    });
  });
};

function addToCart(product) {
  const item = normalizeSingleItem(product) || buildItemFromName("Coffee Item");
  const cart = getCart();
  const existing = cart.find((cartItem) => cartItem.id === item.id);

  if (existing) {
    existing.qty += 1;
  } else {
    cart.push(item);
  }

  setCart(cart);
  document.dispatchEvent(new CustomEvent("cart:updated", { detail: { item: item.name } }));
  announceCartAction(`${item.name} added to cart.`);
}

const getShippingCost = (subtotal) => {
  if (subtotal <= 0) {
    return 0;
  }
  return subtotal >= 60 ? 0 : 6;
};

const calculateTotals = (cart) => {
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const shipping = getShippingCost(subtotal);
  let discount = 0;
  if (couponState.applied && couponState.code) {
    const rule = getCouponRule(couponState.code);
    if (rule && subtotal >= rule.minSubtotal) {
      discount = subtotal * rule.discountRate;
    }
  }
  const total = Math.max(0, subtotal + shipping - discount);
  return { subtotal, shipping, discount, total };
};

const clearElementChildren = (element) => {
  while (element.firstChild) {
    element.removeChild(element.firstChild);
  }
};

const createQuantityButton = (label, action, itemId) => {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "cart-qty-btn";
  button.textContent = label;
  button.dataset.action = action;
  button.dataset.id = itemId;
  button.setAttribute("aria-label", action === "increase" ? "Increase quantity" : "Decrease quantity");
  return button;
};

const renderCartItems = (cart) => {
  const listContainer = cartPageElements.cartItems;
  if (!listContainer) {
    return;
  }

  clearElementChildren(listContainer);

  if (!cart.length) {
    const empty = document.createElement("div");
    empty.className = "cart-empty";

    const title = document.createElement("p");
    title.className = "cart-empty__title";
    title.textContent = "Your cart is empty";

    const text = document.createElement("p");
    text.className = "cart-empty__text";
    text.textContent = "Add a few blends to start your next coffee run.";

    const link = document.createElement("a");
    link.className = "cart-empty__link";
    link.href = "coffee.html";
    link.textContent = "Browse Coffee";

    empty.appendChild(title);
    empty.appendChild(text);
    empty.appendChild(link);
    listContainer.appendChild(empty);
    return;
  }

  const list = document.createElement("ul");

  cart.forEach((item) => {
    const row = document.createElement("li");
    row.className = "cart-item";

    const details = document.createElement("div");
    const name = document.createElement("h4");
    name.className = "cart-item__name";
    name.textContent = item.name;

    const meta = document.createElement("p");
    meta.className = "cart-item__meta";
    meta.textContent = `${formatCurrency(item.price)} each`;

    const actions = document.createElement("div");
    actions.className = "cart-item__actions";

    const minus = createQuantityButton("-", "decrease", item.id);
    const qty = document.createElement("span");
    qty.className = "cart-item__qty";
    qty.textContent = String(item.qty);
    const plus = createQuantityButton("+", "increase", item.id);

    actions.appendChild(minus);
    actions.appendChild(qty);
    actions.appendChild(plus);

    details.appendChild(name);
    details.appendChild(meta);
    details.appendChild(actions);

    const line = document.createElement("div");
    line.className = "cart-item__line";

    const linePrice = document.createElement("p");
    linePrice.className = "cart-item__total";
    linePrice.textContent = formatCurrency(item.price * item.qty);

    line.appendChild(linePrice);
    row.appendChild(details);
    row.appendChild(line);
    list.appendChild(row);
  });

  listContainer.appendChild(list);
};

const renderSummary = (cart) => {
  const totals = calculateTotals(cart);

  if (cartPageElements.subtotal) {
    cartPageElements.subtotal.textContent = formatCurrency(totals.subtotal);
  }
  if (cartPageElements.shipping) {
    cartPageElements.shipping.textContent = formatCurrency(totals.shipping);
  }
  if (cartPageElements.total) {
    cartPageElements.total.textContent = formatCurrency(totals.total);
  }
  if (cartPageElements.discount) {
    cartPageElements.discount.textContent = `-${formatCurrency(totals.discount)}`;
  }
  if (cartPageElements.discountRow) {
    cartPageElements.discountRow.classList.toggle("is-hidden", totals.discount <= 0);
  }
  if (cartPageElements.checkoutButton) {
    cartPageElements.checkoutButton.disabled = !cart.length;
  }
};

const setCouponMessage = (message, type = "") => {
  const status = cartPageElements.couponStatus;
  if (!status) {
    return;
  }

  status.textContent = message;
  status.classList.remove("is-success", "is-error");
  if (type === "success") {
    status.classList.add("is-success");
  }
  if (type === "error") {
    status.classList.add("is-error");
  }
};

const syncCouponControlState = () => {
  if (cartPageElements.couponInput) {
    cartPageElements.couponInput.disabled = false;
  }
  if (cartPageElements.applyCouponButton) {
    cartPageElements.applyCouponButton.disabled = false;
  }
};

const readCouponState = () => {
  const storedCode = String(
    safeReadValue(COUPON_CODE_KEY) || safeReadValue(LEGACY_COUPON_CODE_KEY) || ""
  ).toUpperCase();
  const active = String(safeReadValue(ACTIVE_COUPON_KEY) || storedCode).toUpperCase();
  const rule = getCouponRule(active);

  if (!rule) {
    couponState.applied = false;
    couponState.code = "";
    safeRemoveValue(ACTIVE_COUPON_KEY);
    safeRemoveValue(COUPON_CODE_KEY);
    return;
  }

  if (rule.oneTime && isCouponUsed(active)) {
    couponState.applied = false;
    couponState.code = "";
    safeRemoveValue(ACTIVE_COUPON_KEY);
    safeRemoveValue(COUPON_CODE_KEY);
    return;
  }

  couponState.applied = true;
  couponState.code = active;
};

const saveAppliedCoupon = () => {
  if (couponState.applied && couponState.code) {
    safeWriteValue(ACTIVE_COUPON_KEY, couponState.code);
    safeWriteValue(COUPON_CODE_KEY, couponState.code);
  } else {
    safeRemoveValue(ACTIVE_COUPON_KEY);
    safeRemoveValue(COUPON_CODE_KEY);
  }
};

const applyCouponFromInput = () => {
  const cart = getCart();
  const input = cartPageElements.couponInput;
  if (!input) {
    return;
  }

  if (!cart.length) {
    setCouponMessage("Add at least one item before applying a coupon.", "error");
    return;
  }

  const code = input.value.trim().toUpperCase();
  const rule = getCouponRule(code);
  if (!rule) {
    setCouponMessage("Invalid code. Try FIRST50, WELCOME10, BEANBUNDLE20, or GEAR15.", "error");
    return;
  }

  if (rule.oneTime && isCouponUsed(code)) {
    couponState.applied = false;
    couponState.code = "";
    saveAppliedCoupon();
    renderSummary(cart);
    syncCouponControlState();
    setCouponMessage(`${code} was already used on a previous order.`, "error");
    return;
  }

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  if (subtotal < rule.minSubtotal) {
    const remaining = formatCurrency(rule.minSubtotal - subtotal);
    setCouponMessage(`Add ${remaining} more to use ${code}.`, "error");
    return;
  }

  couponState.applied = true;
  couponState.code = code;
  saveAppliedCoupon();
  renderSummary(cart);
  setCouponMessage(`Coupon applied: ${code}.`, "success");
};

const updateCartItemQuantity = (itemId, delta) => {
  const cart = getCart();
  const target = cart.find((item) => item.id === itemId);
  if (!target) {
    return;
  }

  const nextQty = target.qty + delta;
  if (nextQty <= 0) {
    const shouldRemove = window.confirm(`Remove "${target.name}" from your cart?`);
    if (shouldRemove) {
      const next = cart.filter((item) => item.id !== itemId);
      setCart(next);

      if (!next.length) {
        couponState.applied = false;
        couponState.code = "";
        saveAppliedCoupon();
        setCouponMessage("");
      }

      renderCartItems(next);
      renderSummary(next);
    }
    return;
  }

  target.qty = nextQty;
  setCart(cart);
  renderCartItems(cart);
  renderSummary(cart);
};

function clearCart() {
  const current = getCart();
  if (!current.length) {
    return;
  }

  const shouldClear = window.confirm("Clear all items from your cart?");
  if (!shouldClear) {
    return;
  }

  setCart([]);
  couponState.applied = false;
  couponState.code = "";
  saveAppliedCoupon();
  setCouponMessage("");

  if (cartPageElements.couponInput) {
    cartPageElements.couponInput.value = "";
  }

  renderCartItems([]);
  renderSummary([]);
}

const handleCheckout = () => {
  const cart = getCart();
  if (!cart.length) {
    return;
  }

  const totals = calculateTotals(cart);
  if (couponState.applied && couponState.code) {
    const rule = getCouponRule(couponState.code);
    if (rule && rule.oneTime) {
      safeWriteValue(getCouponUsedKey(couponState.code), "true");
    }
  }

  setCart([]);
  couponState.applied = false;
  couponState.code = "";
  saveAppliedCoupon();
  setCouponMessage("Order placed. Thank you for shopping with Bean Boutique!", "success");
  syncCouponControlState();

  if (cartPageElements.couponInput) {
    cartPageElements.couponInput.value = "";
  }

  renderCartItems([]);
  renderSummary([]);
  window.alert(`Order placed successfully. Total paid: ${formatCurrency(totals.total)}`);
};

const bindCartItemEvents = () => {
  if (!cartPageElements.cartItems) {
    return;
  }

  cartPageElements.cartItems.addEventListener("click", (event) => {
    const trigger = event.target.closest("button");
    if (!trigger) {
      return;
    }

    const action = trigger.dataset.action;
    const itemId = trigger.dataset.id;
    if (!action || !itemId) {
      return;
    }

    if (action === "increase") {
      updateCartItemQuantity(itemId, 1);
    } else if (action === "decrease") {
      updateCartItemQuantity(itemId, -1);
    }
  });
};

const initCartPage = () => {
  cartPageElements.cartItems = document.getElementById("cartItems");
  if (!cartPageElements.cartItems) {
    return;
  }

  cartPageElements.subtotal = document.getElementById("cartSubtotalValue");
  cartPageElements.shipping = document.getElementById("cartShippingValue");
  cartPageElements.discount = document.getElementById("cartDiscountValue");
  cartPageElements.discountRow = document.getElementById("cartDiscountRow");
  cartPageElements.total = document.getElementById("cartTotalValue");
  cartPageElements.checkoutButton = document.getElementById("checkoutButton");
  cartPageElements.couponForm = document.getElementById("cartCouponForm");
  cartPageElements.couponInput = document.getElementById("cartCouponCode");
  cartPageElements.applyCouponButton = document.getElementById("applyCouponButton");
  cartPageElements.couponStatus = document.getElementById("cartCouponStatus");

  readCouponState();
  syncCouponControlState();
  bindCartItemEvents();

  const cart = getCart();
  renderCartItems(cart);
  renderSummary(cart);

  if (couponState.applied) {
    if (cartPageElements.couponInput) {
      cartPageElements.couponInput.value = couponState.code;
    }
    setCouponMessage(`Coupon ${couponState.code} is active on this order.`, "success");
  } else {
    setCouponMessage("");
  }

  if (cartPageElements.couponForm) {
    cartPageElements.couponForm.addEventListener("submit", (event) => {
      event.preventDefault();
      applyCouponFromInput();
    });
  }

  if (cartPageElements.checkoutButton) {
    cartPageElements.checkoutButton.addEventListener("click", handleCheckout);
  }
};

document.addEventListener("DOMContentLoaded", () => {
  initCoffeeAddToCartButtons();
  initCartPage();
});
