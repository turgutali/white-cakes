(function () {
  "use strict";
  var KEY = "wc-analytics-consent-v1";
  var ID = "G-G780Z21WJJ";
  var memoryChoice = null;
  var copy = {
    en: ["Your privacy choices", "Allow optional analytics to help us understand which pages and ordering steps are useful. Our custom events do not include form details.", "Allow analytics", "Reject analytics", "Privacy notice", "Analytics settings"],
    tl: ["Mga pagpipilian sa privacy", "Payagan ang opsyonal na analytics para malaman kung aling pahina at hakbang sa pag-order ang kapaki-pakinabang. Hindi kasama sa custom event ang mga detalye sa form.", "Payagan ang analytics", "Tanggihan", "Paunawa sa privacy", "Mga setting ng analytics"],
    ceb: ["Mga kapilian sa privacy", "Tugoti ang opsyonal nga analytics aron masabtan namo kon unsang panid ug lakang sa pag-order ang makatabang. Dili apil sa custom events ang detalye sa imong porma.", "Tugoti ang analytics", "Ayaw tugoti", "Pahibalo sa privacy", "Mga setting sa analytics"]
  };
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  gtag("consent", "default", { analytics_storage: "denied", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
  function choice() { try { return localStorage.getItem(KEY); } catch (_) { return memoryChoice; } }
  function consentGranted() { return choice() === "granted"; }
  function safeUrl(value) {
    if (!value) return "";
    try { var u = new URL(value, location.href); return u.origin + u.pathname; } catch (_) { return ""; }
  }
  function load() {
    if (document.getElementById("wc-ga4-loader")) return;
    var s = document.createElement("script"); s.id = "wc-ga4-loader"; s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(ID);
    document.head.appendChild(s);
    gtag("js", new Date());
    gtag("config", ID, { page_location: safeUrl(location.href), page_referrer: safeUrl(document.referrer), allow_google_signals: false, allow_ad_personalization_signals: false });
  }
  function track(name, params) { if (consentGranted()) gtag("event", name, params || {}); }
  function showBanner() {
    if (choice() || document.querySelector(".analytics-consent")) return;
    var lang = (document.documentElement.lang || "en").toLowerCase();
    var t = copy[lang.indexOf("ceb") === 0 ? "ceb" : ((lang.indexOf("tl") === 0 || lang.indexOf("fil") === 0) ? "tl" : "en")];
    var box = document.createElement("section"); box.className = "analytics-consent"; box.setAttribute("aria-label", t[0]);
    box.innerHTML = '<div><strong>' + t[0] + '</strong><p>' + t[1] + '</p><a href="/privacy/">' + t[4] + '</a></div><div class="analytics-consent__actions"><button type="button" data-choice="deny">' + t[3] + '</button><button type="button" data-choice="grant">' + t[2] + '</button></div>';
    box.addEventListener("click", function (e) {
      var button = e.target.closest("[data-choice]"); if (!button) return;
      memoryChoice = button.dataset.choice === "grant" ? "granted" : "denied";
      try { localStorage.setItem(KEY, memoryChoice); } catch (_) {}
      box.remove();
      if (memoryChoice === "granted") { gtag("consent", "update", { analytics_storage: "granted", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" }); load(); }
    });
    document.body.appendChild(box);
  }
  function init() {
    if (consentGranted()) { gtag("consent", "update", { analytics_storage: "granted", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" }); load(); }
    showBanner();
    var lang = (document.documentElement.lang || "en").toLowerCase();
    var t = copy[lang.indexOf("ceb") === 0 ? "ceb" : ((lang.indexOf("tl") === 0 || lang.indexOf("fil") === 0) ? "tl" : "en")];
    document.querySelectorAll(".site-footer .footer-links").forEach(function (ul) {
      var li = document.createElement("li"), a = document.createElement("a"); a.href = "/privacy/#analytics"; a.textContent = t[5]; a.dataset.analyticsSettings = ""; li.appendChild(a); ul.appendChild(li);
    });
    document.querySelectorAll("[data-analytics-settings]").forEach(function (a) { a.addEventListener("click", function (e) { e.preventDefault(); memoryChoice = null; try { localStorage.removeItem(KEY); } catch (_) {} showBanner(); }); });
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest('a[data-wa],a[href*="wa.me/"]'); if (!a) return;
      track("contact", { method: "whatsapp", link_location: a.closest("footer") ? "footer" : "page", cta_id: a.getAttribute("data-cta") || "whatsapp" }); e.stopImmediatePropagation();
    }, true);
    document.querySelectorAll('a[href*="/order/"]').forEach(function (a) { a.addEventListener("click", function () { track("order_cta_click", { link_location: a.closest("footer") ? "footer" : "page", cta_id: a.getAttribute("data-cta") || "order" }); }); });
    document.querySelectorAll("form").forEach(function (f) { var started = false; f.addEventListener("input", function () { if (!started) { started = true; track("form_start", { form_name: f.id === "order-form" ? "homepage_order" : "cake_order" }); } }); });
  }
  window.WCAnalytics = { track: track };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
