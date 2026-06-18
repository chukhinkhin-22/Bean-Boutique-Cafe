document.addEventListener("DOMContentLoaded", function () {
  const ACTIVE_COUPON_KEY = "bean_boutique_active_coupon";
  const CLAIMED_CODES_KEY = "bean_boutique_claimed_offer_codes";

  const claimButtons = document.querySelectorAll(".offers-claim-button[data-code]");
  if (!claimButtons.length) {
    return;
  }

  const readClaimedCodes = () => {
    try {
      const raw = localStorage.getItem(CLAIMED_CODES_KEY);
      if (!raw) {
        return [];
      }
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      return [];
    }
  };

  const saveClaimedCodes = (codes) => {
    try {
      localStorage.setItem(CLAIMED_CODES_KEY, JSON.stringify(codes));
    } catch (error) {
      // Ignore storage errors and keep UI usable.
    }
  };

  const setActiveCoupon = (code) => {
    try {
      localStorage.setItem(ACTIVE_COUPON_KEY, code);
    } catch (error) {
      // Ignore storage errors and keep UI usable.
    }
  };

  const updateStatus = (card, message, isSuccess) => {
    const status = card.querySelector(".offers-deal-card__status");
    if (!status) {
      return;
    }

    status.textContent = message;
    status.classList.toggle("is-success", !!isSuccess);
  };

  const markButtonClaimed = (button) => {
    button.textContent = "Claimed";
  };

  const claimedCodes = new Set(readClaimedCodes());

  claimButtons.forEach((button) => {
    const code = (button.dataset.code || "").trim().toUpperCase();
    const card = button.closest(".offers-deal-card");
    if (!code || !card) {
      return;
    }

    if (claimedCodes.has(code)) {
      markButtonClaimed(button);
      updateStatus(card, `${code} is ready to use in cart.`, true);
    }

    button.addEventListener("click", async function () {
      setActiveCoupon(code);
      claimedCodes.add(code);
      saveClaimedCodes(Array.from(claimedCodes));
      markButtonClaimed(button);

      let message = `${code} claimed and saved for your cart.`;
      if (navigator.clipboard && window.isSecureContext) {
        try {
          await navigator.clipboard.writeText(code);
          message = `${code} copied and saved for your cart.`;
        } catch (error) {
          message = `${code} claimed and saved for your cart.`;
        }
      }

      updateStatus(card, message, true);
    });
  });
});
