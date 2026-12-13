/* ==========================================================
   MAISON — Interactions
   ========================================================== */
(() => {
  'use strict';

  const $  = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const body = document.body;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const pad = n => String(n).padStart(2, '0');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const setInert = (els, state) => els.forEach(el => { if (el) el.inert = state; });
  const store = {
    get(k) { try { return sessionStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch { /* storage unavailable */ } }
  };

  /* ---------- Loader (shorter on repeat visits within a session) ---------- */
  const reveal = () => {
    if (body.classList.contains('loaded')) return;
    body.classList.add('loaded');
    store.set('maison-seen', '1');
  };
  const introDelay = reduceMotion.matches ? 0 : (store.get('maison-seen') ? 500 : 1700);
  if (document.readyState === 'complete') setTimeout(reveal, introDelay);
  else window.addEventListener('load', () => setTimeout(reveal, introDelay));
  setTimeout(reveal, 4500); // safety fallback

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
    setInert([$('main'), $('footer')], open);
    if (open) requestAnimationFrame(() => { const first = $('a', links); if (first) first.focus(); });
    else if (wasOpen) toggle.focus();
  };
  toggle.addEventListener('click', () => setMenu(!links.classList.contains('open')));
  mobileQuery.addEventListener('change', e => { if (!e.matches && links.classList.contains('open')) setMenu(false); });

  /* ---------- Scroll: nav state, progress bar, hero parallax ---------- */
  const bar = $('#progressBar');
  const heroMedia = $('.hero__media');
  let ticking = false;
  const onScroll = () => {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    nav.classList.toggle('scrolled', y > 60);
    bar.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
    if (y < window.innerHeight * 1.2 && !reduceMotion.matches) {
      heroMedia.style.transform = `translate3d(0, ${y * 0.22}px, 0)`;
    }
    ticking = false;
  };
  const queueScroll = () => { if (!ticking) { requestAnimationFrame(onScroll); ticking = true; } };
  window.addEventListener('scroll', queueScroll, { passive: true });
  window.addEventListener('resize', queueScroll);
  onScroll();

  /* ---------- Eased in-page scrolling ---------- */
  let scrollRaf = 0;
  const easeInOut = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const scrollToY = (y, done) => {
    cancelAnimationFrame(scrollRaf);
    const start = window.scrollY, dist = y - start;
    if (reduceMotion.matches || Math.abs(dist) < 2) { window.scrollTo(0, y); if (done) done(); return; }
    const dur = Math.min(1500, Math.max(700, Math.abs(dist) * 0.45));
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      window.scrollTo(0, start + dist * easeInOut(p));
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
    if (links.classList.contains('open')) setMenu(false);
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
     ========================================================== */
  $$('[data-stagger]').forEach(group => {
    $$('.reveal', group).forEach((el, i) => el.style.setProperty('--d', `${i * 0.09}s`));
  });
  const revealObserver = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('in'); obs.unobserve(entry.target); }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  $$('.reveal, .reveal--mask').forEach(el => revealObserver.observe(el));

  const counters = $$('[data-count]');
  if (!reduceMotion.matches) counters.forEach(el => { el.textContent = '0'; });
  const countObserver = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      obs.unobserve(entry.target);
      const el = entry.target, end = Number(el.dataset.count);
      if (reduceMotion.matches) { el.textContent = end; return; }
      const t0 = performance.now();
      const tick = (now) => {
        const p = Math.min(1, (now - t0) / 1600);
        el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }, { threshold: 0.6 });
  counters.forEach(el => countObserver.observe(el));

  // Keeps the layout elegant if a photo ever fails to load
  $$('img').forEach(img => img.addEventListener('error', () => { img.style.opacity = '0'; }));

  /* ==========================================================
     MENU  (edit the dishes and prices here)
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
      { name: 'Côte de Boeuf for Two', desc: 'Bone marrow, pomme purée, bordelaise, garden greens', price: 148, tags: ['GF'] },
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
      { name: 'Petit Fours', desc: 'Our pastry chef’s daily selection', price: 12, tags: ['V'] }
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
  const DIET = { V: 'vegetarian', GF: 'gluten-free' };

  const tabsEl  = $('#menuTabs');
  const panelEl = $('#menuPanel');
  const cats = Object.keys(MENU);
  const tabId = c => 'tab-' + c.toLowerCase();
  let menuTimer = 0;

  const renderMenu = (cat) => {
    const items = MENU[cat].map((it, i) => {
      const tags = it.tags || [];
      return `
      <li class="menu__item" style="--i:${i}">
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
  };

  const selectTab = (cat) => {
    $$('.menu__tab', tabsEl).forEach(t => {
      const active = t.dataset.cat === cat;
      t.setAttribute('aria-selected', String(active));
      t.tabIndex = active ? 0 : -1;
    });
    panelEl.setAttribute('aria-labelledby', tabId(cat));
    clearTimeout(menuTimer);
    if (reduceMotion.matches) { renderMenu(cat); return; }
    panelEl.style.opacity = 0;
    menuTimer = setTimeout(() => { renderMenu(cat); panelEl.style.opacity = 1; }, 220);
  };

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
    setInert([$('header'), $('main'), $('footer')], true);
    showImage(i);
    $('#lbClose').focus();
  };
  const closeLB = () => {
    lb.classList.remove('open');
    body.classList.remove('locked');
    setInert([$('header'), $('main'), $('footer')], false);
    closeTimer = setTimeout(() => { lb.hidden = true; lbImg.removeAttribute('src'); }, 450);
    if (lastFocus) lastFocus.focus();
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
    review.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'center' });
    $('#reviewTitle').focus({ preventScroll: true });
  });

  $('#editRequest').addEventListener('click', () => {
    review.hidden = true;
    form.hidden = false;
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
})();
