/* ==========================================================
   MAISON — Interactions & motion
   Motion libraries (GSAP + ScrollTrigger + SplitText, Lenis) are
   vendored and optional: if any is missing the page falls back to
   native scrolling with every piece of content visible.
   ========================================================== */
(() => {
  'use strict';

  const $  = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const root = document.documentElement;
  const body = document.body;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const pad = n => String(n).padStart(2, '0');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const setInert = (els, state) => els.forEach(el => { if (el) el.inert = state; });
  const store = {
    get(k) { try { return sessionStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch { /* storage unavailable */ } }
  };

  /* ---------- Motion libraries (all optional) ---------- */
  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  const SplitText = window.SplitText;
  const HAS_GSAP = !!(gsap && ScrollTrigger);
  const HAS_LENIS = typeof window.Lenis === 'function';
  if (HAS_GSAP) {
    gsap.registerPlugin(ScrollTrigger);
    if (SplitText) gsap.registerPlugin(SplitText);
    ScrollTrigger.config({ ignoreMobileResize: true });
  }

  let lenis = null; // only exists while motion is allowed
  const scrollLock = (on) => { if (lenis) { if (on) lenis.stop(); else lenis.start(); } };

  // Debounced ScrollTrigger refresh, for anything that changes page height
  let refreshTimer = 0;
  const refreshSoon = () => {
    if (!HAS_GSAP) return;
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => ScrollTrigger.refresh(), 220);
  };

  /* ---------- Loader (shorter on repeat visits within a session) ---------- */
  const reveal = () => {
    if (body.classList.contains('loaded')) return;
    body.classList.add('loaded');
    store.set('maison-seen', '1');
  };
  const introDelay = reduceMotion.matches ? 0 : (store.get('maison-seen') ? 200 : 700);
  if (document.readyState === 'complete') setTimeout(reveal, introDelay);
  else window.addEventListener('load', () => setTimeout(reveal, introDelay));
  setTimeout(reveal, 3000); // safety fallback

  $('#year').textContent = new Date().getFullYear();

  /* ==========================================================
     NAVIGATION
     ========================================================== */
  const nav = $('#nav');
  const toggle = $('#navToggle');
  const links = $('#navLinks');
  const mobileQuery = matchMedia('(max-width: 820px)');

  const setMenu = (open) => {
    const wasOpen = links.classList.contains('open');
    links.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    body.classList.toggle('locked', open);
    scrollLock(open);
    setInert([$('main'), $('footer')], open);
    if (open) requestAnimationFrame(() => { const first = $('a', links); if (first) first.focus(); });
    else if (wasOpen) toggle.focus();
  };
  toggle.addEventListener('click', () => setMenu(!links.classList.contains('open')));
  mobileQuery.addEventListener('change', e => { if (!e.matches && links.classList.contains('open')) setMenu(false); });

  /* ---------- Scroll: nav state + progress bar ----------
     Lenis moves the real window scroll, so native scroll events still fire. */
  const bar = $('#progressBar');
  let ticking = false;
  const onScroll = () => {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    nav.classList.toggle('scrolled', y > 60);
    bar.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
    ticking = false;
  };
  const queueScroll = () => { if (!ticking) { requestAnimationFrame(onScroll); ticking = true; } };
  window.addEventListener('scroll', queueScroll, { passive: true });
  window.addEventListener('resize', queueScroll);
  onScroll();

  /* ---------- Eased in-page scrolling ----------
     Lenis when motion is allowed; a small rAF fallback otherwise
     (instant under reduced motion). */
  let scrollRaf = 0;
  const expoOut = t => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)); // decisive start, no long tail
  const scrollToY = (y, done) => {
    cancelAnimationFrame(scrollRaf);
    const start = window.scrollY, dist = y - start;
    if (lenis) {
      if (Math.abs(dist) < 2) { if (done) done(); return; }
      lenis.scrollTo(y, { duration: Math.min(1, Math.max(.6, Math.abs(dist) * 0.00012)), easing: expoOut, onComplete: done });
      return;
    }
    if (reduceMotion.matches || Math.abs(dist) < 2) { window.scrollTo(0, y); if (done) done(); return; }
    const dur = Math.min(900, Math.max(450, Math.abs(dist) * 0.12));
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      window.scrollTo(0, start + dist * expoOut(p));
      if (p < 1) scrollRaf = requestAnimationFrame(step);
      else if (done) done();
    };
    scrollRaf = requestAnimationFrame(step);
  };
  ['wheel', 'touchstart'].forEach(ev => window.addEventListener(ev, () => cancelAnimationFrame(scrollRaf), { passive: true }));

  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    const id = a.getAttribute('href');
    if (id === '#') { e.preventDefault(); return; } // placeholder links (social, legal)
    const target = document.getElementById(id.slice(1));
    if (!target) return;
    e.preventDefault();
    if (links.classList.contains('open')) setMenu(false); // also restarts Lenis
    scrollToY(id === '#home' ? 0 : target.getBoundingClientRect().top + window.scrollY, () => {
      target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    });
    try { history.pushState(null, '', id); } catch { /* ignore */ }
  });

  /* ---------- Active link highlighting ---------- */
  const navLinks = $$('a[data-link]');
  const spy = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      navLinks.forEach(a => {
        const on = a.getAttribute('href') === '#' + entry.target.id;
        a.classList.toggle('active', on);
        if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('main > section[id]').forEach(s => spy.observe(s));

  /* ==========================================================
     REVEAL ON SCROLL + COUNTERS
     The class-based reveals work in every mode; GSAP only adds
     to them (see MOTION below).
     ========================================================== */
  $$('[data-stagger]').forEach(group => {
    $$('.reveal', group).forEach((el, i) => el.style.setProperty('--d', `${i * 0.05}s`));
  });
  const revealObserver = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('in'); obs.unobserve(entry.target); }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -2% 0px' });
  $$('.reveal, .reveal--mask')
    .filter(el => !el.closest('[data-reveal-group]'))
    .forEach(el => revealObserver.observe(el));

  /* ---------- Grouped image reveals ----------
     Every .reveal--mask inside a [data-reveal-group] plays its curtain in
     the same frame, and only once every photo in the group has loaded and
     decoded, so nothing pops in on its own. A 4s cap per photo means a slow
     or broken image can never keep the group hidden. */
  const IMG_TIMEOUT = 4000;
  const imageReady = (img) => {
    if (img.loading === 'lazy') img.loading = 'eager'; // a lazy offscreen img would never settle
    const settled = (img.complete && img.naturalWidth > 0)
      ? Promise.resolve()
      : new Promise(res => {
        if (img.complete) { res(); return; } // already failed
        img.addEventListener('load', () => res(), { once: true });
        img.addEventListener('error', () => res(), { once: true });
      });
    const decoded = settled.then(() => (img.decode && img.naturalWidth > 0 ? img.decode().catch(() => {}) : undefined));
    return Promise.race([decoded, new Promise(res => setTimeout(res, IMG_TIMEOUT))]);
  };
  const revealGroups = new Map(); // group element -> { reveal(), onReveal(fn), done }
  $$('[data-reveal-group]').forEach(group => {
    const items = $$('.reveal--mask', group);
    const imgs = $$('img', group);
    const listeners = [];
    const state = { done: false, onReveal(fn) { if (state.done) fn(); else listeners.push(fn); } };
    let readyP = null;
    const ready = () => readyP || (readyP = Promise.all(imgs.map(imageReady)));
    state.reveal = () => {
      if (state.done) return;
      state.done = true;
      requestAnimationFrame(() => { // one frame: every curtain starts together
        items.forEach(el => { el.style.setProperty('--d', '0s'); el.classList.add('in'); });
        listeners.splice(0).forEach(fn => fn());
      });
    };
    revealGroups.set(group, state);

    if (reduceMotion.matches || !('IntersectionObserver' in window)) { ready(); state.reveal(); return; }

    // Start loading/decoding about 1.5 viewports ahead of the group
    const nearObserver = new IntersectionObserver((entries, obs) => {
      if (entries.some(e => e.isIntersecting)) { ready(); obs.disconnect(); }
    }, { rootMargin: '150% 0px 150% 0px' });
    nearObserver.observe(group);

    // Reveal once the group is on screen AND its photos are ready
    const viewObserver = new IntersectionObserver((entries, obs) => {
      if (!entries.some(e => e.isIntersecting)) return;
      obs.disconnect();
      ready().then(state.reveal);
    }, { threshold: 0.08, rootMargin: '0px 0px 15% 0px' });
    viewObserver.observe(group);
  });

  const counters = $$('[data-count]');
  if (!HAS_GSAP) { // plain fallback; with GSAP the counters live in MOTION
    if (!reduceMotion.matches) counters.forEach(el => { el.textContent = '0'; });
    const countObserver = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        obs.unobserve(entry.target);
        const el = entry.target, end = Number(el.dataset.count);
        if (reduceMotion.matches) { el.textContent = end; return; }
        const t0 = performance.now();
        const tick = (now) => {
          const p = Math.min(1, (now - t0) / 900);
          el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
    }, { threshold: 0.6 });
    counters.forEach(el => countObserver.observe(el));
  }

  // Keeps the layout elegant if a photo ever fails to load
  $$('img').forEach(img => img.addEventListener('error', () => { img.style.opacity = '0'; }));

  /* ==========================================================
     MENU  (edit the dishes and prices here)
     `img` is optional: a decorative photo for the desktop preview.
     The photos are mood images, not pictures of the exact dish.
     ========================================================== */
  const MENU = {
    'Starters': [
      { name: 'Hand-Dived Scallop', desc: 'Brown butter, Amalfi lemon, sea herbs, caviar', price: 28, tags: ['GF'] },
      { name: 'Beef Tartare', desc: 'Hand-cut, smoked egg yolk, shallot, rye crisp', price: 26 },
      { name: 'Heirloom Beetroot', desc: 'Goat curd, pickled cherry, hazelnut, aged balsamic', price: 21, tags: ['V', 'GF'] },
      { name: 'Foie Gras Torchon', desc: 'Fig compote, toasted brioche, Sauternes jelly', price: 32 },
      { name: 'Velouté of White Asparagus', desc: 'Chervil oil, lemon crème fraîche, black truffle', price: 22, tags: ['V'] },
      { name: 'Oyster Selection', desc: 'Six oysters, champagne mignonette, shaved horseradish', price: 30, tags: ['GF'] }
    ],
    'Mains': [
      { name: 'Dry-Aged Duck Breast', desc: 'Roasted cherry, black pepper jus, celeriac purée', price: 54, tags: ['GF'] },
      { name: 'Day-Boat Turbot', desc: 'Beurre blanc, leeks, caviar, pommes anna', price: 62 },
      { name: 'Côte de Boeuf for Two', desc: 'Bone marrow, pomme purée, bordelaise, garden greens', price: 148, tags: ['GF'], img: '1600891964092-4316c288032e' },
      { name: 'Saffron Risotto', desc: 'Carnaroli rice, aged parmesan, charred courgette', price: 38, tags: ['V', 'GF'] },
      { name: 'Lamb Saddle', desc: 'Provençal herbs, confit shoulder, olive jus, ratatouille', price: 58, tags: ['GF'] },
      { name: 'Wild Mushroom Wellington', desc: 'Madeira cream, roasted shallot, winter truffle', price: 42, tags: ['V'] }
    ],
    'Desserts': [
      { name: 'Valrhona Soufflé', desc: 'Dark chocolate, crème anglaise, gold leaf', price: 19, tags: ['V'] },
      { name: 'Tarte Tatin', desc: 'Caramelised apple, calvados, vanilla bean cream', price: 17, tags: ['V'] },
      { name: 'Crème Brûlée', desc: 'Tahitian vanilla, burnt sugar, shortbread', price: 16, tags: ['V', 'GF'] },
      { name: 'Lemon & Olive Oil', desc: 'Candied zest, thyme sorbet, almond sablé', price: 16, tags: ['V'] },
      { name: 'Fromages Affinés', desc: 'Selection of five, quince, walnut bread, honeycomb', price: 24, tags: ['V'] },
      { name: 'Petit Fours', desc: 'Our pastry chef’s daily selection', price: 12, tags: ['V'], img: '1470124182917-cc6e71b22ecc' }
    ],
    'Cellar': [
      { name: 'Champagne, Blanc de Blancs', desc: 'Grand Cru, Côte des Blancs · Glass', price: 28 },
      { name: 'Chablis Premier Cru', desc: 'Burgundy, France · Glass', price: 24 },
      { name: 'Sancerre, Les Monts Damnés', desc: 'Loire Valley, France · Glass', price: 22 },
      { name: 'Pauillac', desc: 'Bordeaux, France · Glass', price: 34 },
      { name: 'Gevrey-Chambertin', desc: 'Burgundy, France · Glass', price: 32 },
      { name: 'Sauternes', desc: 'Dessert wine, Bordeaux · Glass', price: 20 }
    ]
  };
  const NOTES = {
    'Starters': 'Light, bright and composed from the morning market.',
    'Mains': 'Cooked over fire, finished at the pass.',
    'Desserts': 'Made each afternoon by our pastry kitchen.',
    'Cellar': 'Poured by the glass. The full list of 240 bottles is at the table.'
  };
  // Fallback preview photos per category (Unsplash photo ids), rotated by dish
  const PEEK = {
    'Starters': ['1504674900247-0877df9cc836', '1467003909585-2f8a72700288', '1476224203421-9ac39bcb3327'],
    'Mains': ['1414235077428-338989a2e8c0', '1482049016688-2d3e1b311543'],
    'Desserts': ['1551024506-0bccd828d307', '1488477181946-6428a0291777'],
    'Cellar': ['1510812431401-41d2bd2722f3', '1470337458703-46ad1756a187']
  };
  const peekUrl = id => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=520&h=700&q=75`;
  const DIET = { V: 'vegetarian', GF: 'gluten-free' };

  const tabsEl  = $('#menuTabs');
  const panelEl = $('#menuPanel');
  const cats = Object.keys(MENU);
  const tabId = c => 'tab-' + c.toLowerCase();
  let menuTimer = 0;
  let currentCat = cats[0];

  const renderMenu = (cat) => {
    currentCat = cat;
    const items = MENU[cat].map((it, i) => {
      const tags = it.tags || [];
      return `
      <li class="menu__item" style="--i:${i}" data-i="${i}">
        <div class="menu__top">
          <h4 class="menu__name">${esc(it.name)}${tags.map(t => `<span class="tag" aria-hidden="true">${t}</span>`).join('')}${tags.length ? `<span class="sr-only"> (${tags.map(t => DIET[t]).join(', ')})</span>` : ''}</h4>
          <span class="menu__dots" aria-hidden="true"></span>
          <span class="menu__price">$${it.price}</span>
        </div>
        <p class="menu__desc">${esc(it.desc)}</p>
      </li>`;
    }).join('');
    panelEl.innerHTML = `
      <div class="menu__intro"><h3 class="menu__cat">${esc(cat)}</h3><p>${esc(NOTES[cat] || '')}</p></div>
      <ul class="menu__list" role="list">${items}</ul>`;
    refreshSoon(); // the sheet's height can change, which moves everything below it
  };

  const selectTab = (cat) => {
    $$('.menu__tab', tabsEl).forEach(t => {
      const active = t.dataset.cat === cat;
      t.setAttribute('aria-selected', String(active));
      t.tabIndex = active ? 0 : -1;
    });
    panelEl.setAttribute('aria-labelledby', tabId(cat));
    hidePeek();
    clearTimeout(menuTimer);
    if (reduceMotion.matches) { renderMenu(cat); return; }
    panelEl.style.opacity = 0;
    menuTimer = setTimeout(() => { renderMenu(cat); panelEl.style.opacity = 1; }, 220);
  };

  /* ---------- Menu peek: decorative photo beside the hovered dish (desktop only) ---------- */
  const peek = $('#menuPeek');
  const peekImg = peek ? $('img', peek) : null;
  const peekQuery = matchMedia('(min-width: 1100px) and (hover: hover)');
  let peekSrc = '';
  let peekPreloaded = false;

  const dishPhoto = (cat, i) => {
    const it = MENU[cat] && MENU[cat][i];
    if (!it) return '';
    const list = PEEK[cat] || [];
    const id = it.img || list[i % list.length];
    return id ? peekUrl(id) : '';
  };
  const preloadPeek = () => {
    if (peekPreloaded) return;
    peekPreloaded = true;
    cats.forEach(cat => MENU[cat].forEach((_, i) => { const src = dishPhoto(cat, i); if (src) new Image().src = src; }));
  };
  function hidePeek() {
    if (!peek) return;
    peekSrc = '';
    peek.classList.remove('is-on');
  }
  const showPeek = (src) => {
    if (!peekImg || !src || src === peekSrc) return;
    peekSrc = src;
    peek.classList.add('is-on');
    const animate = HAS_GSAP && !reduceMotion.matches;
    const swapIn = () => {
      if (peekSrc !== src) return; // pointer already moved on
      peekImg.alt = '';
      peekImg.src = src;
      const show = () => {
        if (peekSrc !== src) return;
        if (animate) gsap.fromTo(peekImg, { autoAlpha: 0, scale: 1.06 }, { autoAlpha: 1, scale: 1, duration: .7, ease: 'power2.out', overwrite: true });
        else { peekImg.style.opacity = ''; peekImg.style.visibility = ''; }
      };
      if (peekImg.decode) peekImg.decode().then(show, show); else show();
    };
    if (animate && peekImg.getAttribute('src')) {
      gsap.to(peekImg, { autoAlpha: 0, duration: .16, ease: 'power1.in', overwrite: true, onComplete: swapIn });
    } else swapIn();
  };

  if (peek) {
    const itemFrom = (target) => target && target.closest ? target.closest('.menu__item') : null;
    const onItem = (li) => {
      if (!peekQuery.matches || !li) return;
      showPeek(dishPhoto(currentCat, Number(li.dataset.i)));
    };
    panelEl.addEventListener('pointerover', e => { if (e.pointerType === 'mouse' || e.pointerType === 'pen') onItem(itemFrom(e.target)); });
    panelEl.addEventListener('pointerleave', hidePeek);
    panelEl.addEventListener('focusin', e => onItem(itemFrom(e.target)));
    panelEl.addEventListener('focusout', e => { if (!panelEl.contains(e.relatedTarget)) hidePeek(); });
    panelEl.addEventListener('pointerenter', () => { if (peekQuery.matches) preloadPeek(); });
    peekQuery.addEventListener('change', e => { if (!e.matches) hidePeek(); });
  }

  tabsEl.innerHTML = cats.map((c, i) =>
    `<button type="button" class="menu__tab" role="tab" id="${tabId(c)}" aria-controls="menuPanel" data-cat="${esc(c)}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">${esc(c)}</button>`
  ).join('');
  panelEl.setAttribute('aria-labelledby', tabId(cats[0]));
  renderMenu(cats[0]);

  tabsEl.addEventListener('click', e => {
    const tab = e.target.closest('.menu__tab');
    if (tab && tab.getAttribute('aria-selected') !== 'true') selectTab(tab.dataset.cat);
  });
  tabsEl.addEventListener('keydown', e => {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const tabs = $$('.menu__tab', tabsEl);
    const idx = tabs.findIndex(t => t.getAttribute('aria-selected') === 'true');
    const next = e.key === 'Home' ? tabs[0]
      : e.key === 'End' ? tabs[tabs.length - 1]
      : tabs[(idx + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
    next.focus(); selectTab(next.dataset.cat);
  });

  /* ==========================================================
     GALLERY LIGHTBOX
     ========================================================== */
  const items = $$('.g-item');
  const lb = $('#lightbox');
  const lbImg = $('#lbImg');
  const lbCap = $('#lbCaption');
  const lbCount = $('#lbCount');
  let current = 0, lastFocus = null, closeTimer = 0;

  const bigSrc = (img) => img.src.replace(/w=\d+/, 'w=1800');
  const preload = (i) => { const n = items.length; new Image().src = bigSrc($('img', items[(i + n) % n])); };

  const showImage = (i) => {
    current = (i + items.length) % items.length;
    const el = items[current], img = $('img', el), src = bigSrc(img);
    lbImg.classList.add('is-loading');
    const loader = new Image();
    loader.onload = loader.onerror = () => {
      if (items[current] !== el) return; // visitor already moved on
      lbImg.src = src; lbImg.alt = img.alt; lbImg.classList.remove('is-loading');
    };
    loader.src = src;
    lbCap.textContent = el.dataset.caption || img.alt;
    lbCount.textContent = `${pad(current + 1)} / ${pad(items.length)}`;
    preload(current + 1); preload(current - 1);
  };
  const openLB = (i) => {
    clearTimeout(closeTimer);
    lastFocus = document.activeElement;
    lb.hidden = false;
    requestAnimationFrame(() => lb.classList.add('open'));
    body.classList.add('locked');
    scrollLock(true);
    setInert([$('header'), $('main'), $('footer')], true);
    showImage(i);
    $('#lbClose').focus();
  };
  const closeLB = () => {
    lb.classList.remove('open');
    body.classList.remove('locked');
    scrollLock(false);
    setInert([$('header'), $('main'), $('footer')], false);
    closeTimer = setTimeout(() => { lb.hidden = true; lbImg.removeAttribute('src'); }, 450);
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  };

  items.forEach((el, i) => el.addEventListener('click', () => openLB(i)));
  $('#lbClose').addEventListener('click', closeLB);
  $('#lbPrev').addEventListener('click', () => showImage(current - 1));
  $('#lbNext').addEventListener('click', () => showImage(current + 1));
  lb.addEventListener('click', e => { if (e.target === lb) closeLB(); });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && links.classList.contains('open')) { setMenu(false); return; }
    if (lb.hidden) return;
    if (e.key === 'Escape') closeLB();
    else if (e.key === 'ArrowLeft') showImage(current - 1);
    else if (e.key === 'ArrowRight') showImage(current + 1);
    else if (e.key === 'Tab') { // keep focus inside the dialog
      const f = [$('#lbClose'), $('#lbPrev'), $('#lbNext')];
      const idx = f.indexOf(document.activeElement);
      e.preventDefault();
      f[(idx + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
  });

  let touchX = null;
  lb.addEventListener('touchstart', e => { touchX = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', e => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 50) showImage(current + (dx < 0 ? 1 : -1));
    touchX = null;
  });

  /* ==========================================================
     RESERVATION FORM
     Nothing is submitted anywhere. After validation the guest
     reviews their request and sends it from their own email app.
     ========================================================== */
  const form = $('#reserveForm');
  const review = $('#review');
  const dateInput = $('#date');
  const slotsEl = $('#timeSlots');

  const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseISO = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const today = new Date();
  const maxDate = new Date(today); maxDate.setDate(today.getDate() + 30);
  dateInput.min = toISO(today);
  dateInput.max = toISO(maxDate);

  // 0 = Sunday, 1 = Monday (closed)
  const slotsFor = (day) => {
    if (day === 1) return null;
    const start = day === 0 ? 17 : 18, end = day === 0 ? 21.5 : 23, out = [];
    for (let h = start; h <= end - 1; h += 0.5) out.push(h);
    return out;
  };
  const slotLabel = (h) => `${Math.floor(h) > 12 ? Math.floor(h) - 12 : Math.floor(h)}:${h % 1 ? '30' : '00'} pm`;
  const slotValue = (h) => `${pad(Math.floor(h))}:${h % 1 ? '30' : '00'}`;

  const setError = (name, msg) => {
    const err = $('#err-' + name), field = err.closest('.field');
    err.textContent = msg || '';
    field.classList.toggle('invalid', !!msg);
    $$('input, textarea', field).forEach(i => { if (msg) i.setAttribute('aria-invalid', 'true'); else i.removeAttribute('aria-invalid'); });
    return !msg;
  };

  const renderSlots = () => {
    const v = dateInput.value;
    const hint = (t) => { slotsEl.innerHTML = `<p class="hint">${t}</p>`; };
    if (!v) return hint('Choose a date to see available times.');
    if (v < dateInput.min || v > dateInput.max) return hint('Please choose a date within the next 30 days.');
    let slots = slotsFor(parseISO(v).getDay());
    if (!slots) return hint('We are closed on Mondays — please choose another date.');
    if (v === dateInput.min) { // today: hide seatings that are too soon
      const now = new Date(), nowH = now.getHours() + now.getMinutes() / 60;
      slots = slots.filter(h => h > nowH + 0.5);
      if (!slots.length) return hint('No further seatings this evening — please choose another date.');
    }
    slotsEl.innerHTML = slots.map(h => {
      const id = 't-' + slotValue(h).replace(':', '');
      return `<span class="pill"><input type="radio" name="time" id="${id}" value="${slotValue(h)}"><label for="${id}">${slotLabel(h)}</label></span>`;
    }).join('');
  };

  const validators = {
    name:   () => $('#name').value.trim().length >= 2 ? '' : 'Please enter your full name.',
    email:  () => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test($('#email').value.trim()) ? '' : 'Please enter a valid email address.',
    phone:  () => $('#phone').value.replace(/\D/g, '').length >= 7 ? '' : 'Please enter a valid phone number.',
    date:   () => {
      const v = dateInput.value;
      if (!v) return 'Please choose a date.';
      if (v < dateInput.min || v > dateInput.max) return 'Please choose a date within the next 30 days.';
      if (parseISO(v).getDay() === 1) return 'We are closed on Mondays — please choose another date.';
      return '';
    },
    guests: () => form.querySelector('input[name="guests"]:checked') ? '' : 'Please select your party size.',
    time:   () => form.querySelector('input[name="time"]:checked') ? '' : 'Please select a time.'
  };

  ['name', 'email', 'phone'].forEach(id => {
    const el = $('#' + id);
    el.addEventListener('blur', () => setError(id, validators[id]()));
    el.addEventListener('input', () => { if (el.closest('.field').classList.contains('invalid')) setError(id, validators[id]()); });
  });
  dateInput.addEventListener('change', () => { setError('date', validators.date()); setError('time', ''); renderSlots(); });
  dateInput.addEventListener('click', () => { try { dateInput.showPicker(); } catch { /* not supported */ } });
  form.addEventListener('change', e => {
    if (e.target.name === 'guests') setError('guests', '');
    if (e.target.name === 'time') setError('time', '');
  });

  form.addEventListener('submit', e => {
    e.preventDefault();
    if (form.elements.company.value) return; // honeypot tripped

    let ok = true;
    ['name', 'email', 'phone', 'date', 'guests', 'time'].forEach(id => { if (!setError(id, validators[id]())) ok = false; });
    if (!ok) {
      const bad = $('.field.invalid', form);
      const target = $('input', bad);
      if (target) target.focus();
      return;
    }

    const d = Object.fromEntries(new FormData(form));
    const when = parseISO(d.date).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
    const time = $('input[name="time"]:checked + label', form).textContent;
    const party = `${d.guests} ${d.guests === '1' ? 'guest' : 'guests'}`;
    const notes = (d.notes || '').trim();

    const rows = [['Name', d.name.trim()], ['Email', d.email.trim()], ['Phone', d.phone.trim()], ['Party', party], ['Date', when], ['Time', time]];
    if (notes) rows.push(['Requests', notes]);
    $('#reviewList').innerHTML = rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');

    const text = ['Reservation request', '', ...rows.map(([k, v]) => `${k}: ${v}`)].join('\r\n');
    $('#sendMail').href = `mailto:${form.dataset.email}?subject=${encodeURIComponent(`Reservation request: ${party}, ${when}, ${time}`)}&body=${encodeURIComponent(text)}`;

    form.hidden = true;
    review.hidden = false;
    refreshSoon();
    if (lenis) {
      const r = review.getBoundingClientRect();
      lenis.scrollTo(review, { offset: -Math.max(0, (window.innerHeight - r.height) / 2), duration: 0.75, easing: expoOut });
    } else {
      review.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'center' });
    }
    $('#reviewTitle').focus({ preventScroll: true });
  });

  $('#editRequest').addEventListener('click', () => {
    review.hidden = true;
    form.hidden = false;
    refreshSoon();
    $('#name').focus();
  });

  /* ==========================================================
     FOOTER: live open/closed status (restaurant time, New York)
     ========================================================== */
  const statusEl = $('#openStatus');
  const SCHEDULE = { 0: [17, 21.5], 1: null, 2: [18, 23], 3: [18, 23], 4: [18, 23], 5: [18, 23], 6: [18, 23] };
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const fmtHour = (h) => `${Math.floor(h) > 12 ? Math.floor(h) - 12 : Math.floor(h)}${h % 1 ? ':30' : ''} pm`;

  const restaurantNow = () => {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'long', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
    const get = (type) => parts.find(p => p.type === type).value;
    return { day: DAYS.indexOf(get('weekday')), hour: Number(get('hour')) + Number(get('minute')) / 60 };
  };
  const renderStatus = () => {
    let t;
    try { t = restaurantNow(); } catch { return; }
    const hrs = SCHEDULE[t.day];
    let text = '', open = false;
    if (hrs && t.hour >= hrs[0] && t.hour < hrs[1]) { open = true; text = `Open now · until ${fmtHour(hrs[1])}`; }
    else if (hrs && t.hour < hrs[0]) text = `Opens tonight at ${fmtHour(hrs[0])}`;
    else {
      for (let i = 1; i <= 7; i++) {
        const day = (t.day + i) % 7;
        if (SCHEDULE[day]) { text = `Opens ${i === 1 ? 'tomorrow' : DAYS[day]} at ${fmtHour(SCHEDULE[day][0])}`; break; }
      }
    }
    statusEl.textContent = text;
    statusEl.classList.toggle('is-open', open);
    statusEl.hidden = !text;
  };
  renderStatus();
  setInterval(renderStatus, 60000);

  /* ==========================================================
     MOTION  ("Candlelit depth")
     Three signature moments (hero window, menu card, gallery
     corridor) and a quiet layer everywhere else. gsap.matchMedia
     reverts everything when the conditions change:
       - reduced motion: no Lenis, no pins, no scrub, final values
       - below 1024px / no hover: transforms only, no pins
     ========================================================== */
  if (!HAS_GSAP) return;

  const mm = gsap.matchMedia();

  /* ---------- Smooth scrolling (wheel only; touch keeps native momentum) ---------- */
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    if (!HAS_LENIS) return undefined;
    lenis = new window.Lenis({ autoRaf: false, lerp: 0.16, wheelMultiplier: 1.05, smoothWheel: true, syncTouch: false });
    const raf = (time) => lenis.raf(time * 1000);
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    if (body.classList.contains('locked')) lenis.stop(); // a modal was already open
    return () => {
      gsap.ticker.remove(raf);
      gsap.ticker.lagSmoothing(500, 33);
      lenis.destroy();
      lenis = null;
    };
  });

  /* ---------- Scroll choreography ---------- */
  mm.add({
    motion: '(prefers-reduced-motion: no-preference)',
    desktop: '(min-width: 1024px)'
  }, (ctx) => {
    const { motion, desktop } = ctx.conditions;
    if (!motion) {
      counters.forEach(el => { el.textContent = el.dataset.count; });
      return undefined;
    }
    root.classList.add('motion-on');
    const splits = [];

    /* ----- 1. Hero: the window dolly ----- */
    const hero = $('.hero');
    const heroMedia = $('.hero__media');
    const heroFrame = $('[data-hero-window]');
    const heroContent = $('[data-hero-content]');
    const heroLines = $$('.hero__title .line');      // the inner spans keep the CSS entrance
    const heroEarly = $$('.hero__sub, .hero__actions'); // children of .hero__foot (whose opacity the entrance owns)
    const heroInfo = $('.hero__info');
    const heroInfoGrid = $('.hero__info-grid');

    if (hero && heroMedia) {
      if (desktop) {
        gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: { trigger: hero, start: 'top top', end: '+=65%', pin: true, scrub: 0.15, anticipatePin: 1, refreshPriority: 3, invalidateOnRefresh: true }
        })
          .fromTo(heroMedia, { scale: 1 }, { scale: 1.25, duration: 1 }, 0)
          .fromTo(heroFrame, { scale: 1 }, { scale: 1.12, duration: 1, ease: 'power1.in' }, 0)
          .to(heroEarly, { y: 32, autoAlpha: 0, duration: 0.32, stagger: 0.05 }, 0)
          .to(heroInfoGrid, { y: 18, autoAlpha: 0, duration: 0.28 }, 0)
          .fromTo(heroInfo, { clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: 'inset(100% 0% 0% 0%)', duration: 0.4 }, 0.06)
          .to(heroLines[0] || {}, { x: () => -window.innerWidth * 0.06, y: () => -window.innerHeight * 0.12, opacity: 0, duration: 0.8, ease: 'power1.in' }, 0.1)
          .to(heroLines[1] || {}, { x: () => window.innerWidth * 0.06, y: () => window.innerHeight * 0.08, opacity: 0, duration: 0.8, ease: 'power1.in' }, 0.1)
          .to(heroContent, { opacity: 0, duration: 0.3 }, 0.62); // opacity, not visibility: the h1 stays in the accessibility tree
      } else {
        gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true, invalidateOnRefresh: true }
        })
          .fromTo(heroMedia, { yPercent: 0, scale: 1 }, { yPercent: 12, scale: 1.08 }, 0)
          .to(heroContent, { y: () => -window.innerHeight * 0.08, opacity: 0.15 }, 0)
          .to(heroLines[0] || {}, { xPercent: -4 }, 0)
          .to(heroLines[1] || {}, { xPercent: 4 }, 0);
      }
    }

    /* ----- Titles: lines slide up out of a mask ----- */
    if (SplitText) {
      $$('[data-split]').forEach(el => {
        el.classList.add('in'); // the element itself shows; its lines do the reveal
        splits.push(SplitText.create(el, {
          type: 'lines', mask: 'lines', linesClass: 'split-line', aria: 'none', autoSplit: true,
          onSplit: (self) => gsap.from(self.lines, {
            yPercent: 105, duration: 0.65, ease: 'expo.out', stagger: 0.05,
            scrollTrigger: { trigger: el, start: 'top 90%', once: true }
          })
        }));
      });
    }

    /* ----- About: depth layers drift at different rates ----- */
    const aboutVisual = $('[data-about-visual]');
    if (aboutVisual) {
      if (desktop) gsap.set(aboutVisual, { perspective: 1100 });
      $$('[data-depth]', aboutVisual).forEach(el => {
        const d = parseFloat(el.dataset.depth) || 0;
        const range = desktop ? 130 : 60;
        gsap.fromTo(el,
          { y: d * range, rotationY: desktop ? -d * 6 : 0, z: desktop ? -d * 50 : 0 },
          { y: -d * range, rotationY: desktop ? d * 6 : 0, z: desktop ? d * 30 : 0, ease: 'none',
            scrollTrigger: { trigger: aboutVisual, start: 'top bottom', end: 'bottom top', scrub: true } });
      });
    }

    /* ----- Counters ----- */
    counters.forEach(el => {
      const end = Number(el.dataset.count);
      const o = { v: 0 };
      el.textContent = '0';
      gsap.to(o, {
        v: end, duration: 0.9, ease: 'expo.out',
        onUpdate: () => { el.textContent = Math.round(o.v); },
        onComplete: () => { el.textContent = end; },
        scrollTrigger: { trigger: el, start: 'top 88%', once: true }
      });
    });

    /* ----- 2. Menu: the card lifts flat out of the dark room ----- */
    const card = $('[data-menu-card]');
    if (card && card.parentElement) {
      gsap.set(card.parentElement, { perspective: desktop ? 1600 : 1200 });
      gsap.fromTo(card,
        { rotationX: desktop ? 14 : 7, y: desktop ? 90 : 48, scale: 0.96, transformOrigin: '50% 0%',
          boxShadow: '0 12px 24px -16px rgba(0, 0, 0, .5), 0 4px 12px -8px rgba(0, 0, 0, .4)' },
        { rotationX: 0, y: 0, scale: 1, ease: 'power3.out',
          boxShadow: '0 50px 90px -40px rgba(0, 0, 0, .85), 0 18px 40px -22px rgba(0, 0, 0, .6)',
          scrollTrigger: { trigger: card, start: 'top bottom', end: 'top 62%', scrub: 0.12 } });
    }

    /* ----- 3. Gallery: a corridor of tiles travelling toward the camera ----- */
    const corridor = $('[data-corridor]');
    const stage = $('[data-corridor-stage]');
    const tiles = stage ? $$('.g-item', stage) : [];
    if (corridor && stage && tiles.length) {
      if (desktop) {
        root.classList.add('corridor-on'); // switches the grid to the perspective stage (style.css)
        const tl = gsap.timeline({
          defaults: { ease: 'power3.out' },
          scrollTrigger: { trigger: corridor, start: 'top top', end: '+=95%', pin: true, scrub: 0.15, anticipatePin: 1, refreshPriority: 2 }
        });
        // All tiles start and travel together; depth comes from their different
        // starting distances (data-z), not from a stagger.
        tiles.forEach((tile, i) => {
          const z = gsap.utils.clamp(-1, 1, parseFloat(tile.dataset.z) || 0);
          const col = (i % 3) - 1; // -1 left, 0 centre, 1 right
          const overshoot = z > 0.5;
          tl.fromTo(tile,
            { z: -420 - (z + 1) * 320, x: col * 60, y: (z - 0.2) * 40, rotationY: -col * 6, autoAlpha: 0.12 },
            { z: overshoot ? 60 : 0, x: 0, y: 0, rotationY: 0, autoAlpha: 1, duration: 0.6 },
            0);
          if (overshoot) tl.to(tile, { z: 0, duration: 0.12, ease: 'power2.out' }, 0.6);
        });
        tl.to({}, { duration: 0.12 }, 0.72); // a beat at rest: the grid is readable and clickable

        // The corridor turns the clip-path curtain off, so hold the photos back
        // with opacity until the whole group is ready, then fade them in together.
        const group = revealGroups.get(stage);
        if (group && !group.done) {
          const imgs = tiles.map(t => $('img', t)).filter(Boolean);
          gsap.set(imgs, { opacity: 0 });
          group.onReveal(() => ctx.add(() => gsap.to(imgs, { opacity: 1, duration: 0.8, ease: 'power2.out', overwrite: true })));
        }
      } else {
        root.classList.add('tile-parallax');
        tiles.forEach(tile => {
          const img = $('img', tile);
          if (!img) return;
          gsap.fromTo(img, { yPercent: -6, scale: 1.14 }, {
            yPercent: 6, scale: 1.14, ease: 'none',
            scrollTrigger: { trigger: tile, start: 'top bottom', end: 'bottom top', scrub: true }
          });
        });
      }
    }

    /* ----- Reservation backdrop: slow plate parallax (the form itself stays still) ----- */
    const plate = $('[data-plate]');
    if (plate) {
      gsap.fromTo(plate, { yPercent: -5 }, {
        yPercent: 5, ease: 'none',
        scrollTrigger: { trigger: plate.parentElement, start: 'top bottom', end: 'bottom top', scrub: true }
      });
    }

    /* ----- Footer wordmark rises out of the bottom edge ----- */
    const wordmark = $('[data-wordmark]');
    if (wordmark) {
      gsap.fromTo(wordmark, { yPercent: 38, autoAlpha: 0 }, {
        yPercent: 0, autoAlpha: 1, ease: 'power2.out',
        scrollTrigger: { trigger: wordmark, start: 'top bottom', end: 'max', scrub: 0.15 }
      });
    }

    return () => {
      splits.forEach(s => s.revert());
      root.classList.remove('motion-on', 'corridor-on', 'tile-parallax');
      counters.forEach(el => { el.textContent = el.dataset.count; });
    };
  });

  /* ---------- Keep trigger positions honest as fonts, photos and content settle ---------- */
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refreshSoon);
  $$('img').forEach(img => { if (!img.complete) img.addEventListener('load', refreshSoon, { once: true }); });
  window.addEventListener('load', refreshSoon);
  if ('ResizeObserver' in window) new ResizeObserver(refreshSoon).observe($('main'));
})();
