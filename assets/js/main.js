/* Consilium Partners — JavaScript minimal, sans bibliothèque et sans texte :
   tous les libellés viennent du HTML (data-msg-*, aria-label). */
(function () {
  "use strict";
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* Année du pied de page */
  $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* En-tête : filet au défilement, transparence sur le hero */
  var header = $("#site-header");
  var over = document.body.getAttribute("data-header-over") === "true";
  function onScroll() {
    var y = window.scrollY || 0;
    header.classList.toggle("is-scrolled", y > 8);
    if (over) header.classList.toggle("is-top", y <= 8 && !menuOpen());
  }
  function menuOpen() { var m = $("#mobile-menu"); return m && !m.hidden; }
  if (header) { onScroll(); window.addEventListener("scroll", onScroll, { passive: true }); }

  /* Sous-menus du bureau (survol, clic, clavier) */
  var dropdowns = $$("[data-dropdown]");
  function setDrop(item, open) {
    var btn = $(".nav-toggle", item), sub = $(".submenu", item);
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    sub.classList.toggle("is-open", open);
  }
  function closeAll(except) { dropdowns.forEach(function (d) { if (d !== except) setDrop(d, false); }); }
  dropdowns.forEach(function (item) {
    var btn = $(".nav-toggle", item), timer;
    btn.addEventListener("click", function () {
      var open = btn.getAttribute("aria-expanded") !== "true";
      closeAll(item); setDrop(item, open);
    });
    item.addEventListener("mouseenter", function () { clearTimeout(timer); closeAll(item); setDrop(item, true); });
    item.addEventListener("mouseleave", function () { timer = setTimeout(function () { setDrop(item, false); }, 120); });
    item.addEventListener("focusout", function (e) { if (!item.contains(e.relatedTarget)) setDrop(item, false); });
    item.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { setDrop(item, false); btn.focus(); }
    });
  });
  document.addEventListener("click", function (e) {
    if (!e.target.closest("[data-dropdown]")) closeAll();
  });

  /* Menu mobile : ouverture, fermeture, Échap, piège du focus */
  var menu = $("#mobile-menu"), openBtn = $("#menu-open"), closeBtn = $("#menu-close");
  function focusables() { return $$("a[href], button", menu).filter(function (el) { return el.offsetParent !== null; }); }
  function openMenu() {
    menu.hidden = false; openBtn.setAttribute("aria-expanded", "true");
    document.body.style.overflow = "hidden"; closeBtn.focus();
  }
  function closeMenu() {
    menu.hidden = true; openBtn.setAttribute("aria-expanded", "false");
    document.body.style.overflow = ""; openBtn.focus(); onScroll();
  }
  if (menu && openBtn) {
    openBtn.addEventListener("click", openMenu);
    closeBtn.addEventListener("click", closeMenu);
    menu.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { closeMenu(); return; }
      if (e.key !== "Tab") return;
      var f = focusables(), first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    $$("a", menu).forEach(function (a) { a.addEventListener("click", function () { menu.hidden = true; document.body.style.overflow = ""; }); });
    window.addEventListener("resize", function () { if (window.innerWidth >= 1024 && !menu.hidden) { menu.hidden = true; document.body.style.overflow = ""; } });
    $$(".mm-toggle", menu).forEach(function (b) {
      b.addEventListener("click", function () {
        var open = b.getAttribute("aria-expanded") !== "true";
        b.setAttribute("aria-expanded", open ? "true" : "false");
        $("#" + b.getAttribute("aria-controls")).hidden = !open;
      });
    });
  }

  /* Formulaire de contact */
  var form = $("#contact-form");
  if (!form) return;

  var msg = function (k) { return form.getAttribute("data-msg-" + k) || ""; };

  // Pré-sélection de l'offre : contact.html?solution=readiness
  var need = $("#need");
  var param = new URLSearchParams(window.location.search).get("solution");
  if (need && param) {
    var opt = $('option[value="' + param.replace(/[^\w-]/g, "") + '"]', need);
    if (opt) need.value = opt.value;
  }

  // Compteur de caractères
  var message = $("#message"), counter = $("#message-count");
  function count() { if (counter) counter.textContent = message.value.length; }
  if (message) { message.addEventListener("input", count); count(); }

  function errorFor(field) {
    var v = field.value.trim();
    if (field.type === "checkbox") return field.checked ? "" : msg("consent");
    if (field.required && !v) return msg("required");
    if (field.type === "email" && v && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return msg("email");
    if (field.type === "tel" && v && !/^[+\d][\d\s().-]{5,}$/.test(v)) return msg("tel");
    if (field.minLength > 0 && v && v.length < field.minLength) return msg("min");
    return "";
  }
  function showError(field, text) {
    var box = $("#err-" + field.id);
    if (!box) return;
    var span = $("span", box);
    if (text) { span.textContent = text; box.hidden = false; field.setAttribute("aria-invalid", "true"); }
    else { span.textContent = ""; box.hidden = true; field.removeAttribute("aria-invalid"); }
  }
  var fields = $$("input:not(.hp-input):not([type=hidden]), select, textarea", form);
  fields.forEach(function (f) {
    f.addEventListener("blur", function () { if (f.value || f.getAttribute("aria-invalid")) showError(f, errorFor(f)); });
    f.addEventListener("input", function () { if (f.getAttribute("aria-invalid")) showError(f, errorFor(f)); });
    f.addEventListener("change", function () { if (f.getAttribute("aria-invalid")) showError(f, errorFor(f)); });
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var honeypot = $("#website");
    if (honeypot && honeypot.value) return; // robot : rejet silencieux
    var firstBad = null;
    fields.forEach(function (f) {
      var t = errorFor(f); showError(f, t);
      if (t && !firstBad) firstBad = f;
    });
    var ok = $("#form-ok");
    if (firstBad) { ok.hidden = true; firstBad.focus(); return; }
    // Phase backend : brancher ici l'envoi (attribut action du formulaire).
    ok.hidden = false; ok.focus();
  });
})();
