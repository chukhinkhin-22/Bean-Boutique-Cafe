document.addEventListener("DOMContentLoaded", function () {
  const nav = document.querySelector("nav");
  if (!nav) {
    return;
  }

  const menu = document.createElement("div");
  menu.className = "nav-menu";

  const links = Array.from(nav.querySelectorAll("a"));
  if (!links.length) {
    return;
  }

  links.forEach((link) => menu.appendChild(link));

  const toggleButton = document.createElement("button");
  toggleButton.className = "nav-toggle";
  toggleButton.type = "button";
  toggleButton.setAttribute("aria-label", "Toggle navigation menu");
  toggleButton.setAttribute("aria-expanded", "false");
  toggleButton.setAttribute("aria-controls", "site-nav-menu");
  toggleButton.innerHTML = '<span class="nav-toggle__icon" aria-hidden="true">&#9776;</span><span>Menu</span>';

  menu.id = "site-nav-menu";
  const brand = document.createElement("a");
  brand.className = "nav-brand";
  brand.href = "home.html";
  brand.setAttribute("aria-label", "Bean Boutique home");
  brand.innerHTML = '<img class="nav-brand__logo" src="Images/bean-boutique-logo.svg" alt="" aria-hidden="true"><span class="nav-brand__text">Bean Boutique</span>';

  nav.appendChild(brand);
  nav.appendChild(toggleButton);
  nav.appendChild(menu);

  const navLinks = Array.from(menu.querySelectorAll("a"));

  const pill = document.createElement("span");
  pill.className = "nav-pill";
  menu.appendChild(pill);
  nav.classList.add("nav--animated");

  const activeLink = menu.querySelector('a[aria-current="page"]') || navLinks[0];
  const mobileQuery = window.matchMedia("(max-width: 768px)");

  const setMenuOpen = (isOpen) => {
    nav.classList.toggle("nav-open", isOpen);
    toggleButton.setAttribute("aria-expanded", String(isOpen));
  };

  const movePill = (link, animate = true) => {
    if (mobileQuery.matches || !link) {
      pill.style.opacity = "0";
      return;
    }

    pill.style.opacity = "1";
    const menuRect = menu.getBoundingClientRect();
    const linkRect = link.getBoundingClientRect();

    if (!animate) {
      pill.style.transition = "none";
    } else {
      pill.style.transition = "";
    }

    pill.style.width = `${linkRect.width}px`;
    pill.style.height = `${linkRect.height}px`;
    pill.style.transform = `translate(${linkRect.left - menuRect.left}px, ${linkRect.top - menuRect.top}px)`;
  };

  movePill(activeLink, false);
  requestAnimationFrame(() => {
    pill.style.transition = "";
  });

  navLinks.forEach((link) => {
    link.addEventListener("mouseenter", () => movePill(link));
    link.addEventListener("focus", () => movePill(link));
    link.addEventListener("click", () => {
      if (mobileQuery.matches) {
        setMenuOpen(false);
      }
    });
  });

  toggleButton.addEventListener("click", () => {
    const isOpen = nav.classList.contains("nav-open");
    setMenuOpen(!isOpen);
  });

  nav.addEventListener("mouseleave", () => movePill(activeLink));
  nav.addEventListener("focusout", (event) => {
    if (!nav.contains(event.relatedTarget)) {
      movePill(activeLink);
    }
  });

  document.addEventListener("click", (event) => {
    if (!mobileQuery.matches) {
      return;
    }

    if (!nav.contains(event.target)) {
      setMenuOpen(false);
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("nav-open")) {
      setMenuOpen(false);
      toggleButton.focus();
    }
  });

  window.addEventListener("resize", () => {
    if (!mobileQuery.matches) {
      setMenuOpen(false);
    }

    movePill(activeLink, false);
  });
});
