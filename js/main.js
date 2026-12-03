/* White Cakes
   Edit contact details and the form endpoint here only. */
const WA_TEXT = encodeURIComponent("Hi White Cakes, I'd like to order a cake");

const SITE = {
  whatsappDisplay: "+63 947 438 2632",
  whatsappUrl: "https://wa.me/639474382632",
  whatsappOrderUrl: "https://wa.me/639474382632?text=" + WA_TEXT,
  formUrl: "https://formspree.io/f/xjywgqvq",
  email: "info@thewhitecakes.com",
  instagram: "https://www.instagram.com/thewhitecakescebu/",
  facebook: "https://www.facebook.com/thewhitecakes/",
  messenger: "https://m.me/thewhitecakes"
};

(function () {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  document.querySelectorAll("[data-wa]").forEach(function (link) {
    const usePrefill = link.classList.contains("btn");
    let customMessage = false;
    try { customMessage = new URL(link.href, location.href).searchParams.has("text"); } catch (_) {}
    if (!customMessage) link.href = usePrefill ? SITE.whatsappOrderUrl : SITE.whatsappUrl;
  });

  document.querySelectorAll("[data-wa-label]").forEach(function (node) {
    node.textContent = SITE.whatsappDisplay;
  });

  document.querySelectorAll("[data-ig]").forEach(function (link) {
    link.href = SITE.instagram;
  });

  document.querySelectorAll("[data-fb]").forEach(function (link) {
    link.href = SITE.facebook;
  });

  document.querySelectorAll("[data-messenger]").forEach(function (link) {
    link.href = SITE.messenger;
  });

  const footerLinks = document.querySelector(".site-footer .footer-links");
  if (footerLinks) {
    const footerInner = footerLinks.closest(".section-inner");
    if (footerInner && !footerInner.querySelector(".footer-invite")) {
      const language = document.documentElement.lang.toLowerCase();
      const copy = language.startsWith("ceb")
        ? { label: "PARA SA IMONG SELEBRASYON", title: "Maghimo ta og cake nga espesyal.", text: "Ipaambit ang petsa ug ideya; tabangan ka namo sa detalye.", order: "Mag-order og cake", chat: "WhatsApp", messenger: "Messenger" }
        : language.startsWith("tl") || language.startsWith("fil")
          ? { label: "PARA SA SELEBRASYON MO", title: "Gawin nating espesyal ang cake mo.", text: "Ibahagi ang petsa at ideya para maayos natin ang detalye.", order: "Mag-order ng cake", chat: "WhatsApp", messenger: "Messenger" }
        : { label: "MADE FOR YOUR MOMENTS", title: "Let’s make the cake part lovely.", text: "Share your date and idea; we’ll help shape the details.", order: "Plan your cake", chat: "Chat on WhatsApp", messenger: "Messenger" };
      const invite = document.createElement("section");
      invite.className = "footer-invite";
      invite.setAttribute("aria-label", copy.label);
      const label = document.createElement("p");
      label.className = "footer-invite-label";
      label.textContent = copy.label;
      const title = document.createElement("h2");
      title.textContent = copy.title;
      const text = document.createElement("p");
      text.className = "footer-invite-text";
      text.textContent = copy.text;
      const actions = document.createElement("div");
      actions.className = "footer-invite-actions";
      const order = document.createElement("a");
      order.className = "footer-invite-order";
      order.href = "/order/";
      order.textContent = copy.order;
      const chat = document.createElement("a");
      chat.className = "footer-invite-chat";
      chat.href = SITE.whatsappOrderUrl;
      chat.textContent = copy.chat;
      chat.rel = "noopener noreferrer";
      const messenger = document.createElement("a");
      messenger.className = "footer-invite-chat";
      messenger.href = SITE.messenger;
      messenger.textContent = copy.messenger || "Messenger";
      messenger.rel = "noopener noreferrer";
      actions.append(order, chat, messenger);
      invite.append(label, title, text, actions);
      footerInner.insertBefore(invite, footerLinks);
    }
    [
      { key: "wa", href: SITE.whatsappUrl, label: "WhatsApp · " + SITE.whatsappDisplay },
      { key: "messenger", href: SITE.messenger, label: "Messenger" },
      { key: "fb", href: SITE.facebook, label: "Facebook" },
      { key: "ig", href: SITE.instagram, label: "Instagram" }
    ].forEach(function (item) {
      const existing = Array.from(footerLinks.querySelectorAll("a")).some(function (link) {
        return link.href.indexOf(item.href) === 0;
      });
      if (existing) return;
      const listItem = document.createElement("li");
      const link = document.createElement("a");
      link.href = item.href;
      link.textContent = item.label;
      link.setAttribute("data-" + item.key, "");
      if (item.key !== "wa") {
        link.target = "_blank";
        link.rel = "noopener noreferrer";
      }
      listItem.appendChild(link);
      footerLinks.appendChild(listItem);
    });
  }

  function linkToOrderPage(link) {
    const target = new URL(link.href);
    if (target.origin === location.origin && /^\/(index\.html)?$/.test(target.pathname) && target.hash === "#order") {
      link.href = "/order/";
    }
  }

  const headerOrder = document.querySelector("a.header-cta[href]");
  if (headerOrder) linkToOrderPage(headerOrder);

  const productPhoto = document.querySelector(".article > .landing-figure");
  if (productPhoto) {
    const article = productPhoto.parentElement;
    const earlyActions = article.querySelector(".bento-order-actions");
    const closingActions = article.querySelector(".article-end .hero-actions");
    if (earlyActions || closingActions) {
      const introActions = document.createElement("div");
      introActions.className = "article-hero-actions";
      if (earlyActions) {
        const note = earlyActions.nextElementSibling;
        introActions.appendChild(earlyActions);
        if (note?.classList.contains("cta-note")) introActions.appendChild(note);
      } else {
        introActions.appendChild(closingActions.cloneNode(true));
      }
      introActions.querySelectorAll("a[href]").forEach(linkToOrderPage);
      productPhoto.after(introActions);
    }
  }

  if (!document.body.classList.contains("order-page")) {
    let dock = document.querySelector(".dock");
    if (!dock) {
      dock = document.createElement("nav");
      dock.className = "dock";
      dock.setAttribute("aria-label", "Quick actions");

      const order = document.createElement("a");
      order.href = "/order/";
      const language = document.documentElement.lang.split("-")[0];
      order.textContent = { ceb: "Mag-order", tl: "Umorder", fil: "Umorder" }[language] || "Order";

      const whatsapp = document.createElement("a");
      whatsapp.href = SITE.whatsappOrderUrl;
      whatsapp.textContent = "WhatsApp";
      whatsapp.rel = "noopener noreferrer";

      dock.append(order, whatsapp);
      document.body.appendChild(dock);
    }
    dock.classList.add("quick-dock");
  }

  const header = document.getElementById("site-header");
  if (header) {
    const onScroll = function () {
      const scrollTop = Math.max(0, window.scrollY || 0);
      const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
      header.classList.toggle("is-scrolled", scrollTop > 40);
      header.style.setProperty("--header-progress", String(scrollableHeight > 0 ? Math.min(scrollTop / scrollableHeight, 1) : 0));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
  }

  const navToggle = document.querySelector(".nav-toggle");
  const primaryNav = document.getElementById("primary-nav");
  if (navToggle && primaryNav) {
    const menuContainer = navToggle.parentElement.querySelector(".header-end");
    const closeMenu = function (restoreFocus) {
      if (!document.body.classList.contains("is-menu-open")) return;
      document.body.classList.remove("is-menu-open");
      navToggle.setAttribute("aria-expanded", "false");
      navToggle.textContent = "Menu";
      if (restoreFocus) navToggle.focus();
    };
    navToggle.addEventListener("click", function () {
      if (document.body.classList.contains("is-menu-open")) {
        closeMenu(true);
      } else {
        document.body.classList.add("is-menu-open");
        navToggle.setAttribute("aria-expanded", "true");
        navToggle.textContent = "Close";
        const firstLink = primaryNav.querySelector("a");
        if (firstLink) firstLink.focus();
      }
    });
    if (menuContainer) menuContainer.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () { closeMenu(false); });
    });
    document.addEventListener("keydown", function (event) {
      if (!document.body.classList.contains("is-menu-open")) return;
      if (event.key === "Escape") {
        event.preventDefault();
        closeMenu(true);
      } else if (event.key === "Tab" && menuContainer) {
        const visibleLinks = Array.from(menuContainer.querySelectorAll("a")).filter(function (link) {
          return link.getClientRects().length > 0;
        });
        const first = navToggle;
        const last = visibleLinks[visibleLinks.length - 1] || navToggle;
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault(); last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault(); first.focus();
        }
      }
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth >= 1100) closeMenu(false);
    });
  }

  const cake = document.querySelector("[data-parallax]");
  if (cake && !reduceMotion) {
    let ticking = false;
    window.addEventListener("scroll", function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        const shift = Math.min(window.scrollY * 0.08, 28);
        cake.style.transform = "translate3d(0," + shift.toFixed(2) + "px,0)";
        ticking = false;
      });
    }, { passive: true });
  }

  const form = document.getElementById("order-form");
  if (!form) return;

  form.action = SITE.formUrl;

  const cakeSelect = document.getElementById("cake");
  const sizeSelect = document.getElementById("size");

  function setSelect(select, value) {
    if (!select || !value) return;
    for (let i = 0; i < select.options.length; i++) {
      const option = select.options[i];
      if (option.value === value || option.text === value) {
        select.value = option.value;
        return;
      }
    }
  }

  function preselect(cake, size) {
    setSelect(cakeSelect, cake);
    if (size) setSelect(sizeSelect, size);
    else if (sizeSelect) sizeSelect.value = "";
  }

  document.querySelectorAll("[data-order-cake]").forEach(function (link) {
    link.addEventListener("click", function () {
      preselect(link.getAttribute("data-order-cake"), link.getAttribute("data-order-size"));
    });
  });

  const params = new URLSearchParams(window.location.search);
  if (params.get("cake") || params.get("size")) {
    preselect(params.get("cake"), params.get("size"));
  }

  const dateInput = document.getElementById("date-needed");
  const addressWrap = document.getElementById("address-field");
  const addressInput = document.getElementById("address");
  const status = document.getElementById("form-status");
  const submitBtn = form.querySelector('button[type="submit"]');
  let sending = false;

  function isoDate(date) {
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return date.getFullYear() + "-" + month + "-" + day;
  }

  function applyMinDate() {
    const min = new Date();
    min.setHours(12, 0, 0, 0);
    min.setDate(min.getDate() + 3);
    dateInput.min = isoDate(min);
  }

  function syncDateValidity() {
    if (dateInput.value && dateInput.value < dateInput.min) {
      dateInput.setCustomValidity("Please choose a date at least 3 days from today.");
    } else {
      dateInput.setCustomValidity("");
    }
  }

  function syncFulfillment() {
    const selected = form.querySelector('input[name="fulfillment"]:checked');
    const delivery = selected && selected.value === "delivery";
    addressWrap.hidden = !delivery;
    addressInput.required = delivery;
    addressInput.disabled = !delivery;
  }

  applyMinDate();
  syncDateValidity();
  syncFulfillment();

  dateInput.addEventListener("input", syncDateValidity);
  dateInput.addEventListener("change", syncDateValidity);
  form.querySelectorAll('input[name="fulfillment"]').forEach(function (radio) {
    radio.addEventListener("change", syncFulfillment);
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    if (sending) return;

    applyMinDate();
    syncDateValidity();
    syncFulfillment();

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    sending = true;
    submitBtn.disabled = true;
    submitBtn.textContent = "Sending…";
    status.textContent = "";
    status.className = "form-status";

    fetch(SITE.formUrl, {
      method: "POST",
      body: new FormData(form),
      headers: { Accept: "application/json" }
    })
      .then(function (response) {
        if (!response.ok) throw new Error("Form was not accepted");
        if (window.WCAnalytics) window.WCAnalytics.track("generate_lead", { form_name: "homepage_order" });
        form.classList.add("is-sent");
        status.className = "form-status is-ok";
        status.textContent = "Thank you — we'll confirm your order within 24 hours.";
        status.tabIndex = -1;
        status.focus();
      })
      .catch(function () {
        sending = false;
        submitBtn.disabled = false;
        submitBtn.textContent = "Send order";
        status.className = "form-status is-error";
        status.textContent = "We couldn’t send your order. Your details are still here — please try again, or message us on WhatsApp.";
      });
  });
})();
