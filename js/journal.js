(function () {
  const filters = document.querySelector(".journal-filters");
  const list = document.getElementById("journal-guides");
  if (!filters || !list) return;

  const query = document.getElementById("journal-search");
  const language = document.getElementById("journal-language");
  const status = document.getElementById("journal-results");
  const guides = Array.from(list.children, function (item) {
    const path = item.querySelector("a").pathname;
    const locale = path.endsWith("-ceb.html") ? "ceb" : path.endsWith("-tagalog.html") ? "tl" : "en";
    return { item, locale, text: item.textContent.toLowerCase() };
  });

  function updateResults() {
    const terms = query.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const locale = language.value;
    let count = 0;

    guides.forEach(function (guide) {
      const matchesLanguage = locale === "all" || locale === guide.locale;
      const visible = matchesLanguage && terms.every(function (term) { return guide.text.includes(term); });
      guide.item.hidden = !visible;
      if (visible) count += 1;
    });

    status.textContent = count
      ? count + (count === 1 ? " guide" : " guides")
      : "No matching guides. Try a shorter search or choose another language.";
  }

  query.addEventListener("input", updateResults);
  language.addEventListener("change", updateResults);
  filters.hidden = false;
  updateResults();
})();
