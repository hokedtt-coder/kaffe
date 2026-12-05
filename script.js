(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const header = document.getElementById("header");
  const mobileMenu = document.getElementById("mobileMenu");
  const menuToggle = document.querySelector(".menu-toggle");
  const menuClose = document.querySelector(".mobile-menu__close");

  /* ---------- Header state ---------- */
  const setHeaderState = () => {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 16);
  };
  setHeaderState();
  window.addEventListener("scroll", setHeaderState, { passive: true });

  /* ---------- Mobile menu ---------- */
  let lastFocused = null;

  const openMenu = () => {
    if (!mobileMenu || !menuToggle) return;
    lastFocused = document.activeElement;
    mobileMenu.classList.add("is-open");
    mobileMenu.setAttribute("aria-hidden", "false");
    menuToggle.setAttribute("aria-expanded", "true");
    menuToggle.setAttribute("aria-label", "Закрыть меню");
    document.body.classList.add("menu-open");
    if (menuClose) menuClose.focus();
  };

  const closeMenu = (restoreFocus = true) => {
    if (!mobileMenu || !menuToggle) return;
    mobileMenu.classList.remove("is-open");
    mobileMenu.setAttribute("aria-hidden", "true");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Открыть меню");
    document.body.classList.remove("menu-open");
    if (restoreFocus) {
      const target = lastFocused instanceof HTMLElement ? lastFocused : menuToggle;
      target.focus();
    }
  };

  if (menuToggle) menuToggle.addEventListener("click", openMenu);
  if (menuClose) menuClose.addEventListener("click", () => closeMenu());

  if (mobileMenu) {
    mobileMenu.querySelectorAll("a[href]").forEach((link) => {
      link.addEventListener("click", () => closeMenu(false));
    });

    mobileMenu.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        closeMenu();
        return;
      }
      if (event.key !== "Tab") return;

      const focusables = Array.from(
        mobileMenu.querySelectorAll("a[href], button:not([disabled])")
      ).filter((el) => el.offsetParent !== null);
      if (!focusables.length) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
  }

  /* ---------- Menu tabs ---------- */
  const tabButtons = Array.from(
    document.querySelectorAll('.menu-tabs [role="tab"]')
  );
  const panels = Array.from(document.querySelectorAll("[data-panel]"));

  const activateTab = (name) => {
    tabButtons.forEach((button) => {
      const active = button.dataset.tab === name;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-selected", String(active));
      button.tabIndex = active ? 0 : -1;
    });
    panels.forEach((panel) => {
      const active = panel.dataset.panel === name;
      panel.hidden = !active;
      panel.classList.toggle("is-active", active);
    });
  };

  const scrollToMenu = () => {
    const menuSection = document.getElementById("menu");
    if (!menuSection) return;
    menuSection.scrollIntoView({
      behavior: reduceMotion.matches ? "auto" : "smooth",
      block: "start",
    });
  };

  tabButtons.forEach((button) => {
    button.addEventListener("click", () => activateTab(button.dataset.tab));
  });

  tabButtons.forEach((button, index) => {
    button.addEventListener("keydown", (event) => {
      let nextIndex = null;

      if (event.key === "ArrowRight") {
        nextIndex = (index + 1) % tabButtons.length;
      } else if (event.key === "ArrowLeft") {
        nextIndex = (index - 1 + tabButtons.length) % tabButtons.length;
      } else if (event.key === "Home") {
        nextIndex = 0;
      } else if (event.key === "End") {
        nextIndex = tabButtons.length - 1;
      }

      if (nextIndex === null) return;
      event.preventDefault();
      const next = tabButtons[nextIndex];
      next.focus();
      activateTab(next.dataset.tab);
    });
  });

  document.querySelectorAll("[data-open-tab]").forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      const name = link.dataset.openTab;
      if (name) activateTab(name);
      scrollToMenu();
    });
  });

  /* ---------- Live open / closed status ---------- */
  const statusBlocks = document.querySelectorAll("[data-status]");

  const updateStatus = () => {
    if (!statusBlocks.length) return;

    let hour = 0;
    let minute = 0;
    try {
      const parts = new Intl.DateTimeFormat("ru-RU", {
        timeZone: "Europe/Moscow",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).formatToParts(new Date());
      hour = Number(parts.find((part) => part.type === "hour")?.value ?? 0);
      minute = Number(parts.find((part) => part.type === "minute")?.value ?? 0);
    } catch (error) {
      const now = new Date();
      hour = now.getHours();
      minute = now.getMinutes();
    }

    const minutes = hour * 60 + minute;
    const isOpen = minutes >= 7 * 60 + 30 && minutes < 22 * 60;
    const label = isOpen ? "Открыто до 22:00" : "Закрыто · откроемся в 07:30";

    statusBlocks.forEach((block) => {
      block.classList.toggle("is-closed", !isOpen);
      const text = block.querySelector("[data-status-text]");
      if (text) text.textContent = label;
    });
  };

  updateStatus();
  window.setInterval(updateStatus, 60_000);

  /* ---------- Saved drinks ---------- */
  const storageKey = "container-favorites";
  const readSaved = () => {
    try {
      const value = JSON.parse(window.localStorage.getItem(storageKey) || "[]");
      return Array.isArray(value) ? value : [];
    } catch (error) {
      return [];
    }
  };
  const writeSaved = (items) => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(items));
    } catch (error) {
      /* Storage may be unavailable — the UI still works for this visit. */
    }
  };

  let saved = readSaved();
  document.querySelectorAll(".heart").forEach((button) => {
    const id = button.dataset.id;
    if (!id) return;
    const pressed = saved.includes(id);
    button.setAttribute("aria-pressed", String(pressed));
    button.setAttribute(
      "aria-label",
      pressed ? "Убрать из сохранённых" : "Сохранить в избранное"
    );

    button.addEventListener("click", () => {
      const isPressed = button.getAttribute("aria-pressed") === "true";
      button.setAttribute("aria-pressed", String(!isPressed));
      button.setAttribute(
        "aria-label",
        !isPressed ? "Убрать из сохранённых" : "Сохранить в избранное"
      );

      saved = readSaved();
      if (isPressed) {
        saved = saved.filter((item) => item !== id);
      } else if (!saved.includes(id)) {
        saved.push(id);
      }
      writeSaved(saved);
    });
  });

  /* ---------- Gallery ---------- */
  const galleryTrack = document.querySelector("[data-gallery-track]");
  if (galleryTrack) {
    const step = () => Math.max(260, galleryTrack.clientWidth * 0.72);
    const scrollGallery = (direction) => {
      galleryTrack.scrollBy({
        left: direction * step(),
        behavior: reduceMotion.matches ? "auto" : "smooth",
      });
    };

    document.querySelector("[data-gallery-prev]")?.addEventListener("click", () => {
      scrollGallery(-1);
    });
    document.querySelector("[data-gallery-next]")?.addEventListener("click", () => {
      scrollGallery(1);
    });
  }

  /* ---------- Reveal on scroll ---------- */
  const revealItems = Array.from(document.querySelectorAll("[data-reveal]"));

  if (
    revealItems.length &&
    "IntersectionObserver" in window &&
    !reduceMotion.matches
  ) {
    revealItems.forEach((item) => item.classList.add("reveal-init"));

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );

    revealItems.forEach((item) => observer.observe(item));
  }
})();
