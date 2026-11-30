/* ============================================================
   digibeg – Website V2
   Gemeinsames JavaScript: Theme-Umschaltung, Navigation, Header,
   Produkt-Ablauf (Scroll-Zustand), Sprach-Sektion (ruhiger Wechsel).
   Vanilla JS, keine Abhängigkeiten. Wird mit `defer` geladen.
   ============================================================ */
(function () {
  'use strict';

  var root = document.documentElement;
  var STORAGE_KEY = 'digibeg-theme';
  var THEME_COLORS = { light: '#f7f8fb', dark: '#0b1220' };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- Theme ---------- */

  function currentTheme() {
    return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }

  function applyTheme(theme) {
    root.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch (e) {
      /* Speicher nicht verfügbar – Theme gilt nur für diese Seite */
    }
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', THEME_COLORS[theme]);
    }
    updateThemeButtons();
  }

  function updateThemeButtons() {
    var isDark = currentTheme() === 'dark';
    var buttons = document.querySelectorAll('.theme-toggle');
    for (var i = 0; i < buttons.length; i++) {
      var btn = buttons[i];
      var labelLight = btn.getAttribute('data-label-light') || 'Helles Design aktivieren';
      var labelDark = btn.getAttribute('data-label-dark') || 'Dunkles Design aktivieren';
      btn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
      btn.setAttribute('aria-label', isDark ? labelLight : labelDark);
    }
  }

  function initTheme() {
    var buttons = document.querySelectorAll('.theme-toggle');
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].addEventListener('click', function () {
        applyTheme(currentTheme() === 'dark' ? 'light' : 'dark');
      });
    }
    updateThemeButtons();
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', THEME_COLORS[currentTheme()]);
    }
  }

  /* ---------- Navigation (Mobile) ---------- */

  function initNav() {
    var toggle = document.querySelector('.nav-toggle');
    var nav = document.getElementById(toggle ? toggle.getAttribute('aria-controls') : '');
    var backdrop = document.querySelector('.nav-backdrop');
    if (!toggle || !nav) {
      return;
    }

    var mq = window.matchMedia('(min-width: 1240px)');
    var labelOpen = toggle.getAttribute('data-label-open') || 'Menü öffnen';
    var labelClose = toggle.getAttribute('data-label-close') || 'Menü schließen';

    function isOpen() {
      return toggle.getAttribute('aria-expanded') === 'true';
    }

    function open() {
      toggle.setAttribute('aria-expanded', 'true');
      toggle.setAttribute('aria-label', labelClose);
      nav.classList.add('is-open');
      document.body.classList.add('nav-open');
    }

    function close(returnFocus) {
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', labelOpen);
      nav.classList.remove('is-open');
      document.body.classList.remove('nav-open');
      if (returnFocus) {
        toggle.focus();
      }
    }

    toggle.addEventListener('click', function () {
      if (isOpen()) {
        close(false);
      } else {
        open();
      }
    });

    if (backdrop) {
      backdrop.addEventListener('click', function () {
        close(true);
      });
    }

    nav.addEventListener('click', function (event) {
      var link = event.target.closest ? event.target.closest('a') : null;
      if (link && !mq.matches) {
        close(false);
      }
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && isOpen()) {
        close(true);
      }
    });

    function onBreakpointChange() {
      if (mq.matches && isOpen()) {
        close(false);
      }
    }
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', onBreakpointChange);
    } else if (typeof mq.addListener === 'function') {
      mq.addListener(onBreakpointChange);
    }
  }

  /* ---------- Header: dezente Linie nach dem Scrollen ---------- */

  function initHeader() {
    var header = document.querySelector('.site-header');
    if (!header) {
      return;
    }
    var ticking = false;
    function update() {
      header.classList.toggle('is-scrolled', window.scrollY > 8);
      ticking = false;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) {
        window.requestAnimationFrame(update);
        ticking = true;
      }
    }, { passive: true });
    update();
  }

  /* ---------- Produkt-Ablauf: aktiver Schritt steuert das Gerät ---------- */

  function initFlow() {
    var flow = document.querySelector('.flow');
    if (!flow || !('IntersectionObserver' in window)) {
      return;
    }
    var steps = flow.querySelectorAll('.flow__step');
    var shots = flow.querySelectorAll('.flow__stage .flow__shot');
    if (!steps.length || !shots.length) {
      return;
    }

    function activate(index) {
      for (var i = 0; i < steps.length; i++) {
        steps[i].classList.toggle('is-active', i === index);
      }
      for (var j = 0; j < shots.length; j++) {
        shots[j].classList.toggle('is-active', j === index);
      }
    }

    var observer = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) {
        if (entries[i].isIntersecting) {
          var index = parseInt(entries[i].target.getAttribute('data-step'), 10) - 1;
          if (index >= 0) {
            activate(index);
          }
        }
      }
    }, { rootMargin: '-40% 0px -40% 0px', threshold: 0 });

    for (var k = 0; k < steps.length; k++) {
      observer.observe(steps[k]);
    }
    activate(0);
  }

  /* ---------- Sprache: ruhiger Wechsel der Hervorhebung ---------- */

  function initLanguages() {
    var stage = document.querySelector('.lang__stage');
    if (!stage) {
      return;
    }
    var items = stage.querySelectorAll('.lang__item');
    if (items.length < 2) {
      return;
    }
    var list = stage;

    /* Auf schmalen Screens sind nur die ersten Sprachen offen, der Rest
       steckt in einem nativen <details>. Ohne JavaScript bleibt alles offen. */
    var more = stage.querySelector('.lang__more');
    var narrow = window.matchMedia('(max-width: 699.98px)');
    function syncMore() {
      if (!more) {
        return;
      }
      if (narrow.matches) {
        if (!more.hasAttribute('data-user-toggled')) {
          more.open = false;
        }
      } else {
        more.open = true;
      }
    }
    if (more) {
      more.addEventListener('toggle', function () {
        if (narrow.matches) {
          more.setAttribute('data-user-toggled', '');
        }
      });
      syncMore();
      if (typeof narrow.addEventListener === 'function') {
        narrow.addEventListener('change', syncMore);
      } else if (typeof narrow.addListener === 'function') {
        narrow.addListener(syncMore);
      }
    }

    function isVisible(el) {
      /* Inhalte eines geschlossenen <details> gelten als unsichtbar */
      return el.offsetParent !== null && !el.closest('details:not([open])');
    }

    var index = 0;
    var timer = null;
    var visible = false;
    var INTERVAL = 3600;

    function highlight(i) {
      for (var k = 0; k < items.length; k++) {
        items[k].classList.toggle('is-active', k === i);
      }
    }

    function tick() {
      var guard = 0;
      do {
        index = (index + 1) % items.length;
        guard++;
      } while (!isVisible(items[index]) && guard <= items.length);
      highlight(index);
    }

    function start() {
      if (timer || reduceMotion.matches || !visible || document.hidden) {
        return;
      }
      timer = window.setInterval(tick, INTERVAL);
    }

    function stop() {
      if (timer) {
        window.clearInterval(timer);
        timer = null;
      }
    }

    function onMotionChange() {
      if (reduceMotion.matches) {
        stop();
        highlight(0);
      } else {
        start();
      }
    }

    if ('IntersectionObserver' in window) {
      var observer = new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        if (visible) {
          start();
        } else {
          stop();
        }
      }, { threshold: 0.15 });
      observer.observe(list);
    } else {
      visible = true;
      start();
    }

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        stop();
      } else {
        start();
      }
    });

    if (typeof reduceMotion.addEventListener === 'function') {
      reduceMotion.addEventListener('change', onMotionChange);
    } else if (typeof reduceMotion.addListener === 'function') {
      reduceMotion.addListener(onMotionChange);
    }

    highlight(0);
  }  /* ---------- Hero-Video: bei reduzierter Bewegung nur Standbild ---------- */

  function initHeroVideo() {
    var video = document.querySelector('.hero-video');
    if (!video) {
      return;
    }
    function apply() {
      if (reduceMotion.matches) {
        video.removeAttribute('autoplay');
        video.pause();
        try { video.currentTime = 0; } catch (e) {}
      } else {
        var p = video.play();
        if (p && typeof p.catch === 'function') {
          p.catch(function () {});
        }
      }
    }
    apply();
    if (typeof reduceMotion.addEventListener === 'function') {
      reduceMotion.addEventListener('change', apply);
    } else if (typeof reduceMotion.addListener === 'function') {
      reduceMotion.addListener(apply);
    }
  }



  /* ---------- Navigation: Ausklappmenue "Für wen?" ---------- */

  function initNavMenus() {
    var triggers = document.querySelectorAll('.site-nav__trigger');
    if (!triggers.length) {
      return;
    }

    function closeAll(except) {
      for (var i = 0; i < triggers.length; i++) {
        if (triggers[i] !== except) {
          triggers[i].setAttribute('aria-expanded', 'false');
        }
      }
    }

    for (var i = 0; i < triggers.length; i++) {
      triggers[i].addEventListener('click', function (event) {
        var btn = event.currentTarget;
        var open = btn.getAttribute('aria-expanded') === 'true';
        closeAll(btn);
        btn.setAttribute('aria-expanded', open ? 'false' : 'true');
      });
    }

    /* Klick ausserhalb oder auf einen Menuepunkt schliesst das Menue */
    document.addEventListener('click', function (event) {
      var inGroup = event.target.closest ? event.target.closest('.site-nav__group') : null;
      var onLink = event.target.closest ? event.target.closest('.site-nav__menu a') : null;
      if (!inGroup || onLink) {
        closeAll(null);
      }
    });

    document.addEventListener('keydown', function (event) {
      if (event.key !== 'Escape') {
        return;
      }
      var openTrigger = document.querySelector('.site-nav__trigger[aria-expanded="true"]');
      if (openTrigger) {
        openTrigger.setAttribute('aria-expanded', 'false');
        openTrigger.focus();
      }
    });
  }

  /* ---------- Für wen? Zielgruppe aus dem Anker oeffnen ---------- */

  function initWhoGroups() {
    var groups = document.querySelectorAll('details.who');
    if (!groups.length) {
      return;
    }

    function openFromHash() {
      var id = window.location.hash ? window.location.hash.slice(1) : '';
      if (!id) {
        return;
      }
      var target = document.getElementById(id);
      if (target && target.matches && target.matches('details.who')) {
        target.open = true;
      }
    }

    /* Auch ein erneuter Klick auf denselben Anker soll die Gruppe oeffnen */
    document.addEventListener('click', function (event) {
      var link = event.target.closest ? event.target.closest('a[href^="#"]') : null;
      if (!link) {
        return;
      }
      var target = document.getElementById(link.getAttribute('href').slice(1));
      if (target && target.matches && target.matches('details.who')) {
        target.open = true;
      }
    });

    window.addEventListener('hashchange', openFromHash);
    openFromHash();
  }

  /* ---------- Ressourcen: Link kopieren ---------- */

  function initCopyLinks() {
    var buttons = document.querySelectorAll('[data-copy-link]');
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].addEventListener('click', function (event) {
        var btn = event.currentTarget;
        var label = btn.querySelector('span');
        var original = label ? label.textContent : '';
        var url = new URL(btn.getAttribute('data-copy-link'), window.location.href).href;

        function done() {
          btn.classList.add('is-done');
          if (label) {
            label.textContent = btn.getAttribute('data-label-done') || original;
          }
          window.setTimeout(function () {
            btn.classList.remove('is-done');
            if (label) {
              label.textContent = original;
            }
          }, 2200);
        }

        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(done, function () {
            window.prompt('', url);
          });
        } else {
          window.prompt('', url);
        }
      });
    }
  }

  initTheme();
  initHeroVideo();
  initNav();
  initHeader();
  initFlow();
  initLanguages();
  initNavMenus();
  initWhoGroups();
  initCopyLinks();
})();
