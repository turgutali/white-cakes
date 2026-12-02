/* Mobile order wizard + live cake preview — White Cakes */
(function () {
  const WA_BASE = "https://wa.me/639474382632?text=";
  const MESSENGER_URL = "https://m.me/61596567450476";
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
    flavor: "",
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
  const channelNote = document.getElementById("order-channel-note");
  const handoff = document.getElementById("order-handoff");
  const handoffStatus = document.getElementById("order-handoff-status");
  const handoffLink = document.getElementById("order-handoff-link");
  const messengerFallback = document.getElementById("messenger-fallback");
  const messengerCopy = document.getElementById("messenger-order-copy");
  const messengerCopyButton = document.getElementById("messenger-copy");
  const stepPanels = root.querySelectorAll("[data-step-panel]");
  const photoInput = document.getElementById("wizard-photo");
  const descriptionInput = document.getElementById("wizard-design-description");
  const dateInput = document.getElementById("wizard-date");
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
  const stepNames = ["Design", "Size", "Flavor", "Your cake idea", "Details"];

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
      state.size ? "Size: " + state.size : "",
      state.flavor ? "Flavor: " + state.flavor : "",
      "Buttercream color: " + state.icing,
      "Decoration color: " + state.accent,
      state.designDescription.trim() ? "Cake design: " + state.designDescription.trim() : "",
      state.cakeMessage ? "Message on cake: " + state.cakeMessage : "",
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
    islandProgress.style.width = (state.step * 20) + "%";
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
    if (!wrap || !state.cakeKey) return;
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
  }

  function setStep(n, shouldScroll) {
    if (islandTrigger && islandTrigger.getAttribute("aria-expanded") === "true") {
      islandTrigger.setAttribute("aria-expanded", "false");
      islandDetails.hidden = true;
      island.classList.remove("is-expanded");
    }
    state.step = Math.max(1, Math.min(5, n));
    stepPanels.forEach(function (panel) {
      const s = Number(panel.getAttribute("data-step-panel"));
      panel.hidden = s !== state.step;
    });
    updateProgress();
    if (stepCount) stepCount.textContent = "Step " + state.step + " of 5 · " + stepNames[state.step - 1];
    btnBack.hidden = state.step === 1;
    btnNext.textContent = state.step === 5 ? "Send request via " + state.contactMethod : "Continue";
    btnNext.type = "button";
    if (channelNote) channelNote.hidden = state.step !== 5;
    if (handoff) handoff.hidden = true;
    root.setAttribute("data-step", String(state.step));
    if (state.step === 5) updateReview();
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
    if (channelNote) channelNote.textContent = state.contactMethod === "Messenger"
      ? "Your order details will be copied, then Messenger will open. Paste the message and tap Send."
      : "Your order summary will be ready in WhatsApp. Tap Send there to submit it.";
    btnNext.textContent = state.step === 5 ? "Send request via " + state.contactMethod : "Continue";
    if (state.step === 5) updateReview();
  }

  function updateReview() {
    const review = document.getElementById("order-review");
    if (!review) return;
    const cake = CAKES[state.cakeKey];
    const details = {
      cake: cake ? cake.label : "",
      serving: [state.size, state.flavor].filter(Boolean).join(" · "),
      colors: state.icing + " buttercream · " + state.accent + " decorations",
      date: state.date && new Date(state.date + "T12:00:00Z").toLocaleDateString("en-PH", {
        day: "numeric", month: "long", year: "numeric", timeZone: "UTC"
      }),
      design: state.designDescription.trim() || "Reference photo provided",
      message: state.cakeMessage.trim()
    };
    review.querySelectorAll("[data-review]").forEach(function (value) {
      value.textContent = details[value.dataset.review];
      value.parentElement.hidden = !value.textContent;
    });
  }

  function hasDesignBrief() {
    return Boolean(state.designDescription.trim() || (photoInput.files && photoInput.files.length));
  }

  function showBriefError() {
    status.textContent = "Please add a reference photo or describe the cake you have in mind.";
    status.className = "form-status is-error";
    descriptionInput.setAttribute("aria-invalid", "true");
    descriptionInput.focus({ preventScroll: true });
    descriptionInput.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function validateStep() {
    if (state.step === 1 && !state.cakeKey) {
      status.textContent = "Choose a cake design to continue.";
      status.className = "form-status is-error";
      return false;
    }
    if (state.step === 2 && !state.size) {
      status.textContent = "Choose a size.";
      status.className = "form-status is-error";
      return false;
    }
    if (state.step === 3 && !state.flavor) {
      status.textContent = "Choose a flavor.";
      status.className = "form-status is-error";
      return false;
    }
    if (state.step === 4) {
      if (!hasDesignBrief()) {
        showBriefError();
        return false;
      }
      if (!state.date) {
        status.textContent = "Pick your cake date (at least 3 days ahead).";
        status.className = "form-status is-error";
        return false;
      }
      if (state.date < dateInput.min) {
        status.textContent = "Please choose a date at least 3 days from today.";
        status.className = "form-status is-error";
        return false;
      }
    }
    if (state.step === 5) {
      if (!state.name.trim() || !state.phone.trim()) {
        status.textContent = "Name and mobile number are required.";
        status.className = "form-status is-error";
        return false;
      }
      if (state.fulfillment === "delivery" && !state.address.trim()) {
        status.textContent = "Add a full delivery address.";
        status.className = "form-status is-error";
        return false;
      }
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

  root.querySelectorAll('[name="contact_channel_pick"]').forEach(function (radio) {
    radio.addEventListener("change", function () {
      state.contactMethod = radio.value;
      root.querySelectorAll('[name="contact_channel_pick"]').forEach(function (item) {
        item.closest("label").classList.toggle("is-selected", item.checked);
      });
      syncFormFields();
    });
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

  ["wizard-name", "wizard-phone", "wizard-email", "wizard-notes", "wizard-address"].forEach(
    function (id) {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener("input", function () {
        if (id === "wizard-name") state.name = el.value;
        if (id === "wizard-phone") state.phone = el.value;
        if (id === "wizard-email") state.email = el.value;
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
    if (state.step === 5) {
      if (!validateStep()) {
        status.focus();
        return;
      }
      const email = document.getElementById("wizard-email");
      if (email && email.value && !email.checkValidity()) {
        email.reportValidity();
        return;
      }
      form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      return;
    }
    if (!validateStep()) {
      if (document.activeElement !== descriptionInput) status.focus();
      return;
    }
    if (state.step === 1) renderSizes();
    setStep(state.step + 1);
  });

  function updateBrief() {
    state.designDescription = descriptionInput.value;
    if (hasDesignBrief()) {
      descriptionInput.removeAttribute("aria-invalid");
      if (status.textContent === "Please add a reference photo or describe the cake you have in mind.") {
        status.textContent = "";
        status.className = "form-status";
      }
    }
    syncFormFields();
  }
  descriptionInput.addEventListener("input", updateBrief);
  photoInput.addEventListener("change", updateBrief);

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
    if (state.step !== 5) {
      if (validateStep()) setStep(state.step + 1);
      return;
    }
    if (!state.cakeKey || !state.size || !state.flavor) {
      setStep(!state.cakeKey ? 1 : (!state.size ? 2 : 3));
      validateStep();
      return;
    }
    dateInput.min = minDate();
    if (!state.date || state.date < dateInput.min) {
      setStep(4);
      status.textContent = "Please choose a date at least 3 days from today.";
      status.className = "form-status is-error";
      return;
    }
    if (!hasDesignBrief()) {
      setStep(4);
      showBriefError();
      return;
    }
    if (!validateStep() || sending) return;
    state.name = document.getElementById("wizard-name").value.trim();
    state.phone = document.getElementById("wizard-phone").value.trim();
    state.email = document.getElementById("wizard-email").value.trim();
    state.notes = document.getElementById("wizard-notes").value.trim();
    state.address = document.getElementById("wizard-address").value.trim();
    syncFormFields();
    sending = true;
    updateProgress();
    btnBack.disabled = true;
    btnNext.disabled = true;
    btnNext.textContent = "Saving your request…";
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
    handoffLink.href = handoffUrl;
    handoffLink.textContent = isMessenger ? "Open Messenger" : "Open WhatsApp";
    handoffLink.hidden = false;
    if (messengerFallback) {
      messengerFallback.hidden = !isMessenger;
      messengerCopy.value = message;
    }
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
        if (isMessenger && messengerFallback) messengerFallback.hidden = copied;
        form.classList.add("is-sent");
        status.focus();
        if (!isMessenger || copied) window.location.assign(handoffUrl);
      })
      .catch(function () {
        sending = false;
        updateProgress();
        btnBack.disabled = false;
        btnNext.disabled = false;
        btnNext.textContent = "Send request via " + state.contactMethod;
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
