/* Mobile order wizard + live cake preview — White Cakes */
(function () {
  const WA_BASE = "https://wa.me/639474382632?text=";
  // Use the public page username used by the site's other Messenger links.
  const MESSENGER_URL = "https://m.me/thewhitecakes";
  const MESSENGER_WEB_URL = "https://www.messenger.com/t/thewhitecakes";
  const FORM_URL = "https://formspree.io/f/xjywgqvq";

  const CAKES = {
    marble: {
      label: "Signature Marble",
      formValue: "Signature Marble",
      image: "/assets/signature-marble-cake-cebu.webp",
      w: 800,
      h: 800,
      sizes: ['6"', '8"'],
      defaultSize: '6"',
      messageTop: "34%",
      caption: "6-inch ivory marble · shell border · one rose",
    },
    bouquet: {
      label: "Bouquet Cake",
      formValue: "Bouquet Cake",
      image: "/assets/bouquet-cake-pink-wrapper-cebu.webp",
      w: 1200,
      h: 1607,
      sizes: ['6"', '8"'],
      defaultSize: '6"',
      messageTop: "28%",
      caption: "Piped rosettes · bouquet wrap",
    },
    bento: {
      label: "Bento",
      formValue: "Bento",
      image: "/assets/bento-cake-cebu.webp",
      w: 800,
      h: 800,
      sizes: ['Bento 4"'],
      defaultSize: 'Bento 4"',
      messageTop: "38%",
      caption: '4-inch · shells · ribbon · one rose',
    },
    custom: {
      label: "Custom",
      formValue: "Custom",
      image: "/assets/signature-marble-cake-cebu.webp",
      w: 800,
      h: 800,
      sizes: ['6"', '8"', 'Bento 4"'],
      defaultSize: '6"',
      messageTop: "34%",
      caption: "Your brief · send a reference photo",
    },
  };

  const FLAVOR_ACCENTS = {
    Chocolate: "#5c4033",
    Vanilla: "#f8f4ec",
    Ube: "#9b7bb8",
    Mango: "#e8a54b",
    "Red Velvet": "#a63d4a",
  };

  const ALIASES = {
    "signature marble": "marble",
    marble: "marble",
    "bouquet cake": "bouquet",
    bouquet: "bouquet",
    bento: "bento",
    custom: "custom",
  };

  const state = {
    step: 1,
    cakeKey: "",
    size: "",
    flavor: "Vanilla",
    quantity: "1",
    occasion: "",
    cakeMessage: "",
    date: "",
    name: "",
    phone: "",
    email: "",
    contactMethod: "WhatsApp",
    fulfillment: "pickup",
    address: "",
    notes: "",
    icing: "Ivory",
    accent: "Blush",
    designDescription: "",
  };

  const root = document.getElementById("order-wizard");
  if (!root) return;

  const preview = document.getElementById("order-preview");
  const palette = {
    Ivory: ["#f4eadb", "#c9b7a2"], Blush: ["#efc9c6", "#bf8989"],
    Lavender: ["#d8cce3", "#a08eb4"], Sage: ["#cbd9c9", "#90a890"],
    Blue: ["#c8d9e4", "#8ca8b9"]
  };
  // The cutouts use the same canvas; each style has its own frosting area and decoration placement.
  const layouts = {
    marble: { clip: "M66 95 C66 56 143 29 240 29 C337 29 406 56 406 95 L406 316 C406 348 330 372 240 372 C150 372 66 348 66 316 Z", messageY: 235 },
    custom: { clip: "M86 75 C86 37 155 15 235 15 C315 15 383 37 383 75 L383 320 C383 355 315 383 235 383 C155 383 86 355 86 320 Z", messageY: 235 },
    bouquet: { clip: "M115 128 C115 96 168 74 235 74 C302 74 350 96 350 128 L350 185 Q330 201 300 215 Q270 225 235 225 Q200 225 170 215 Q140 201 115 185 Z", messageX: 299, messageY: 101, messageSize: 10, lineLength: 14 },
    bento: { clip: "M125 156 C125 123 175 100 235 100 C295 100 344 123 344 156 L344 280 C344 306 295 329 235 329 C175 329 125 306 125 280 Z", messageY: 245 }
  };
  const previewCaption = document.getElementById("preview-caption");
  const previewMessage = document.getElementById("preview-message");
  const previewFlavor = document.getElementById("preview-flavor");
  const previewSize = document.getElementById("preview-size");
  const progress = document.getElementById("order-progress");
  const stepCount = document.getElementById("order-step-count");
  const status = document.getElementById("wizard-status");
  const form = document.getElementById("order-wizard-form");
  const btnBack = document.getElementById("wizard-back");
  const btnNext = document.getElementById("wizard-next");
  const contactActions = document.getElementById("order-contact-actions");
  const contactActionButtons = root.querySelectorAll("[data-contact-action]");
  const handoff = document.getElementById("order-handoff");
  const handoffStatus = document.getElementById("order-handoff-status");
  const handoffLink = document.getElementById("order-handoff-link");
  const messengerFallback = document.getElementById("messenger-fallback");
  const messengerCopy = document.getElementById("messenger-order-copy");
  const messengerCopyButton = document.getElementById("messenger-copy");
  const stepPanels = root.querySelectorAll("[data-step-panel]");
  const photoInput = document.getElementById("wizard-photo");
  const photoSelected = document.getElementById("photo-selected");
  const photoSelectedName = document.getElementById("photo-selected-name");
  const photoRemove = document.getElementById("photo-remove");
  const descriptionInput = document.getElementById("wizard-design-description");
  const dateInput = document.getElementById("wizard-date");
  const occasionInput = document.getElementById("wizard-occasion");
  const quantityInput = document.getElementById("wizard-quantity");
  const addressField = document.getElementById("wizard-address-field");
  const addressInput = document.getElementById("wizard-address");
  const island = document.getElementById("cake-island");
  const islandTrigger = document.getElementById("cake-island-trigger");
  const islandDetails = document.getElementById("cake-island-details");
  const islandThumb = document.getElementById("cake-island-thumb");
  const islandLarge = document.getElementById("cake-island-large");
  const islandName = document.getElementById("cake-island-name");
  const islandStep = document.getElementById("cake-island-step");
  const islandProgress = document.getElementById("cake-island-progress");
  const islandSummary = document.getElementById("cake-island-summary");
  const islandSelections = document.getElementById("cake-island-selections");
  const previewWrap = root.querySelector(".order-preview-wrap");
  const stepNames = ["Cake", "Date & design", "Your details"];

  function cakeFromParam(raw) {
    if (!raw) return "";
    const key = ALIASES[String(raw).trim().toLowerCase()];
    return key && CAKES[key] ? key : "";
  }

  function minDate() {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Manila", year: "numeric", month: "2-digit", day: "2-digit"
    }).formatToParts(new Date());
    const get = function (type) { return Number(parts.find(function (part) { return part.type === type; }).value); };
    const date = new Date(Date.UTC(get("year"), get("month") - 1, get("day") + 3));
    return date.toISOString().slice(0, 10);
  }

  function summaryText() {
    const c = CAKES[state.cakeKey];
    const lines = [
      "Hi White Cakes, I'd like to order a cake.",
      c ? "Cake: " + c.formValue : "",
      "Quantity: " + state.quantity,
      state.size ? "Size: " + state.size : "",
      state.flavor ? "Flavor: " + state.flavor : "",
      "Buttercream color: " + state.icing,
      "Decoration color: " + state.accent,
      state.designDescription.trim() ? "Cake design: " + state.designDescription.trim() : "",
      state.cakeMessage ? "Message on cake: " + state.cakeMessage : "",
      state.occasion ? "Occasion: " + state.occasion : "",
      state.date ? "Date needed: " + state.date : "",
      "Fulfillment: " + state.fulfillment,
      state.fulfillment === "delivery" && state.address ? "Address: " + state.address : "",
      state.name ? "Name: " + state.name : "",
      state.phone ? "Phone: " + state.phone : "",
      state.email ? "Email: " + state.email : "",
      photoInput && photoInput.files.length ? "Reference photo: uploaded with my website request; I can attach it here too." : "",
      state.notes ? "Notes: " + state.notes : "",
      "Please confirm availability and the final price before payment.",
    ].filter(Boolean);
    return lines.join("\n");
  }

  function updateIsland() {
    if (!island) return;
    const cake = state.cakeKey ? CAKES[state.cakeKey] : null;
    const image = "/assets/designer-" + (state.cakeKey || "custom") + ".webp";
    islandThumb.src = image;
    islandLarge.src = image;
    islandLarge.alt = (cake ? cake.label : "Custom") + " cake preview";
    islandName.textContent = cake ? cake.label : "Your cake";
    islandStep.textContent = "Step " + state.step + " · " + stepNames[state.step - 1];
    islandProgress.style.width = (state.step / stepNames.length * 100) + "%";
    islandSummary.textContent = cake ? cake.label + " · " + state.icing + " buttercream" : "Choose a style to start your cake.";
    islandSelections.textContent = [state.size, state.flavor, state.cakeMessage && "“" + state.cakeMessage + "”"].filter(Boolean).join(" · ") || "Your colours and choices appear here.";
  }

  function updateIslandVisibility() {
    if (!island || !previewWrap) return;
    const onMobile = window.matchMedia("(max-width: 759px)").matches;
    const previewPassed = previewWrap.getBoundingClientRect().bottom < 84;
    const wizardInView = root.getBoundingClientRect().bottom > 84 && root.getBoundingClientRect().top < window.innerHeight;
    island.hidden = !onMobile || !wizardInView || !(state.step > 1 || previewPassed);
  }

  function updatePreview() {
    const c = state.cakeKey ? CAKES[state.cakeKey] : null;
    const icing = palette[state.icing];
    const accent = palette[state.accent];
    const key = state.cakeKey || "custom";
    const layout = layouts[key];
    preview.querySelectorAll(".base-image").forEach(function (image) {
      image.setAttribute("href", "/assets/designer-" + key + ".webp");
    });
    preview.querySelector("#icing-outline").setAttribute("d", layout.clip);
    const messageX = layout.messageX || 240;
    previewMessage.setAttribute("x", String(messageX));
    previewMessage.setAttribute("y", String(layout.messageY));
    previewMessage.style.fontSize = (layout.messageSize || 15) + "px";
    preview.querySelector("svg").setAttribute("aria-label", (c ? c.label : "Cake") + ", " + state.icing + " buttercream, illustrated preview");
    preview.style.setProperty("--icing", icing[0]);
    preview.style.setProperty("--icing-tint", state.icing === "Ivory" ? "0" : ".75");
    preview.style.setProperty("--icing-shadow", icing[1]);
    preview.style.setProperty("--accent", accent[0]);
    preview.style.setProperty("--accent-shadow", accent[1]);
    if (previewCaption) previewCaption.textContent = c ? c.label + " · your design" : "Your cake, your way";
    if (previewMessage) {
      const words = state.cakeMessage.trim().split(/\s+/).filter(Boolean);
      const lines = [];
      const lineLength = layout.lineLength || 22;
      words.forEach(function (word) {
        let rest = word;
        while (rest.length > lineLength) {
          lines.push(rest.slice(0, lineLength));
          rest = rest.slice(lineLength);
        }
        if (!rest) return;
        const last = lines.length - 1;
        if (last >= 0 && (lines[last] + " " + rest).length <= lineLength) lines[last] += " " + rest;
        else lines.push(rest);
      });
      previewMessage.replaceChildren();
      const maxLines = 5;
      const visibleLines = lines.slice(0, maxLines);
      if (lines.length > maxLines) visibleLines[maxLines - 1] = visibleLines[maxLines - 1].slice(0, lineLength - 1) + "…";
      visibleLines.forEach(function (line, index) {
        const part = document.createElementNS("http://www.w3.org/2000/svg", "tspan");
        part.setAttribute("x", String(messageX));
        part.setAttribute("dy", index ? "1.05em" : "0");
        part.textContent = line;
        previewMessage.appendChild(part);
      });
    }
    if (previewFlavor) {
      if (state.flavor) {
        previewFlavor.hidden = false;
        previewFlavor.textContent = state.flavor + " inside";
        previewFlavor.style.setProperty("--flavor-accent", FLAVOR_ACCENTS[state.flavor] || "var(--dust)");
      } else {
        previewFlavor.hidden = true;
      }
    }
    if (previewSize) {
      previewSize.textContent = state.size || "";
      previewSize.hidden = !state.size;
    }
    root.dataset.cake = state.cakeKey || "none";
    root.dataset.cakeSize = state.size === '8"' ? "large" : (state.size === 'Bento 4"' && state.cakeKey !== "bento" ? "small" : "regular");
    root.dataset.flavor = state.flavor ? state.flavor.toLowerCase().replace(/\s+/g, "-") : "";
    updateIsland();
  }

  function renderSizes() {
    const wrap = document.getElementById("size-options");
    const hint = document.getElementById("size-hint");
    if (!wrap) return;
    if (!state.cakeKey) {
      wrap.replaceChildren();
      if (hint) hint.textContent = "Choose a cake style first to see available sizes.";
      return;
    }
    if (hint) hint.textContent = "Available for " + CAKES[state.cakeKey].label + ".";
    const sizes = CAKES[state.cakeKey].sizes;
    wrap.innerHTML = "";
    sizes.forEach(function (sz) {
      const label = document.createElement("label");
      label.className = "pick-btn" + (state.size === sz ? " is-selected" : "");
      const input = document.createElement("input");
      input.type = "radio";
      input.name = "size_pick";
      input.value = sz;
      input.checked = state.size === sz;
      input.addEventListener("change", function () {
        state.size = sz;
        wrap.querySelectorAll(".pick-btn").forEach(function (el) {
          el.classList.toggle("is-selected", el.contains(input) && input.checked);
        });
        updatePreview();
        syncFormFields();
      });
      label.appendChild(input);
      label.appendChild(document.createTextNode(sz));
      wrap.appendChild(label);
    });
  }

  function updateProgress() {
    progress.querySelectorAll("[data-step-dot]").forEach(function (dot) {
      const step = Number(dot.dataset.stepDot);
      const button = dot.querySelector(".step-jump");
      dot.classList.toggle("is-active", step === state.step);
      dot.classList.toggle("is-done", step < state.step);
      if (step === state.step) button.setAttribute("aria-current", "step");
      else button.removeAttribute("aria-current");
      button.disabled = sending || step >= state.step;
    });
    contactActionButtons.forEach(function (link) { link.setAttribute("aria-disabled", String(sending)); });
  }

  function setStep(n, shouldScroll) {
    if (islandTrigger && islandTrigger.getAttribute("aria-expanded") === "true") {
      islandTrigger.setAttribute("aria-expanded", "false");
      islandDetails.hidden = true;
      island.classList.remove("is-expanded");
    }
    state.step = Math.max(1, Math.min(stepNames.length, n));
    stepPanels.forEach(function (panel) {
      const s = Number(panel.getAttribute("data-step-panel"));
      panel.hidden = s !== state.step;
    });
    updateProgress();
    if (stepCount) stepCount.textContent = "Step " + state.step + " of " + stepNames.length + " · " + stepNames[state.step - 1];
    btnBack.hidden = state.step === 1;
    const isContactStep = state.step === stepNames.length;
    btnNext.hidden = isContactStep;
    contactActions.hidden = !isContactStep;
    btnNext.textContent = "Continue";
    btnNext.type = "button";
    if (handoff) handoff.hidden = true;
    root.setAttribute("data-step", String(state.step));
    if (state.step === stepNames.length) updateReview();
    updateIsland();
    updateIslandVisibility();
    if (shouldScroll !== false) {
      const heading = root.querySelector("[data-step-panel]:not([hidden]) .order-step-title");
      heading.setAttribute("tabindex", "-1");
      heading.focus({ preventScroll: true });
      const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (window.matchMedia("(max-width: 759px)").matches) {
        const main = root.querySelector(".order-wizard-main");
        const topOffset = parseFloat(window.getComputedStyle(main).scrollMarginTop) || 160;
        const targetTop = window.scrollY + main.getBoundingClientRect().top - topOffset;
        window.scrollTo({ top: Math.max(0, targetTop), behavior: smooth ? "smooth" : "instant" });
      } else {
        heading.scrollIntoView({ block: "start", behavior: smooth ? "smooth" : "instant" });
      }
    }
  }

  if (islandTrigger && islandDetails) {
    islandTrigger.addEventListener("click", function () {
      const expanded = islandTrigger.getAttribute("aria-expanded") === "true";
      islandTrigger.setAttribute("aria-expanded", String(!expanded));
      islandDetails.hidden = expanded;
      island.classList.toggle("is-expanded", !expanded);
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && islandTrigger.getAttribute("aria-expanded") === "true") {
        islandTrigger.setAttribute("aria-expanded", "false");
        islandDetails.hidden = true;
        island.classList.remove("is-expanded");
        islandTrigger.focus();
      }
    });
  }

  function syncFormFields() {
    if (!form) return;
    const set = function (name, val) {
      const el = form.elements.namedItem(name);
      if (el && "value" in el) el.value = val || "";
    };
    const c = state.cakeKey ? CAKES[state.cakeKey] : null;
    set("cake", c ? c.formValue : "");
    set("size", state.size);
    set("flavor", state.flavor);
    set("quantity", state.quantity);
    set("occasion", state.occasion);
    set("message", state.cakeMessage);
    set("date", state.date);
    set("name", state.name);
    set("phone", state.phone);
    set("contact_method", state.contactMethod);
    set("email", state.email);
    set("fulfillment", state.fulfillment);
    set("address", state.fulfillment === "delivery" ? state.address : "");
    set("notes", state.notes);
    set("icing_color", state.icing);
    set("decoration_color", state.accent);
    if (state.step === stepNames.length) updateReview();
  }

  function updateReview() {
    const review = document.getElementById("order-review");
    const compact = document.getElementById("order-review-summary");
    if (!review || !compact) return;
    const cake = CAKES[state.cakeKey];
    const details = {
      cake: cake ? cake.label : "",
      quantity: state.quantity + (state.quantity === "1" ? " cake" : " cakes"),
      serving: [state.size, state.flavor].filter(Boolean).join(" · "),
      colors: state.icing + " buttercream · " + state.accent + " decorations",
      occasion: state.occasion || "Not specified",
      date: state.date && new Date(state.date + "T12:00:00Z").toLocaleDateString("en-PH", {
        day: "numeric", month: "long", year: "numeric", timeZone: "UTC"
      }),
      design: state.designDescription.trim() || (photoInput.files && photoInput.files.length ? "Photo: " + photoInput.files[0].name : (state.cakeKey === "custom" ? "Reference needed" : "No extra reference")),
      message: state.cakeMessage.trim() || "None",
      fulfillment: state.fulfillment === "delivery" ? "Delivery · " + state.address : "Pickup",
      contact: state.contactMethod,
    };
    review.querySelectorAll("[data-review]").forEach(function (value) {
      value.textContent = details[value.dataset.review];
      value.parentElement.hidden = !value.textContent || value.textContent === "None";
    });
    compact.textContent = [details.cake, details.quantity, details.serving, details.date].filter(Boolean).join(" · ");
  }

  function hasDesignBrief() {
    return Boolean(state.designDescription.trim() || (photoInput.files && photoInput.files.length));
  }

  function showError(message, field) {
    status.textContent = message;
    status.className = "form-status is-error";
    if (field) {
      field.setAttribute("aria-invalid", "true");
      field.focus({ preventScroll: true });
      field.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    return false;
  }

  function showBriefError() {
    showError("For a Custom cake, add a reference photo or describe your design.", descriptionInput);
  }

  function validateStep() {
    if (state.step === 1) {
      if (!state.cakeKey) return showError("Choose a cake style to continue.", root.querySelector("[data-pick-cake]"));
      if (!state.size) return showError("Choose a size for your cake.", document.querySelector("#size-options input"));
      if (!state.flavor) return showError("Choose a flavor.", document.querySelector('[name="flavor_ui"]'));
    }
    if (state.step === 2) {
      dateInput.min = minDate();
      if (!state.date) return showError("Choose the date you need your cake.", dateInput);
      if (state.date < dateInput.min) return showError("Choose a date at least 3 days from today.", dateInput);
      const image = photoInput.files && photoInput.files[0];
      if (image && image.size > 25 * 1024 * 1024) return showError("That photo is over 25 MB. Choose a smaller image and try again.", photoInput);
      if (image && image.type && !image.type.startsWith("image/")) return showError("Please choose an image file for your cake reference.", photoInput);
      if (state.cakeKey === "custom" && !hasDesignBrief()) {
        showBriefError();
        return false;
      }
    }
    if (state.step === 3) {
      const nameInput = document.getElementById("wizard-name");
      const phoneInput = document.getElementById("wizard-phone");
      if (!state.name.trim()) return showError("Add your name so we know who to reply to.", nameInput);
      const digitCount = state.phone.replace(/\D/g, "").length;
      if (digitCount < 7 || digitCount > 15) return showError("Enter a valid mobile number with its country code.", phoneInput);
      if (state.fulfillment === "delivery" && !state.address.trim()) return showError("Add your full delivery address, including barangay and a nearby landmark.", addressInput);
    }
    status.textContent = "";
    status.className = "form-status";
    return true;
  }

  /* Step 1: cake cards */
  root.querySelectorAll("[data-pick-cake]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      state.cakeKey = btn.getAttribute("data-pick-cake");
      const c = CAKES[state.cakeKey];
      state.size = c.sizes.includes(state.size) ? state.size : c.defaultSize;
      root.querySelectorAll("[data-pick-cake]").forEach(function (b) {
        b.classList.toggle("is-selected", b === btn);
        b.setAttribute("aria-pressed", String(b === btn));
      });
      renderSizes();
      updatePreview();
      syncFormFields();
    });
  });

  root.querySelectorAll('[name="icing_pick"], [name="accent_pick"]').forEach(function (input) {
    input.addEventListener("change", function () {
      if (input.name === "icing_pick") state.icing = input.value;
      if (input.name === "accent_pick") state.accent = input.value;
      updatePreview();
      syncFormFields();
    });
  });

  /* Use change events so mouse, touch and keyboard all follow the same path. */
  root.querySelectorAll("[data-pick-flavor]").forEach(function (el) {
    const input = el.querySelector("input");
    input.value = el.getAttribute("data-pick-flavor");
    input.addEventListener("change", function () {
      if (!input.checked) return;
      state.flavor = input.value;
      root.querySelectorAll("[data-pick-flavor]").forEach(function (item) {
        item.classList.toggle("is-selected", item.querySelector("input").checked);
      });
      updatePreview();
      syncFormFields();
    });
  });

  const msgInput = document.getElementById("wizard-cake-message");
  if (msgInput) {
    msgInput.addEventListener("input", function () {
      state.cakeMessage = msgInput.value.slice(0, 80);
      updatePreview();
      syncFormFields();
    });
  }

  if (dateInput) {
    dateInput.min = minDate();
    dateInput.addEventListener("change", function () {
      state.date = dateInput.value;
      syncFormFields();
    });
  }

  occasionInput.addEventListener("change", function () {
    state.occasion = occasionInput.value;
    syncFormFields();
  });

  quantityInput.addEventListener("change", function () {
    state.quantity = quantityInput.value;
    syncFormFields();
  });

  function updatePhotoSelection() {
    const file = photoInput.files && photoInput.files[0];
    if (!file) {
      photoSelected.hidden = true;
      photoSelectedName.textContent = "";
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      photoInput.value = "";
      updatePhotoSelection();
      showError("That photo is over 25 MB. Choose a smaller image and try again.", photoInput);
      return;
    }
    const sizeInMb = Math.max(0.1, file.size / (1024 * 1024)).toFixed(1);
    photoSelectedName.textContent = file.name + " · " + sizeInMb + " MB";
    photoSelected.hidden = false;
    if (status.classList.contains("is-error")) {
      status.textContent = "";
      status.className = "form-status";
    }
  }
  photoInput.addEventListener("change", function () {
    updatePhotoSelection();
    updateBrief();
  });
  photoRemove.addEventListener("click", function () {
    photoInput.value = "";
    updatePhotoSelection();
    updateBrief();
    photoInput.focus();
  });

  root.querySelectorAll('[name="fulfillment_pick"]').forEach(function (radio) {
    radio.addEventListener("change", function () {
      state.fulfillment = radio.value;
      root.querySelectorAll('[name="fulfillment_pick"]').forEach(function (item) {
        item.closest("label").classList.toggle("is-selected", item.checked);
      });
      addressField.hidden = radio.value !== "delivery";
      addressInput.required = radio.value === "delivery";
      syncFormFields();
    });
  });

  ["wizard-name", "wizard-phone", "wizard-notes", "wizard-address"].forEach(
    function (id) {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener("input", function () {
        if (id === "wizard-name") state.name = el.value;
        if (id === "wizard-phone") state.phone = el.value;
        if (id === "wizard-notes") state.notes = el.value;
        if (id === "wizard-address") state.address = el.value;
        syncFormFields();
      });
    }
  );


  function goBack(step) {
    if (sending) return;
    status.textContent = "";
    status.className = "form-status";
    setStep(step);
  }

  btnBack.addEventListener("click", function () {
    goBack(state.step - 1);
  });

  progress.querySelectorAll(".step-jump").forEach(function (button) {
    button.addEventListener("click", function () {
      goBack(Number(button.parentElement.dataset.stepDot));
    });
  });

  btnNext.addEventListener("click", function () {
    if (!validateStep()) return;
    if (state.step === 1) renderSizes();
    setStep(state.step + 1);
  });

  contactActionButtons.forEach(function (button) {
    button.addEventListener("click", function (event) {
      if (sending) {
        event.preventDefault();
        return;
      }
      state.contactMethod = button.dataset.contactAction;
      state.name = document.getElementById("wizard-name").value.trim();
      state.phone = document.getElementById("wizard-phone").value.trim();
      state.notes = document.getElementById("wizard-notes").value.trim();
      state.address = document.getElementById("wizard-address").value.trim();
      syncFormFields();
      if (!state.cakeKey || !state.size || !state.flavor) {
        event.preventDefault();
        setStep(1);
        validateStep();
        return;
      }
      dateInput.min = minDate();
      if (!state.date || state.date < dateInput.min) {
        event.preventDefault();
        setStep(2);
        showError("Choose a date at least 3 days from today.", dateInput);
        return;
      }
      if (state.cakeKey === "custom" && !hasDesignBrief()) {
        event.preventDefault();
        setStep(2);
        showBriefError();
        return;
      }
      if (!validateStep()) {
        event.preventDefault();
        return;
      }
      const message = summaryText();
      const isMessenger = state.contactMethod === "Messenger";
      button.href = isMessenger ? MESSENGER_URL : WA_BASE + encodeURIComponent(message);
      button.target = "_blank";
      button.rel = "noopener noreferrer";
      form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    });
  });

  function updateBrief() {
    state.designDescription = descriptionInput.value;
    if (hasDesignBrief()) {
      descriptionInput.removeAttribute("aria-invalid");
      if (status.textContent.indexOf("For a Custom cake") === 0) {
        status.textContent = "";
        status.className = "form-status";
      }
    }
    syncFormFields();
  }
  descriptionInput.addEventListener("input", updateBrief);

  if (messengerCopyButton && messengerCopy) {
    messengerCopyButton.addEventListener("click", function () {
      if (!navigator.clipboard || !navigator.clipboard.writeText) {
        messengerCopy.focus();
        messengerCopy.select();
        handoffStatus.textContent = "Select the copied text, then choose Copy from your device menu.";
        return;
      }
      navigator.clipboard.writeText(messengerCopy.value).then(function () {
        handoffStatus.textContent = "Order summary copied. Paste it into Messenger and tap Send.";
      }).catch(function () {
        messengerCopy.focus();
        messengerCopy.select();
        handoffStatus.textContent = "Select the text, then choose Copy from your device menu.";
      });
    });
  }

  let sending = false;
  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    if (state.step !== stepNames.length) {
      if (validateStep()) setStep(state.step + 1);
      return;
    }
    if (!state.cakeKey || !state.size || !state.flavor) {
      setStep(1);
      validateStep();
      return;
    }
    dateInput.min = minDate();
    if (!state.date || state.date < dateInput.min) {
      setStep(2);
      showError("Choose a date at least 3 days from today.", dateInput);
      return;
    }
    if (state.cakeKey === "custom" && !hasDesignBrief()) {
      setStep(2);
      showBriefError();
      return;
    }
    state.name = document.getElementById("wizard-name").value.trim();
    state.phone = document.getElementById("wizard-phone").value.trim();
    state.email = "";
    state.notes = document.getElementById("wizard-notes").value.trim();
    state.address = document.getElementById("wizard-address").value.trim();
    if (!validateStep() || sending) return;
    syncFormFields();
    sending = true;
    updateProgress();
    btnBack.disabled = true;
    contactActionButtons.forEach(function (button) { button.disabled = true; });
    status.textContent = "";
    const message = summaryText();
    const isMessenger = state.contactMethod === "Messenger";
    const handoffUrl = isMessenger ? MESSENGER_URL : WA_BASE + encodeURIComponent(message);
    const requestController = new AbortController();
    const requestTimeout = window.setTimeout(function () { requestController.abort(); }, 12000);
    let copyPromise = Promise.resolve(false);
    if (isMessenger && navigator.clipboard && navigator.clipboard.writeText) {
      copyPromise = navigator.clipboard.writeText(message).then(function () { return true; }).catch(function () { return false; });
    }
    handoffLink.href = isMessenger ? MESSENGER_WEB_URL : handoffUrl;
    handoffLink.textContent = isMessenger ? "Open Messenger in browser" : "Open WhatsApp";
    handoffLink.target = "_blank";
    handoffLink.rel = "noopener noreferrer";
    handoffLink.hidden = false;
    if (messengerFallback) {
      messengerFallback.hidden = !isMessenger;
      messengerCopy.value = message;
    }
    // The primary handoff is a real anchor click so mobile OS link handling can
    // open the installed app. Save the request while that link is opening.
    handoff.hidden = false;
    handoffStatus.textContent = isMessenger
      ? "Messenger is opening. Paste your copied order summary and tap Send. If the app is unavailable, use Messenger in your browser below."
      : "WhatsApp is opening with your order details. Tap Send in the chat.";
    fetch(FORM_URL, {
      method: "POST",
      body: new FormData(form),
      headers: { Accept: "application/json" },
      signal: requestController.signal,
    })
      .then(function (res) {
        if (!res.ok) throw new Error("fail");
        return copyPromise;
      })
      .then(function (copied) {
        status.className = "form-status is-ok";
        status.textContent = isMessenger
          ? "Your request is saved. " + (copied ? "The order summary is copied — paste it into Messenger and tap Send." : "Copy the order summary below, then paste it into Messenger and tap Send.")
          : "Your request is saved. WhatsApp is ready with your details — tap Send there to finish. We’ll confirm availability and price within 24 hours.";
        handoffStatus.textContent = isMessenger
          ? (copied ? "Order summary copied. Paste it into Messenger and tap Send." : "Copy the order summary below, then paste it into Messenger and tap Send.")
          : "WhatsApp is ready with your order details. Tap Send in WhatsApp to finish.";
        handoff.hidden = false;
        if (isMessenger && messengerFallback) messengerFallback.hidden = false;
        form.classList.add("is-sent");
        status.focus();
      })
      .catch(function () {
        sending = false;
        updateProgress();
        btnBack.disabled = false;
        contactActionButtons.forEach(function (link) { link.setAttribute("aria-disabled", "false"); });
        status.className = "form-status is-error";
        status.textContent = "We couldn’t save the request automatically. Your message is still ready below — send it in " + state.contactMethod + ".";
        handoffStatus.textContent = isMessenger
          ? "Copy the order summary below, paste it into Messenger, and tap Send."
          : "WhatsApp is ready with your order details. Tap Send in WhatsApp to finish.";
        handoff.hidden = false;
        if (isMessenger && messengerFallback) messengerFallback.hidden = false;
      })
      .finally(function () { window.clearTimeout(requestTimeout); });
  });

  const params = new URLSearchParams(window.location.search);
  const cakeParam = cakeFromParam(params.get("cake"));
  const sizeParam = params.get("size");
  if (cakeParam) {
    state.cakeKey = cakeParam;
    const c = CAKES[cakeParam];
    state.size = c.sizes.includes(sizeParam) ? sizeParam : c.defaultSize;
    const btn = root.querySelector('[data-pick-cake="' + cakeParam + '"]');
    if (btn) { btn.classList.add("is-selected"); btn.setAttribute("aria-pressed", "true"); }
    renderSizes();
  }

  updatePreview();
  root.classList.add("is-ready");
  syncFormFields();
  setStep(1, false);
  let islandFrame = 0;
  window.addEventListener("scroll", function () {
    if (islandFrame) return;
    islandFrame = window.requestAnimationFrame(function () {
      islandFrame = 0;
      updateIslandVisibility();
    });
  }, { passive: true });
  window.addEventListener("resize", updateIslandVisibility);
  if (window.visualViewport) {
    const updateKeyboardState = function () {
      document.body.classList.toggle("keyboard-open", window.visualViewport.height < window.innerHeight - 120);
    };
    window.visualViewport.addEventListener("resize", updateKeyboardState);
    window.visualViewport.addEventListener("scroll", updateKeyboardState);
  }
  updateIslandVisibility();
})();
