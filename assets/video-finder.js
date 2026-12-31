(function () {
  "use strict";

  function normalize(value) {
    return String(value || "")
      .normalize("NFKC")
      .toLowerCase()
      .replace(/[\u3041-\u3096]/g, function (c) {
        return String.fromCharCode(c.charCodeAt(0) + 96);
      })
      .replace(/(\d+)\s*(?:フィート|フート|ft)/g, "$1ft")
      .replace(/オフィス/g, "事務所")
      .replace(/美容院/g, "美容室")
      .replace(/車庫/g, "ガレージ")
      .replace(/値段|料金/g, "価格")
      .replace(/配送|運送/g, "運搬")
      .replace(/ドア/g, "扉")
      .trim();
  }

  function isComposingKey(e, composing) {
    return composing || e.isComposing || e.keyCode === 229;
  }

  var home = document.getElementById("vf-home-search");
  if (home) {
    var homeComposing = false;
    var homeInput = home.querySelector("input");
    homeInput.addEventListener("compositionstart", function () { homeComposing = true; });
    homeInput.addEventListener("compositionend", function () { setTimeout(function () { homeComposing = false; }, 0); });
    homeInput.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && isComposingKey(e, homeComposing)) e.preventDefault();
    });
    home.addEventListener("submit", function (e) {
      if (homeComposing) {
        e.preventDefault();
        return;
      }
      var q = homeInput.value.trim();
      e.preventDefault();
      window.location.href = "/videos/" + (q ? "?q=" + encodeURIComponent(q) : "");
    });
  }

  var root = document.getElementById("vf-list");
  if (!root) return;

  var form = document.getElementById("vf-search");
  var input = document.getElementById("vf-query");
  var buttons = Array.prototype.slice.call(root.querySelectorAll("[data-filter]"));
  var cards = Array.prototype.slice.call(root.querySelectorAll(".vf-grid .vf-card"));
  var status = document.getElementById("vf-status");
  var reset = document.getElementById("vf-reset");
  var empty = document.getElementById("vf-empty");
  var emptyReset = document.getElementById("vf-empty-reset");
  var categories = {};
  buttons.forEach(function (b) { categories[b.getAttribute("data-filter")] = b.getAttribute("data-label"); });
  var legacy = {condition:"buy", doors:"buy", build:"buy", food:"shop", leisure:"living"};
  var cat = "";
  var composing = false;

  var index = cards.map(function (card) {
    return normalize(card.getAttribute("data-search") || card.textContent);
  });

  function apply(updateUrl) {
    var query = input.value.trim();
    var terms = normalize(query).split(/\s+/).filter(Boolean);
    var count = 0;
    cards.forEach(function (card, i) {
      var matchCat = !cat || card.getAttribute("data-cat").split(" ").indexOf(cat) !== -1;
      var match = matchCat && terms.every(function (term) { return index[i].indexOf(term) !== -1; });
      card.hidden = !match;
      if (match) count++;
    });
    buttons.forEach(function (b) {
      var active = b.getAttribute("data-filter") === cat;
      b.setAttribute("aria-pressed", active ? "true" : "false");
    });
    status.textContent = (cat ? categories[cat] + "　" : "") + count + "本";
    reset.hidden = !cat && !query;
    empty.hidden = count !== 0;

    if (updateUrl) {
      var params = new URLSearchParams();
      if (cat) params.set("cat", cat);
      if (query) params.set("q", query);
      var qs = params.toString();
      history.replaceState(null, "", location.pathname + (qs ? "?" + qs : ""));
    }
  }

  function resolve(value) {
    if (!value) return "";
    if (value.indexOf("cat-") === 0) value = value.slice(4);
    if (Object.prototype.hasOwnProperty.call(categories, value)) return value;
    if (Object.prototype.hasOwnProperty.call(legacy, value)) return legacy[value];
    return "";
  }

  function readUrl() {
    var params = new URLSearchParams(location.search);
    var hash = "";
    try { hash = decodeURIComponent(location.hash.slice(1)); } catch (e) {}
    cat = resolve(params.get("cat")) || resolve(hash);
    input.value = params.get("q") || "";
    apply(false);
  }

  function clear() {
    cat = "";
    input.value = "";
    apply(true);
  }

  buttons.forEach(function (b) {
    b.addEventListener("click", function () {
      var next = b.getAttribute("data-filter");
      cat = cat === next ? "" : next;
      apply(true);
      var panel = document.getElementById("vf-controls");
      if (panel && window.scrollY > panel.offsetTop) {
        window.scrollTo({top: panel.offsetTop, behavior: "auto"});
      }
    });
  });

  input.addEventListener("compositionstart", function () { composing = true; });
  input.addEventListener("compositionend", function () {
    composing = false;
    apply(true);
  });
  input.addEventListener("input", function (e) {
    if (!e.isComposing && !composing) apply(true);
    else apply(false);
  });
  input.addEventListener("search", function () { apply(true); });
  input.addEventListener("keydown", function (e) {
    if (e.key === "Enter") {
      if (isComposingKey(e, composing)) return;
      e.preventDefault();
      apply(true);
      input.blur();
    }
  });
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!composing) apply(true);
  });
  reset.addEventListener("click", clear);
  emptyReset.addEventListener("click", clear);
  window.addEventListener("popstate", readUrl);
  window.addEventListener("hashchange", readUrl);
  window.addEventListener("pageshow", function (e) { if (e.persisted) readUrl(); });

  readUrl();
})();
