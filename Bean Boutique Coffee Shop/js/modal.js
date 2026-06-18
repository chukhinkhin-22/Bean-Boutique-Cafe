document.addEventListener("DOMContentLoaded", function () {
  const modal = document.getElementById("discountModal");
  const closeButton = document.querySelector(".discount-modal__close");
  const claimButton = document.getElementById("claimDiscountButton");
  const statusText = document.getElementById("discountStatus");
  const couponCodeElement = document.getElementById("discountCode");
  const focusableSelector =
    'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';
  let lastFocusedElement = null;

  if (!modal || !closeButton || !claimButton || !statusText || !couponCodeElement) {
    return;
  }

  const COUPON_KEY = "bean_boutique_first_order_coupon_code";
  const couponCode = couponCodeElement.textContent.trim();
  const writeStorage = (key, value) => {
    try {
      localStorage.setItem(key, value);
    } catch (error) {
      // Ignore storage errors and keep popup behavior graceful.
    }
  };

  const getFocusableElements = () =>
    Array.from(modal.querySelectorAll(focusableSelector)).filter(
      (element) => !element.hasAttribute("hidden")
    );

  const openModal = () => {
    lastFocusedElement = document.activeElement;
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    const focusableElements = getFocusableElements();
    if (focusableElements.length) {
      focusableElements[0].focus();
    } else {
      closeButton.focus();
    }
  };

  const closeModal = () => {
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
      lastFocusedElement.focus();
    }
  };

  window.setTimeout(openModal, 500);

  claimButton.addEventListener("click", async function () {
    writeStorage(COUPON_KEY, couponCode);

    claimButton.disabled = true;
    statusText.textContent = "Coupon claimed. Code copied: " + couponCode;

    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(couponCode);
      } catch (error) {
        statusText.textContent = "Coupon claimed. Save this code: " + couponCode;
      }
    } else {
      statusText.textContent = "Coupon claimed. Save this code: " + couponCode;
    }

    window.setTimeout(closeModal, 1300);
  });

  closeButton.addEventListener("click", closeModal);

  modal.addEventListener("click", function (event) {
    if (event.target === modal) {
      closeModal();
    }
  });

  document.addEventListener("keydown", function (event) {
    if (!modal.classList.contains("is-open")) {
      return;
    }

    if (event.key === "Escape") {
      closeModal();
      return;
    }

    if (event.key !== "Tab") {
      return;
    }

    const focusableElements = getFocusableElements();
    if (!focusableElements.length) {
      event.preventDefault();
      return;
    }

    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    if (event.shiftKey && document.activeElement === firstElement) {
      event.preventDefault();
      lastElement.focus();
      return;
    }

    if (!event.shiftKey && document.activeElement === lastElement) {
      event.preventDefault();
      firstElement.focus();
    }
  });
});
