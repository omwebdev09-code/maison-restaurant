/* ==========================================================
   MAISON — Interactions
   ========================================================== */
(() => {
  'use strict';

  const $  = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  /* ---------- Loader ---------- */
  const reveal = () => document.body.classList.add('loaded');
  window.addEventListener('load', () => setTimeout(reveal, 1700));
  setTimeout(reveal, 4000); // safety fallback

  /* ---------- Footer year ---------- */
  $('#year').textContent = new Date().getFullYear();

  /* ---------- Navigation ---------- */
  const nav = $('#nav');
  const toggle = $('#navToggle');
  const links = $('#navLinks');

  const setMenu = (open) => {
    links.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', open);
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.body.classList.toggle('locked', open);
  };
  toggle.addEventListener('click', () => setMenu(!links.classList.contains('open')));
  $$('a', links).forEach(a => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  /* ---------- Scroll: nav state + hero parallax ---------- */
  const heroMedia = $('.hero__media');
  let ticking = false;
  const onScroll = () => {
    const y = window.scrollY;
    nav.classList.toggle('scrolled', y > 60);
    if (y < window.innerHeight * 1.2 && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      heroMedia.style.transform = `translate3d(0, ${y * 0.22}px, 0)`;
    }
    ticking = false;
  };
  window.addEventListener('scroll', () => {
    if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
  }, { passive: true });
  onScroll();

  /* ---------- Active link highlighting ---------- */
  const navLinks = $$('a[data-link]');
  const sections = navLinks.map(a => $(a.getAttribute('href'))).filter(Boolean);
  const spy = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        navLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + entry.target.id));
      }
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach(s => spy.observe(s));

  /* ---------- Reveal on scroll ---------- */
  const revealObserver = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  $$('.reveal').forEach(el => revealObserver.observe(el));

  /* ---------- Broken image fallback (keeps layout elegant) ---------- */
  $$('img').forEach(img => {
    img.addEventListener('error', () => { img.style.opacity = '0'; });
  });

  /* ==========================================================
     MENU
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

  const tabsEl  = $('#menuTabs');
  const panelEl = $('#menuPanel');
  const cats = Object.keys(MENU);

  const renderMenu = (cat) => {
    const items = MENU[cat].map((it, i) => `
      <article class="menu__item" style="--i:${i}">
        <div class="menu__top">
          <h3 class="menu__name">${it.name}${(it.tags || []).map(t => `<span class="tag">${t}</span>`).join('')}</h3>
          <span class="menu__dots" aria-hidden="true"></span>
          <span class="menu__price">$${it.price}</span>
        </div>
        <p class="menu__desc">${it.desc}</p>
      </article>`).join('');
    panelEl.innerHTML = `<div class="menu__list">${items}</div>`;
    panelEl.setAttribute('aria-label', cat);
  };

  const selectTab = (cat) => {
    $$('.menu__tab', tabsEl).forEach(t => {
      const active = t.dataset.cat === cat;
      t.setAttribute('aria-selected', active);
      t.tabIndex = active ? 0 : -1;
    });
    panelEl.style.opacity = 0;
    setTimeout(() => { renderMenu(cat); panelEl.style.opacity = 1; }, 220);
  };

  tabsEl.innerHTML = cats.map((c, i) =>
    `<button class="menu__tab" role="tab" data-cat="${c}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">${c}</button>`
  ).join('');
  panelEl.style.transition = 'opacity .25s ease';
  renderMenu(cats[0]);

  tabsEl.addEventListener('click', e => {
    const tab = e.target.closest('.menu__tab');
    if (tab && tab.getAttribute('aria-selected') !== 'true') selectTab(tab.dataset.cat);
  });
  tabsEl.addEventListener('keydown', e => {
    if (!['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
    const tabs = $$('.menu__tab', tabsEl);
    const idx = tabs.findIndex(t => t.getAttribute('aria-selected') === 'true');
    const next = tabs[(idx + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
    next.focus(); selectTab(next.dataset.cat);
  });

  /* ==========================================================
     GALLERY LIGHTBOX
     ========================================================== */
  const items = $$('.g-item');
  const lb = $('#lightbox');
  const lbImg = $('#lbImg');
  const lbCap = $('#lbCaption');
  let current = 0, lastFocus = null;

  const showImage = (i) => {
    current = (i + items.length) % items.length;
    const el = items[current];
    const img = $('img', el);
    lbImg.style.animation = 'none'; void lbImg.offsetWidth; lbImg.style.animation = '';
    lbImg.src = img.src.replace(/w=\d+/, 'w=1800');
    lbImg.alt = img.alt;
    lbCap.textContent = el.dataset.caption || img.alt;
  };
  const openLB = (i) => {
    lastFocus = document.activeElement;
    lb.hidden = false;
    requestAnimationFrame(() => lb.classList.add('open'));
    document.body.classList.add('locked');
    showImage(i);
    $('#lbClose').focus();
  };
  const closeLB = () => {
    lb.classList.remove('open');
    document.body.classList.remove('locked');
    setTimeout(() => { lb.hidden = true; lbImg.src = ''; }, 450);
    if (lastFocus) lastFocus.focus();
  };

  items.forEach((el, i) => el.addEventListener('click', () => openLB(i)));
  $('#lbClose').addEventListener('click', closeLB);
  $('#lbPrev').addEventListener('click', () => showImage(current - 1));
  $('#lbNext').addEventListener('click', () => showImage(current + 1));
  lb.addEventListener('click', e => { if (e.target === lb) closeLB(); });
  document.addEventListener('keydown', e => {
    if (lb.hidden) return;
    if (e.key === 'Escape') closeLB();
    if (e.key === 'ArrowLeft') showImage(current - 1);
    if (e.key === 'ArrowRight') showImage(current + 1);
  });

  // Touch swipe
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
     ========================================================== */
  const form = $('#reserveForm');
  const success = $('#formSuccess');
  const dateInput = $('#date');
  const timeSelect = $('#time');

  // Local YYYY-MM-DD
  const toISO = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const today = new Date();
  const maxDate = new Date(); maxDate.setDate(today.getDate() + 30);
  dateInput.min = toISO(today);
  dateInput.max = toISO(maxDate);

  const slotsFor = (day) => {
    // 0 = Sunday ... 1 = Monday
    if (day === 1) return null;
    const start = day === 0 ? 17 : 18;
    const end   = day === 0 ? 21.5 : 23;
    const out = [];
    for (let h = start; h <= end - 1; h += 0.5) {
      const hr = Math.floor(h), min = h % 1 ? '30' : '00';
      const hr12 = hr > 12 ? hr - 12 : hr;
      out.push(`${hr12}:${min} pm`);
    }
    return out;
  };

  const setError = (input, msg) => {
    const field = input.closest('.field');
    field.classList.toggle('invalid', !!msg);
    $('.err', field).textContent = msg || '';
    return !msg;
  };

  dateInput.addEventListener('change', () => {
    if (!dateInput.value) return;
    const [y, m, d] = dateInput.value.split('-').map(Number);
    const slots = slotsFor(new Date(y, m - 1, d).getDay());
    if (!slots) {
      timeSelect.innerHTML = '<option value="" disabled selected>Closed on Mondays</option>';
      setError(dateInput, 'We are closed on Mondays — please choose another date.');
      return;
    }
    setError(dateInput, '');
    timeSelect.innerHTML = '<option value="" disabled selected>Select a time</option>' +
      slots.map(s => `<option>${s}</option>`).join('');
  });

  const validators = {
    name:   v => v.trim().length >= 2 ? '' : 'Please enter your full name.',
    email:  v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'Please enter a valid email address.',
    phone:  v => v.replace(/\D/g, '').length >= 7 ? '' : 'Please enter a valid phone number.',
    guests: v => v ? '' : 'Please select the number of guests.',
    date:   v => v ? '' : 'Please choose a date.',
    time:   v => v ? '' : 'Please select a time.'
  };

  Object.keys(validators).forEach(id => {
    const el = $('#' + id);
    el.addEventListener('blur', () => { if (id !== 'date') setError(el, validators[id](el.value)); });
    el.addEventListener('input', () => { if (el.closest('.field').classList.contains('invalid') && id !== 'date') setError(el, validators[id](el.value)); });
  });

  form.addEventListener('submit', e => {
    e.preventDefault();
    let ok = true;
    Object.keys(validators).forEach(id => {
      const el = $('#' + id);
      const msg = (id === 'date' && el.closest('.field').classList.contains('invalid') && el.value)
        ? 'We are closed on Mondays — please choose another date.'
        : validators[id](el.value);
      if (!setError(el, msg)) ok = false;
    });
    if (!ok) { const first = $('.field.invalid input, .field.invalid select', form); if (first) first.focus(); return; }

    // ------------------------------------------------------------------
    // TODO: send the data to your backend / booking service here, e.g.
    // fetch('/api/reserve', { method: 'POST', body: new FormData(form) })
    // ------------------------------------------------------------------
    const data = Object.fromEntries(new FormData(form));
    const [y, m, d] = data.date.split('-').map(Number);
    const pretty = new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
    const first = data.name.trim().split(' ')[0];

    $('#successName').textContent = ', ' + first;
    $('#successMsg').textContent =
      `Your request for ${data.guests} ${data.guests === '1' ? 'guest' : 'guests'} on ${pretty} at ${data.time} has been received. We will confirm by email to ${data.email} shortly.`;

    form.hidden = true;
    success.hidden = false;
    success.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  $('#resetForm').addEventListener('click', () => {
    form.reset();
    timeSelect.innerHTML = '<option value="" disabled selected>Choose a date first</option>';
    $$('.field.invalid', form).forEach(f => f.classList.remove('invalid'));
    $$('.err', form).forEach(x => x.textContent = '');
    success.hidden = true;
    form.hidden = false;
  });
})();