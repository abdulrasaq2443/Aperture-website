/* Aperture website interactions. Everything still reads fine if this file does not load. */
(function () {
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* Menu: the button opens the panel on phones; "Legal and help" opens its own dropdown */
  var btn = $("#menuBtn"), panel = $("#menuPanel"), scrim = $("#scrim");
  var dds = $$(".dd");
  function closeDropdowns(except) {
    dds.forEach(function (d) {
      if (d !== except) {
        d.classList.remove("open");
        var b = $(".dd-btn", d);
        if (b) b.setAttribute("aria-expanded", "false");
      }
    });
  }
  function setMenu(open) {
    if (!btn || !panel) return;
    var isMobile = window.innerWidth < 1180;
    panel.classList.toggle("open", open);
    if (scrim) scrim.classList.toggle("show", open && isMobile);
    document.body.style.overflow = open && isMobile ? "hidden" : "";
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    if (!open) closeDropdowns();
  }
  if (btn && panel) {
    btn.addEventListener("click", function (e) { e.stopPropagation(); setMenu(!panel.classList.contains("open")); });
    if (scrim) scrim.addEventListener("click", function () { setMenu(false); });
  }
  dds.forEach(function (d) {
    var b = $(".dd-btn", d);
    if (!b) return;
    b.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = !d.classList.contains("open");
      closeDropdowns(d);
      d.classList.toggle("open", open);
      b.setAttribute("aria-expanded", open ? "true" : "false");
    });
  });
  document.addEventListener("click", function (e) {
    if (panel && !panel.contains(e.target) && e.target !== btn) setMenu(false);
    if (!e.target.closest(".dd")) closeDropdowns();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    var openDd = $(".dd.open");
    var menuOpen = panel && panel.classList.contains("open");
    if (openDd) {
      var ddBtn = $(".dd-btn", openDd);
      closeDropdowns();
      if (ddBtn && !menuOpen) ddBtn.focus();
      return;
    }
    if (menuOpen) {
      setMenu(false);
      if (btn) btn.focus();
    }
  });
  if (panel) $$("a", panel).forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
  window.addEventListener("resize", function () { if (window.innerWidth >= 1180) setMenu(false); });

  /* Top bar shadow, scroll-spy reset at top, and back-to-top button */
  var nav = $(".nav"), top = $(".backtop");
  var spyLinks = $$(".nav-links a[data-sec]");
  var homeLink = $(".nav-links a[href='/']");
  var hasHero = !!$(".hero");
  function onScroll() {
    var y = window.pageYOffset || document.documentElement.scrollTop;
    if (nav) nav.classList.toggle("scrolled", y > 12);
    if (top) top.classList.toggle("show", y > 700);
    if (hasHero && homeLink && y < 220) {
      homeLink.classList.add("active");
      spyLinks.forEach(function (a) { a.classList.remove("active"); });
    }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  if (top) top.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }); });

  /* Highlight the menu link of the section you are looking at (home page only) */
  if ("IntersectionObserver" in window && spyLinks.length && hasHero) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          if (homeLink) homeLink.classList.remove("active");
          spyLinks.forEach(function (a) { a.classList.toggle("active", a.getAttribute("data-sec") === e.target.id); });
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    spyLinks.forEach(function (a) { var s = document.getElementById(a.getAttribute("data-sec")); if (s) spy.observe(s); });
  }

  /* Slide-up reveal while scrolling (disabled when jumping straight to an anchor) */
  var groups = ".card, .price, .doc-item, .about, .band, .faq details, .sec-head, .bx, .doc-head, .two > div, .toggle, .fine";
  var items = $$(groups);
  if (!reduce && !location.hash && "IntersectionObserver" in window) {
    items.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight + 40) return;
      var sibs = $$(":scope > ." + (el.classList[0] || "x"), el.parentElement);
      var idx = Math.max(0, sibs.indexOf(el));
      el.style.setProperty("--d", ((idx % 4) * 0.04).toFixed(2) + "s");
      el.classList.add("rv");
    });
    var show = function (el) {
      el.classList.add("in");
      setTimeout(function () { el.classList.remove("rv", "in"); el.style.removeProperty("--d"); }, 650);
    };
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } });
    }, { threshold: 0.05, rootMargin: "0px 0px 80px 0px" });
    items.forEach(function (el) { if (el.classList.contains("rv")) io.observe(el); });
  }

  /* Pricing: naira / dollars */
  var tbtns = $$(".toggle button");
  tbtns.forEach(function (b) {
    b.addEventListener("click", function () {
      tbtns.forEach(function (x) { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      var cur = b.getAttribute("data-cur");
      $$("[data-ngn]").forEach(function (el) { el.textContent = el.getAttribute("data-" + cur); });
    });
  });

  /* Live search demo: type in the box, click a folder, or watch it type by itself */
  var input = $("#demoSearch"), grid = $("#demoGrid"), hint = $("#demoHint"), clearBtn = $("#demoClear");
  var folderBtns = $$(".pside .pnav[data-folder]");
  if (input && grid) {
    var FILLER = { a: 1, an: 1, the: 1, my: 1, with: 1, of: 1, photo: 1, photos: 1, picture: 1, pictures: 1 };
    var stem = function (w) {
      if (w.length <= 3) return w;
      if (/(ches|shes|sses|xes)$/.test(w)) return w.slice(0, -2);
      if (/(ss|us|is)$/.test(w)) return w;
      return w.charAt(w.length - 1) === "s" ? w.slice(0, -1) : w;
    };
    var within1 = function (a, b) {
      if (a === b) return true;
      if (Math.abs(a.length - b.length) > 1) return false;
      var i = 0, j = 0, e = 0;
      while (i < a.length && j < b.length) {
        if (a[i] === b[j]) { i++; j++; continue; }
        if (++e > 1) return false;
        if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
      }
      return e + (a.length - i) + (b.length - j) <= 1;
    };
    var tiles = $$(".tile", grid).map(function (t) {
      return {
        el: t,
        folders: (t.getAttribute("data-folder") || "all").toLowerCase().split(/\s+/),
        tags: (t.getAttribute("data-tags") || "").toLowerCase().split(/\s+/).map(stem)
      };
    });
    var activeFolder = "all";
    var folderLabels = {
      all: "All photos",
      camera: "Camera",
      screenshots: "Screenshots",
      whatsapp: "WhatsApp",
      device: "On device",
      documents: "Documents"
    };
    var run = function (q) {
      var trimmed = q.trim();
      if (clearBtn) clearBtn.classList.toggle("show", trimmed.length > 0 && !auto);
      var words = q.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
      var real = words.filter(function (w) { return !FILLER[w]; });
      words = (real.length ? real : words).map(stem);
      var hasQuery = words.length > 0;
      var hasFolder = activeFolder !== "all" && activeFolder !== "device";
      var n = 0;
      tiles.forEach(function (t) {
        var inFolder = !hasFolder || t.folders.indexOf(activeFolder) !== -1;
        var textMatch = !hasQuery || words.every(function (w) {
          return t.tags.some(function (tag) { return tag === w || tag.indexOf(w) === 0 || (w.length >= 4 && within1(w, tag)); });
        });
        var matched = inFolder && textMatch;
        var highlight = (hasQuery || hasFolder) && matched;
        var dim = (hasQuery || hasFolder) && !matched;
        t.el.classList.toggle("hit", highlight);
        t.el.classList.toggle("dim", dim);
        if (matched) n++;
      });
      if (!hint) return;
      if (!hasQuery && !hasFolder) {
        hint.textContent = "Type to search these sample photos.";
      } else if (!hasQuery && hasFolder) {
        hint.textContent = "Showing " + n + " photo" + (n === 1 ? "" : "s") + " in " + (folderLabels[activeFolder] || activeFolder) + ".";
      } else if (n > 0) {
        hint.textContent = n + " photo" + (n === 1 ? "" : "s") + " found" + (hasFolder ? " in " + (folderLabels[activeFolder] || activeFolder) : "") + ".";
      } else {
        hint.textContent = "No match" + (hasFolder ? " in " + (folderLabels[activeFolder] || activeFolder) : " in this sample") + ". Try \u201Cbeach\u201D or \u201Creceipt\u201D.";
      }
    };
    var auto = false, timer = null;
    var stopAuto = function () {
      if (!auto) return;
      auto = false;
      clearTimeout(timer);
      if (clearBtn) clearBtn.classList.toggle("show", input.value.trim().length > 0);
    };
    input.addEventListener("input", function () { stopAuto(); run(input.value); });
    input.addEventListener("focus", stopAuto);
    input.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && input.value) {
        e.stopPropagation();
        stopAuto();
        input.value = "";
        run("");
      }
    });
    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        stopAuto();
        input.value = "";
        run("");
        input.focus();
      });
    }
    folderBtns.forEach(function (fb) {
      fb.addEventListener("click", function () {
        stopAuto();
        activeFolder = fb.getAttribute("data-folder") || "all";
        folderBtns.forEach(function (b) {
          var on = b === fb;
          b.classList.toggle("on", on);
          b.setAttribute("aria-pressed", on ? "true" : "false");
        });
        run(input.value);
      });
    });

    if (!reduce) {
      var phrases = ["my passport", "recipt", "beach sunset", "family dinner"];
      var pi = 0, ci = 0, erasing = false;
      auto = true;
      var tick = function () {
        if (!auto) return;
        var word = phrases[pi];
        if (!erasing) {
          ci++;
          input.value = word.slice(0, ci);
          run(input.value);
          if (ci === word.length) { erasing = true; timer = setTimeout(tick, 1700); return; }
          timer = setTimeout(tick, 95);
        } else {
          ci -= 2; if (ci < 0) ci = 0;
          input.value = word.slice(0, ci);
          run(input.value);
          if (ci === 0) { erasing = false; pi = (pi + 1) % phrases.length; timer = setTimeout(tick, 450); return; }
          timer = setTimeout(tick, 40);
        }
      };
      tick();
    } else {
      run("");
    }
  }
})();
