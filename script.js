/* =============================================================
 * Largerthan — main client script (v2)
 * Залежить від /db.js (window.DB) та data/db.json
 *
 * Модулі (всі активуються в DOMContentLoaded):
 *   loader, theme, scrollProgress, header, burger, scrollToTop,
 *   counters, modals (video/donate/volunteer/project), forms,
 *   testimonialsSlider, faqAccordion, dynamicData (services,
 *   features, programs, gallery, blog, projects, testimonials,
 *   faq), search, likes, comments, share, toasts, confetti,
 *   cursor, tilt, parallax, FAB, achievements, easterEgg.
 * ============================================================= */

(() => {
  'use strict';

  // ============= Utility =====================================
  const $  = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const escapeHtml = (s) =>
    String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  const fmtUah = (n) =>
    new Intl.NumberFormat('uk-UA').format(Math.round(n)) + ' ₴';
  const fmtDate = (iso) => {
    try {
      return new Date(iso).toLocaleString('uk-UA', { dateStyle: 'short', timeStyle: 'short' });
    } catch (e) {
      return iso || '';
    }
  };

  // ============= Toast =======================================
  function ensureToastContainer() {
    let c = $('.toast-container');
    if (!c) {
      c = document.createElement('div');
      c.className = 'toast-container';
      document.body.appendChild(c);
    }
    return c;
  }
  function toast(message, type = 'info', timeout = 4200) {
    const c = ensureToastContainer();
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    const icon =
      type === 'success' ? 'fa-circle-check'
      : type === 'error' ? 'fa-circle-exclamation'
      : 'fa-circle-info';
    el.innerHTML = `<i class="fas ${icon}"></i><span>${escapeHtml(message)}</span>`;
    c.appendChild(el);
    setTimeout(() => {
      el.classList.add('hide');
      setTimeout(() => el.remove(), 320);
    }, timeout);
    return el;
  }

  // ============= Theme =======================================
  function initTheme() {
    const saved = (window.DB && DB.prefs.get('theme', null)) ||
                  (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    document.documentElement.setAttribute('data-theme', saved);
    const btn = $('#themeToggle');
    if (btn) {
      btn.addEventListener('click', () => {
        const cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
        const next = cur === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        if (window.DB) DB.prefs.set('theme', next);
        toast(next === 'dark' ? 'Темна тема активована 🌙' : 'Світла тема активована ☀️', 'info', 1800);
      });
    }
  }

  // ============= Scroll progress =============================
  function initScrollProgress() {
    let bar = $('.scroll-progress');
    if (!bar) {
      bar = document.createElement('div');
      bar.className = 'scroll-progress';
      document.body.appendChild(bar);
    }
    const update = () => {
      const h = document.documentElement;
      const pct = (h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)) * 100;
      bar.style.width = pct + '%';
    };
    window.addEventListener('scroll', update, { passive: true });
    update();
  }

  // ============= Header scroll ===============================
  function initHeader() {
    const header = $('.header');
    if (!header) return;
    const update = () => header.classList.toggle('scrolled', window.scrollY > 40);
    update();
    window.addEventListener('scroll', update, { passive: true });
  }

  // ============= Burger ======================================
  function initBurger() {
    const burgerMenu = $('.burger-menu');
    const nav = $('.nav');
    const burgerIcon = $('.burger-icon');
    if (!burgerMenu || !nav) return;
    const close = () => {
      nav.classList.remove('nav-active');
      burgerIcon && burgerIcon.classList.remove('active');
      document.body.style.overflow = '';
    };
    burgerMenu.addEventListener('click', () => {
      nav.classList.toggle('nav-active');
      burgerIcon && burgerIcon.classList.toggle('active');
      document.body.style.overflow = nav.classList.contains('nav-active') ? 'hidden' : '';
    });
    $$('.nav-list li a').forEach((a) => a.addEventListener('click', close));
  }

  // ============= Scroll-to-top ===============================
  function initScrollTop() {
    const btn = $('#scrollToTop');
    if (!btn) return;
    window.addEventListener('scroll', () => {
      btn.classList.toggle('active', window.scrollY > 300);
    }, { passive: true });
    btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  }

  // ============= Counters ====================================
  function animateCounter(el) {
    const target = parseInt(el.getAttribute('data-count'), 10);
    if (Number.isNaN(target)) return;
    const duration = 1800;
    const start = performance.now();
    const startVal = 0;
    const easeOut = (t) => 1 - Math.pow(1 - t, 3);
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const v = Math.round(startVal + (target - startVal) * easeOut(t));
      el.textContent = v.toLocaleString('uk-UA');
      if (t < 1) requestAnimationFrame(tick);
      else el.textContent = target.toLocaleString('uk-UA');
    };
    requestAnimationFrame(tick);
  }
  function initCounters() {
    const counters = $$('.stat-number[data-count], .counter[data-count]');
    if (!counters.length) return;
    const obs = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) { animateCounter(e.target); obs.unobserve(e.target); }
      }),
      { threshold: 0.5 }
    );
    counters.forEach((c) => obs.observe(c));
  }

  // ============= Modals (donate, volunteer, project, video) ==
  function openModal(modal)  { if (!modal) return; modal.classList.add('active'); modal.classList.add('show'); document.body.style.overflow = 'hidden'; }
  function closeModal(modal) { if (!modal) return; modal.classList.remove('active'); modal.classList.remove('show'); document.body.style.overflow = ''; }

  function initModals() {
    const donateModal    = $('#donateModal');
    const volunteerModal = $('#volunteerModal');
    const videoModal     = $('#videoModal');
    const projectModal   = $('#projectModal');
    const mainVideo      = $('#mainVideo');

    // open buttons
    $$('.open-donate-modal, .btn-donate').forEach((b) =>
      b.addEventListener('click', (e) => { e.preventDefault(); openModal(donateModal); })
    );
    $$('.open-volunteer-modal, .btn-volunteer').forEach((b) =>
      b.addEventListener('click', (e) => { e.preventDefault(); openModal(volunteerModal); })
    );
    $$('.btn-video, .video-wrapper, #openModalBtn').forEach((b) =>
      b.addEventListener('click', (e) => {
        e.preventDefault();
        if (videoModal) {
          openModal(videoModal);
          if (mainVideo) { try { mainVideo.play(); } catch (err) {} }
        }
      })
    );

    // close buttons
    $$('.modal-close-btn, .close-modal').forEach((b) =>
      b.addEventListener('click', () => {
        [donateModal, volunteerModal, projectModal, videoModal].forEach(closeModal);
        if (mainVideo) { mainVideo.pause(); mainVideo.currentTime = 0; }
      })
    );
    [donateModal, volunteerModal, projectModal, videoModal].forEach((m) => {
      if (!m) return;
      m.addEventListener('click', (e) => {
        if (e.target === m) {
          closeModal(m);
          if (m === videoModal && mainVideo) { mainVideo.pause(); mainVideo.currentTime = 0; }
        }
      });
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        [donateModal, volunteerModal, projectModal, videoModal].forEach(closeModal);
      }
    });

    // amount buttons
    const amountBtns = $$('.amount-btn');
    const customAmountDiv = $('.custom-amount');
    amountBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        amountBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        if (customAmountDiv) {
          customAmountDiv.style.display =
            btn.getAttribute('data-amount') === 'other' ? 'block' : 'none';
        }
      });
    });

    // donate form
    const donateForm = $('#donateForm');
    if (donateForm) {
      donateForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const sel = $('.amount-btn.active');
        let amount = 0;
        if (sel) {
          if (sel.getAttribute('data-amount') === 'other') {
            amount = parseFloat($('#customAmount')?.value || '0');
          } else {
            amount = parseFloat(sel.getAttribute('data-amount'));
          }
        }
        if (!amount || amount <= 0) {
          toast('Будь ласка, оберіть або введіть суму пожертви', 'error');
          return;
        }
        const name    = $('#donateName')?.value.trim() || '';
        const surname = $('#donateSurname')?.value.trim() || '';
        const email   = $('#donateEmail')?.value.trim() || '';
        if (window.DB) {
          DB.add('donations', { amount, name, surname, email });
        }
        toast(`Дякуємо за пожертву ${fmtUah(amount)}! ❤️`, 'success', 5000);
        closeModal(donateModal);
        donateForm.reset();
        $$('.amount-btn').forEach((b) => b.classList.remove('active'));
        if (customAmountDiv) customAmountDiv.style.display = 'none';
        confettiBurst({ origin: { y: 0.4 } });
        updateLiveCounters();
        runAchievements();
      });
    }

    // volunteer form
    const volunteerForm = $('#volunteerForm');
    if (volunteerForm) {
      volunteerForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const data = {
          name:    $('#volunteerName')?.value.trim()    || '',
          surname: $('#volunteerSurname')?.value.trim() || '',
          email:   $('#volunteerEmail')?.value.trim()   || '',
          phone:   $('#volunteerPhone')?.value.trim()   || '',
          message: $('#volunteerMessage')?.value.trim() || ''
        };
        if (!data.name || !data.email) {
          toast("Заповніть, будь ласка, обов'язкові поля", 'error');
          return;
        }
        if (window.DB) DB.add('volunteers', data);
        toast('Дякуємо! Координатор зв\'яжеться з вами найближчим часом ✨', 'success', 4500);
        closeModal(volunteerModal);
        volunteerForm.reset();
        runAchievements();
      });
    }
  }

  // ============= Project modal (what-we-do) ==================
  function initProjectModals(projects) {
    const modal = $('#projectModal');
    const map = new Map(projects.map((p) => [p.id, p]));
    $$('.project-details-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const key = btn.getAttribute('data-project');
        const proj = map.get(key);
        if (proj && modal) {
          const title = modal.querySelector('.modal-title');
          const body  = modal.querySelector('.modal-body');
          if (title) title.textContent = proj.title;
          if (body)  body.innerHTML  = `<p>${escapeHtml(proj.long || proj.desc)}</p>`;
          openModal(modal);
        }
      });
    });
  }

  // ============= Testimonials ================================
  function initTestimonials() {
    const cards = $$('.testimonial-card');
    if (!cards.length) return;
    const dots  = $$('.testimonial-dots .dot');
    const prev  = $('.testimonial-prev');
    const next  = $('.testimonial-next');
    let idx = 0;
    const show = (i) => {
      i = (i + cards.length) % cards.length;
      cards.forEach((c) => c.classList.remove('active'));
      dots.forEach((d) => d.classList.remove('active'));
      cards[i].classList.add('active');
      dots[i] && dots[i].classList.add('active');
      idx = i;
    };
    prev && prev.addEventListener('click', () => show(idx - 1));
    next && next.addEventListener('click', () => show(idx + 1));
    dots.forEach((d, i) => d.addEventListener('click', () => show(i)));
    let timer = setInterval(() => show(idx + 1), 7000);
    cards.forEach((c) =>
      c.addEventListener('mouseenter', () => clearInterval(timer))
    );
  }

  // ============= FAQ accordion ===============================
  function initFaq() {
    $$('.faq-item').forEach((item) => {
      const q = item.querySelector('.faq-question');
      if (!q) return;
      q.addEventListener('click', () => {
        const wasActive = item.classList.contains('active');
        $$('.faq-item').forEach((f) => f.classList.remove('active'));
        if (!wasActive) item.classList.add('active');
      });
    });
  }

  // ============= Contact / Subscribe forms ===================
  function isValidEmail(s) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s); }

  function initContactForm() {
    const form = $('#contactForm');
    if (!form) return;
    const formMessage = $('#formMessage');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name    = $('#name')?.value.trim()    || '';
      const surname = $('#surname')?.value.trim() || '';
      const email   = $('#email')?.value.trim()   || '';
      const phone   = $('#phone')?.value.trim()   || '';
      const subject = $('#subject')?.value.trim() || '';
      const message = $('#message')?.value.trim() || '';
      if (!name || !email || !subject || !message) {
        toast("Заповніть, будь ласка, всі обов'язкові поля", 'error');
        return;
      }
      if (!isValidEmail(email)) {
        toast('Будь ласка, введіть коректний email', 'error');
        return;
      }
      if (window.DB) DB.add('contacts', { name, surname, email, phone, subject, message });
      if (formMessage) {
        formMessage.textContent = 'Дякуємо! Ваше повідомлення відправлено. Ми зв\'яжемося з вами найближчим часом.';
        formMessage.className = 'success';
        formMessage.style.display = 'block';
        setTimeout(() => (formMessage.style.display = 'none'), 5000);
      }
      toast('Повідомлення надіслано! ✉️', 'success');
      form.reset();
    });
  }

  function initSubscribeForms() {
    $$('.subscribe-form').forEach((form) => {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const input = form.querySelector('input[type="email"]');
        const email = (input && input.value.trim()) || '';
        if (!email)             return toast('Введіть email', 'error');
        if (!isValidEmail(email)) return toast('Невірний email', 'error');
        if (window.DB) DB.add('subscribers', { email });
        toast('Дякуємо за підписку!', 'success');
        if (input) input.value = '';
      });
    });
  }

  // ============= Cookies =====================================
  function initCookies() {
    const cc = $('#cookieConsent');
    if (!cc) return;
    if (window.DB && DB.prefs.get('cookies', false)) return;
    if (localStorage.getItem('cookieAccepted')) return;
    setTimeout(() => cc.classList.add('show'), 1500);
    cc.querySelector('.cookie-accept')?.addEventListener('click', () => {
      localStorage.setItem('cookieAccepted', 'true');
      if (window.DB) DB.prefs.set('cookies', true);
      cc.classList.remove('show');
    });
  }

  // ============= Smooth scroll ===============================
  function initSmoothScroll() {
    $$('a[href^="#"]').forEach((a) => {
      a.addEventListener('click', (e) => {
        const target = a.getAttribute('href');
        if (!target || target === '#') return;
        const el = document.querySelector(target);
        if (el) { e.preventDefault(); el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      });
    });
  }

  // ============= Reveal on scroll ============================
  function initRevealOnScroll() {
    const els = $$('.service-card, .project-card, .event-card, .feature-item, .program-card, .value-card, .team-card, .blog-card, .video-card, .gallery-item, .info-card, .mission-card, .vision-card, .testimonial-card');
    if (!els.length) return;
    els.forEach((e) => e.classList.add('reveal'));
    const obs = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('visible'); obs.unobserve(e.target); } }),
      { threshold: 0.1 }
    );
    els.forEach((el) => obs.observe(el));
  }

  // ============= Custom cursor ==============================
  function initCustomCursor() {
    if (window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 901) return;
    const dot = document.createElement('div');
    const ring = document.createElement('div');
    dot.className = 'cursor-dot';
    ring.className = 'cursor-ring';
    document.body.appendChild(dot);
    document.body.appendChild(ring);
    document.body.classList.add('has-custom-cursor');

    let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y;
    document.addEventListener('mousemove', (e) => { x = e.clientX; y = e.clientY; });
    const tick = () => {
      rx += (x - rx) * 0.18;
      ry += (y - ry) * 0.18;
      dot.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
      ring.style.transform = `translate(${rx}px, ${ry}px) translate(-50%, -50%)`;
      requestAnimationFrame(tick);
    };
    tick();
    const hoverables = 'a, button, .like-btn, .share-btn, .filter-btn, .amount-btn, .icon-btn, .fab, .nav-list li';
    document.addEventListener('mouseover', (e) => {
      if (e.target.closest && e.target.closest(hoverables)) ring.classList.add('hover');
    });
    document.addEventListener('mouseout', (e) => {
      if (e.target.closest && e.target.closest(hoverables)) ring.classList.remove('hover');
    });
  }

  // ============= Tilt cards =================================
  function initTilt() {
    if (window.matchMedia('(pointer: coarse)').matches) return;
    const cards = $$('.service-card, .program-card, .blog-card, .video-card, .feature-item, .project-card, .value-card, .info-card, .team-card');
    cards.forEach((card) => {
      card.classList.add('tilt');
      const handler = (e) => {
        const rect = card.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width  - 0.5;
        const py = (e.clientY - rect.top)  / rect.height - 0.5;
        card.style.transform = `perspective(900px) rotateX(${(-py * 6).toFixed(2)}deg) rotateY(${(px * 8).toFixed(2)}deg) translateY(-4px)`;
      };
      card.addEventListener('mousemove', handler);
      card.addEventListener('mouseleave', () => { card.style.transform = ''; });
    });
  }

  // ============= Parallax in hero ===========================
  function initParallax() {
    const hero = $('.hero');
    if (!hero) return;
    const shapes = ['s1', 's2', 's3'].map((c) => {
      const d = document.createElement('span');
      d.className = `floating-shape ${c}`;
      hero.appendChild(d);
      return d;
    });
    if (!window.matchMedia('(pointer: coarse)').matches) {
      hero.addEventListener('mousemove', (e) => {
        const cx = e.clientX / innerWidth - 0.5;
        const cy = e.clientY / innerHeight - 0.5;
        shapes.forEach((s, i) => {
          const k = (i + 1) * 12;
          s.style.transform = `translate(${cx * k}px, ${cy * k}px)`;
        });
      });
    }
  }

  // ============= Confetti ===================================
  function confettiBurst({ origin = { y: 0.5 }, count = 120 } = {}) {
    let canvas = $('.fx-canvas');
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.className = 'fx-canvas';
      document.body.appendChild(canvas);
    }
    const ctx = canvas.getContext('2d');
    canvas.width = innerWidth; canvas.height = innerHeight;
    const colors = ['#F2C94C', '#FF5C00', '#1D2130', '#27AE60', '#FF8A3D', '#FFE3E1'];
    const x0 = innerWidth * (origin.x || 0.5);
    const y0 = innerHeight * (origin.y || 0.5);
    const pieces = Array.from({ length: count }).map(() => ({
      x: x0, y: y0,
      vx: (Math.random() - 0.5) * 14,
      vy: -Math.random() * 14 - 6,
      g: 0.4 + Math.random() * 0.3,
      r: 4 + Math.random() * 5,
      a: Math.random() * Math.PI * 2,
      va: (Math.random() - 0.5) * 0.4,
      color: colors[Math.floor(Math.random() * colors.length)],
      life: 100 + Math.random() * 60,
    }));
    let t0 = performance.now();
    const draw = (now) => {
      const dt = Math.min(40, now - t0); t0 = now;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = 0;
      pieces.forEach((p) => {
        if (p.life <= 0) return;
        p.life -= dt * 0.06;
        p.vy += p.g * 0.6;
        p.x += p.vx; p.y += p.vy;
        p.a += p.va;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.a);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.r, -p.r * 0.4, p.r * 2, p.r * 0.8);
        ctx.restore();
        if (p.y < canvas.height + 30) alive++;
      });
      if (alive > 0) requestAnimationFrame(draw);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
    requestAnimationFrame(draw);
  }

  // ============= FAB =========================================
  function initFab() {
    if ($('.fab-stack')) return;
    const stack = document.createElement('div');
    stack.className = 'fab-stack';
    stack.innerHTML = `
      <button class="fab fab-secondary" data-action="donate" title="Пожертвувати"><i class="fas fa-hand-holding-heart"></i></button>
      <button class="fab fab-secondary" data-action="volunteer" title="Стати волонтером"><i class="fas fa-user-plus"></i></button>
      <button class="fab fab-secondary" data-action="contact" title="Зв'язатись"><i class="fas fa-envelope"></i></button>
      <button class="fab fab-secondary" data-action="share" title="Поділитися"><i class="fas fa-share-nodes"></i></button>
      <button class="fab fab-main" title="Швидкі дії"><i class="fas fa-plus"></i></button>
    `;
    document.body.appendChild(stack);
    const main = stack.querySelector('.fab-main');
    main.addEventListener('click', () => stack.classList.toggle('open'));
    stack.querySelectorAll('.fab-secondary').forEach((btn) => {
      btn.addEventListener('click', () => {
        stack.classList.remove('open');
        const action = btn.getAttribute('data-action');
        if (action === 'donate')    openModal($('#donateModal'));
        if (action === 'volunteer') openModal($('#volunteerModal'));
        if (action === 'contact')   { window.location.href = 'contact.html'; }
        if (action === 'share')     shareSite();
      });
    });
  }

  function shareSite() {
    const url = window.location.href;
    const data = { title: 'Largerthan — підтримка дітей', text: 'Долучайся до нас!', url };
    if (navigator.share) {
      navigator.share(data).catch(() => {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(url).then(
        () => toast('Посилання скопійовано до буферу 📋', 'success'),
        () => toast('Не вдалося скопіювати', 'error')
      );
    } else {
      toast(url, 'info');
    }
    if (window.DB) DB.add('shares', { url });
    runAchievements();
  }

  // ============= Search ======================================
  let searchData = [];
  function buildSearchIndex(seed) {
    searchData = [];
    (seed.services || []).forEach((s) =>
      searchData.push({ tag: 'послуга',  title: s.title, desc: s.desc, href: 'index.html#services-container' }));
    (seed.features || []).forEach((s) =>
      searchData.push({ tag: 'що ми робимо', title: s.title, desc: s.desc, href: 'what-we-do.html#featuresContainer' }));
    (seed.programs || []).forEach((s) =>
      searchData.push({ tag: 'програма', title: s.title, desc: s.desc + ' ' + (s.long || ''), href: 'what-we-do.html#programsContainer' }));
    (seed.projects || []).forEach((s) =>
      searchData.push({ tag: 'проєкт',   title: s.title, desc: s.desc + ' ' + (s.long || ''), href: 'what-we-do.html#projects' }));
    (seed.gallery  || []).forEach((g) =>
      searchData.push({ tag: g.type === 'video' ? 'відео' : 'галерея', title: g.title, desc: g.desc, href: 'media.html#mediaGallery' }));
    (seed.blog     || []).forEach((b) =>
      searchData.push({ tag: 'блог',     title: b.title, desc: (b.excerpt || '') + ' ' + (b.fullStory || b.body || ''), href: 'media.html#blogContainer' }));
    (seed.team     || []).forEach((p) =>
      searchData.push({ tag: 'команда',  title: p.name, desc: (p.role || '') + ' ' + (p.fullStory || ''), href: 'about.html#teamContainer' }));
    (seed.faq      || []).forEach((f) =>
      searchData.push({ tag: 'FAQ',      title: f.q,     desc: f.a,    href: 'contact.html' }));
    // sitewide pages
    [
      { tag: 'сторінка', title: 'Про нас',        desc: 'Хто ми, наша місія та команда.', href: 'about.html' },
      { tag: 'сторінка', title: 'Що ми робимо',   desc: 'Програми, проєкти, напрямки роботи.', href: 'what-we-do.html' },
      { tag: 'сторінка', title: 'Медіа',          desc: 'Галерея, відео, історії з блогу.', href: 'media.html' },
      { tag: 'сторінка', title: 'Контакти',       desc: 'Зв’язатися з нами, телефон, email, Telegram.', href: 'contact.html' },
      { tag: 'сторінка', title: 'Зробити пожертву','desc': 'Підтримати нашу роботу фінансово.', href: 'index.html#donate' },
      { tag: 'сторінка', title: 'Стати волонтером', desc: 'Долучитися до команди волонтерів.', href: 'contact.html' },
    ].forEach((x) => searchData.push(x));
    __popularSearches = (seed.popularSearches || []).slice();
  }

  let __popularSearches = [];
  function initSearch() {
    const trigger = $('#searchToggle');
    if (!trigger) return;
    let overlay = $('.search-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.className = 'search-overlay search-overlay-v2';
      overlay.innerHTML = `
        <div class="search-box">
          <div style="position:relative;display:flex;align-items:center">
            <i class="fas fa-search" style="position:absolute;left:18px;color:var(--text-muted)"></i>
            <input type="text" id="searchInput" placeholder="Шукайте послуги, програми, історії, FAQ..." style="padding-left:48px" autocomplete="off" />
            <kbd style="position:absolute;right:14px;color:var(--text-muted);font-size:11px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.12);padding:2px 8px;border-radius:6px">Esc</kbd>
          </div>
          <div class="search-results" id="searchResults"></div>
        </div>`;
      document.body.appendChild(overlay);
    }
    const input  = $('#searchInput');
    const results = $('#searchResults');
    const open  = () => { overlay.classList.add('show'); setTimeout(() => input.focus(), 60); render(); };
    const close = () => { overlay.classList.remove('show'); input.value = ''; results.innerHTML = ''; };
    trigger.addEventListener('click', open);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') close();
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); open(); }
    });

    function renderEmptyState() {
      const tags = (__popularSearches.length ? __popularSearches : ['волонтер','арт-терапія','аутизм','контакти','пожертва']);
      const tagsHtml = tags.map((t) => `<button type="button" class="pop-tag" data-q="${escapeHtml(t)}">${escapeHtml(t)}</button>`).join('');
      results.innerHTML = `
        <div class="search-popular">
          <h4>Популярні запити</h4>
          <div class="pop-tags">${tagsHtml}</div>
        </div>
        <div class="search-popular">
          <h4>Підказки для пошуку</h4>
          <div class="search-hint">
            Можна шукати програми (наприклад, <kbd>арт-терапія</kbd>),
            проєкти (<kbd>Mission Smile</kbd>), статті (<kbd>аутизм</kbd>),
            FAQ або сторінки сайту. Доступно з будь-якої сторінки за <kbd>Ctrl</kbd>+<kbd>K</kbd>.
          </div>
        </div>`;
      results.querySelectorAll('.pop-tag').forEach((b) => {
        b.addEventListener('click', () => { input.value = b.dataset.q; render(); input.focus(); });
      });
    }

    function renderResults(q) {
      const ql = q.toLowerCase();
      const score = (d) => {
        const hay = (d.title + ' ' + (d.desc || '')).toLowerCase();
        if (hay.startsWith(ql)) return 0;
        if (d.title.toLowerCase().includes(ql)) return 1;
        if (hay.includes(ql)) return 2;
        return 99;
      };
      const found = searchData
        .map((d) => ({ d, s: score(d) }))
        .filter((x) => x.s < 99)
        .sort((a, b) => a.s - b.s)
        .slice(0, 18)
        .map((x) => x.d);
      if (!found.length) {
        results.innerHTML = `<div class="search-no-results">
          <i class="far fa-folder-open"></i>
          <div>Нічого не знайдено за «${escapeHtml(q)}».</div>
          <div style="font-size:13px;margin-top:8px">Спробуйте інший запит або погляньте на популярні нижче.</div>
          <div class="search-popular" style="margin-top:18px"><div class="pop-tags" style="justify-content:center">
            ${(__popularSearches.slice(0,6)).map((t) => `<button type="button" class="pop-tag" data-q="${escapeHtml(t)}">${escapeHtml(t)}</button>`).join('')}
          </div></div>
        </div>`;
        results.querySelectorAll('.pop-tag').forEach((b) => {
          b.addEventListener('click', () => { input.value = b.dataset.q; render(); input.focus(); });
        });
        return;
      }
      results.innerHTML = found.map((d) =>
        `<div class="search-result" data-href="${escapeHtml(d.href)}">
          <span class="search-result-tag">${escapeHtml(d.tag)}</span>
          <div>
            <div style="font-weight:700">${escapeHtml(d.title)}</div>
            <div style="font-size:13px;color:var(--text-muted);margin-top:2px">${escapeHtml((d.desc || '').slice(0, 110))}</div>
          </div>
        </div>`).join('');
      results.querySelectorAll('.search-result').forEach((el) => {
        el.addEventListener('click', () => { const href = el.getAttribute('data-href'); close(); window.location.href = href; });
      });
    }

    function render() {
      const q = input.value.trim();
      if (!q) renderEmptyState();
      else renderResults(q);
    }
    input.addEventListener('input', render);
  }

  // ============= Likes UI ====================================
  function attachLikeButton(host, itemId) {
    if (!host) return;
    const count = (window.DB ? DB.likes(itemId) : 0);
    const btn = document.createElement('button');
    btn.className = 'like-btn';
    btn.type = 'button';
    btn.innerHTML = `<i class="fa-heart ${count > 0 ? 'fas' : 'far'}"></i><span class="cnt">${count}</span>`;
    if (count > 0) btn.classList.add('liked');
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const c = window.DB ? DB.like(itemId) : 0;
      btn.querySelector('.cnt').textContent = c;
      btn.classList.add('liked', 'pulse');
      btn.querySelector('i').classList.replace('far', 'fas');
      setTimeout(() => btn.classList.remove('pulse'), 500);
      runAchievements();
    });
    host.appendChild(btn);
  }
  function attachShareButton(host, payload) {
    if (!host) return;
    const btn = document.createElement('button');
    btn.className = 'share-btn';
    btn.type = 'button';
    btn.innerHTML = '<i class="fas fa-share-nodes"></i> Поділитися';
    btn.addEventListener('click', (e) => { e.preventDefault(); shareSite(); });
    host.appendChild(btn);
  }

  // ============= Comments ====================================
  function renderCommentList(container, postId) {
    const comments = window.DB ? DB.comments(postId) : [];
    if (!comments.length) { container.innerHTML = '<div class="comments-empty">Поки що немає коментарів — будь першим!</div>'; return; }
    container.innerHTML = comments.map((c) => `
      <div class="comment">
        <div>${escapeHtml(c.text)}</div>
        <div class="comment-meta">
          <span>${escapeHtml(c.author || 'Анонім')}</span>·
          <span>${escapeHtml(fmtDate(c.createdAt))}</span>
        </div>
      </div>`).join('');
  }
  function attachCommentsBlock(card, postId) {
    if (!card || !window.DB) return;
    const block = document.createElement('div');
    block.className = 'comments-section';
    block.innerHTML = `
      <form class="comment-form">
        <input type="text" maxlength="40" placeholder="Імʼя (необов'язково)" />
        <textarea rows="2" maxlength="280" placeholder="Ваш коментар..." required></textarea>
        <button type="submit"><i class="fas fa-comment"></i> Додати</button>
      </form>
      <div class="comments-list" data-post="${escapeHtml(postId)}"></div>`;
    card.appendChild(block);
    const list = block.querySelector('.comments-list');
    renderCommentList(list, postId);
    block.querySelector('.comment-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const author = block.querySelector('input').value.trim() || 'Анонім';
      const text   = block.querySelector('textarea').value.trim();
      if (!text) { toast('Введіть текст коментаря', 'error'); return; }
      DB.comment(postId, { author, text });
      block.querySelector('textarea').value = '';
      renderCommentList(list, postId);
      toast('Коментар опубліковано 💬', 'success');
    });
  }

  // ============= Live counters ===============================
  function updateLiveCounters() {
    if (!window.DB) return;
    const total = DB.totals.fundsRaisedUah();
    const lc = $('#liveTotal');
    if (lc) lc.textContent = fmtUah(total);
    const lcCount = $('#liveDonations');
    if (lcCount) lcCount.textContent = DB.totals.donationsCount();
  }

  // ============= Achievements ================================
  function showAchievement(a) {
    const popup = document.createElement('div');
    popup.className = 'achievement-popup';
    popup.innerHTML = `
      <div class="ach-icon"><i class="fas ${escapeHtml(a.icon)}"></i></div>
      <div>
        <div class="ach-title">Досягнення розблоковано!</div>
        <div class="ach-name">${escapeHtml(a.name)}</div>
      </div>`;
    document.body.appendChild(popup);
    requestAnimationFrame(() => popup.classList.add('show'));
    setTimeout(() => {
      popup.classList.remove('show');
      setTimeout(() => popup.remove(), 600);
    }, 3500);
  }
  function runAchievements() {
    if (!window.DB) return;
    const newly = DB.checkAchievements();
    newly.forEach((a, i) => setTimeout(() => showAchievement(a), i * 1500));
  }

  // ============= Easter egg (Konami code) ====================
  function initEasterEgg() {
    const seq = ['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a'];
    let i = 0;
    document.addEventListener('keydown', (e) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (k === seq[i]) {
        i++;
        if (i === seq.length) {
          i = 0;
          partyMode();
        }
      } else {
        i = 0;
      }
    });
    let taps = 0; let timer;
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.logo')) return;
      taps++;
      clearTimeout(timer);
      timer = setTimeout(() => (taps = 0), 800);
      if (taps >= 5) { taps = 0; partyMode(); }
    });
  }
  function partyMode() {
    document.body.classList.add('party');
    confettiBurst({ origin: { y: 0.3 }, count: 220 });
    setTimeout(() => confettiBurst({ origin: { x: 0.2, y: 0.6 }, count: 80 }), 500);
    setTimeout(() => confettiBurst({ origin: { x: 0.8, y: 0.6 }, count: 80 }), 1000);
    toast('🎉 Party mode! Дякуємо що ви з нами!', 'success', 5000);
    if (window.DB) {
      DB.add('easterEggs', { source: 'konami-or-logo' });
      runAchievements();
    }
    setTimeout(() => document.body.classList.remove('party'), 6000);
  }

  // ============= Dynamic content rendering ===================
  function renderServices(seed) {
    const c = $('#services-container');
    if (!c) return;
    c.innerHTML = (seed.services || []).map((s) => `
      <div class="service-card" data-id="svc-${escapeHtml(s.id)}">
        <div class="service-icon"><i class="${escapeHtml(s.icon)}"></i></div>
        <h4>${escapeHtml(s.title)}</h4>
        <p>${escapeHtml(s.desc)}</p>
        <div class="card-actions"></div>
      </div>`).join('');
    c.querySelectorAll('.service-card').forEach((card) => {
      attachLikeButton(card.querySelector('.card-actions'), 'svc-' + card.getAttribute('data-id').replace('svc-', ''));
      attachShareButton(card.querySelector('.card-actions'));
    });
  }

  function renderFeatures(seed) {
    const c = $('#featuresContainer');
    if (!c) return;
    const palette = [
      ['#FF8A3D', '#F2C94C'],
      ['#5DADE2', '#3498DB'],
      ['#27AE60', '#16A085'],
      ['#9B59B6', '#8E44AD'],
      ['#E74C3C', '#C0392B'],
      ['#1D2130', '#2B3148']
    ];
    c.innerHTML = (seed.features || []).map((f, i) => {
      const [g1, g2] = palette[i % palette.length];
      return `
      <div class="feature-item v2" data-id="ft-${escapeHtml(f.id)}" style="--g1:${g1};--g2:${g2}">
        <div class="feature-icon v2"><i class="${escapeHtml(f.icon)}"></i></div>
        <div class="feature-body">
          <h4>${escapeHtml(f.title)}</h4>
          <p>${escapeHtml(f.desc)}</p>
          <div class="card-actions"></div>
        </div>
      </div>`;
    }).join('');
    c.querySelectorAll('.feature-item').forEach((card) => {
      const a = card.querySelector('.card-actions');
      attachLikeButton(a, 'ft-' + card.getAttribute('data-id').replace('ft-', ''));
    });
  }

  function renderPrograms(seed) {
    const c = $('#programsContainer');
    if (!c) return;
    c.innerHTML = (seed.programs || []).map((p) => {
      const progress = Math.max(0, Math.min(100, p.progress || 0));
      const kids = p.kids || 0;
      return `
      <div class="program-card v2" data-id="pg-${escapeHtml(p.id)}">
        <div class="program-image">
          <img src="${escapeHtml(p.img)}" alt="${escapeHtml(p.title)}">
          <span class="program-tag">${escapeHtml(p.tag || '')}</span>
        </div>
        <div class="program-content">
          <h4>${escapeHtml(p.title)}</h4>
          <p>${escapeHtml(p.desc)}</p>
          <div class="program-progress">
            <div class="progress-track"><div class="progress-fill" style="width:${progress}%"></div></div>
            <div class="progress-meta"><span>${progress}% виконано</span><span><i class="fas fa-child"></i> ${kids} дітей</span></div>
          </div>
          <div class="card-actions">
            <button class="btn-outline open-detail-btn" type="button" data-detail-type="program" data-detail-id="${escapeHtml(p.id)}" style="padding: 8px 20px; font-size: 13px;">
              <i class="fas fa-circle-info"></i> Детальніше
            </button>
          </div>
        </div>
      </div>`;
    }).join('');
    c.querySelectorAll('.program-card').forEach((card) => {
      attachLikeButton(card.querySelector('.card-actions'), 'pg-' + card.getAttribute('data-id').replace('pg-', ''));
    });
  }

  function renderProjectsShowcase(seed) {
    const c = $('#projectsShowcaseContainer');
    if (!c) return;
    const top = (seed.projects || []).slice(0, 3);
    c.innerHTML = top.map((p) => `
      <div class="project-card" data-id="prj-${escapeHtml(p.id)}">
        <div class="project-image"><img src="${escapeHtml(p.img)}" alt="${escapeHtml(p.title)}"></div>
        <div class="project-overlay">
          <h3>${escapeHtml(p.title)}</h3>
          <p>${escapeHtml(p.desc)}</p>
          <button class="btn-white open-detail-btn" type="button" data-detail-type="project" data-detail-id="${escapeHtml(p.id)}">Дізнатись більше</button>
        </div>
      </div>`).join('');
  }

  function renderTestimonials(seed) {
    const slider = $('.testimonials-slider');
    if (!slider) return;
    if (!(seed.testimonials || []).length) return;
    const cardsHtml = seed.testimonials.map((t, i) => `
      <div class="testimonial-card ${i === 0 ? 'active' : ''}">
        <div class="testimonial-content">
          <i class="fas fa-quote-left"></i>
          <p>${escapeHtml(t.text)}</p>
          <div class="testimonial-author">
            <div class="author-avatar"><img src="${escapeHtml(t.avatar)}" alt="${escapeHtml(t.name)}" onerror="this.src='https://randomuser.me/api/portraits/lego/${i % 8}.jpg'"></div>
            <div class="author-info">
              <h4>${escapeHtml(t.name)}</h4>
              <span>${escapeHtml(t.role)}</span>
            </div>
          </div>
        </div>
      </div>`).join('');
    const dotsHtml = seed.testimonials.map((_, i) => `<span class="dot ${i === 0 ? 'active' : ''}"></span>`).join('');
    slider.innerHTML = cardsHtml + `
      <div class="testimonial-nav">
        <button class="testimonial-prev"><i class="fas fa-chevron-left"></i></button>
        <div class="testimonial-dots">${dotsHtml}</div>
        <button class="testimonial-next"><i class="fas fa-chevron-right"></i></button>
      </div>`;
  }

  function renderGallery(seed) {
    const c = $('#mediaGallery');
    if (!c) return;
    const items = seed.gallery || [];
    c.innerHTML = items.map((g) => {
      const isVideo = g.type === 'video';
      const dur = isVideo && g.duration ? `<span class="video-duration">${escapeHtml(g.duration)}</span>` : '';
      return `
      <div class="gallery-item${isVideo ? ' is-video' : ''}" data-category="${escapeHtml(g.category)}" data-type="${escapeHtml(g.type || 'photo')}" data-id="gl-${escapeHtml(g.id)}">
        ${dur}
        <img src="${escapeHtml(g.img)}" alt="${escapeHtml(g.title)}" loading="lazy">
        <div class="gallery-overlay">
          <h4>${escapeHtml(g.title)}</h4>
          <p>${escapeHtml(g.desc)}</p>
          <div class="card-actions"></div>
        </div>
      </div>`;
    }).join('');
    c.querySelectorAll('.gallery-item').forEach((item) => {
      attachLikeButton(item.querySelector('.card-actions'), 'gl-' + item.getAttribute('data-id').replace('gl-', ''));
    });
    // filters: support media-type filter (all/photo/video) и категорії (events/therapy/...)
    $$('.filter-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        $$('.filter-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const f = btn.getAttribute('data-filter');
        const t = btn.getAttribute('data-type');
        $$('#mediaGallery .gallery-item').forEach((it) => {
          let show = true;
          if (f && f !== 'all') show = it.getAttribute('data-category') === f;
          if (show && t && t !== 'all') show = it.getAttribute('data-type') === t;
          it.style.display = show ? '' : 'none';
        });
      });
    });
    // gallery search input
    const q = document.getElementById('galleryQuery');
    if (q && !q.dataset.bound) {
      q.dataset.bound = '1';
      q.addEventListener('input', () => {
        const s = q.value.trim().toLowerCase();
        $$('#mediaGallery .gallery-item').forEach((it) => {
          if (!s) { it.style.display = ''; return; }
          const t = (it.querySelector('h4')?.textContent || '').toLowerCase();
          const d = (it.querySelector('p')?.textContent || '').toLowerCase();
          it.style.display = (t.includes(s) || d.includes(s)) ? '' : 'none';
        });
      });
    }
  }

  function renderVideos(seed) {
    const c = $('#videosContainer');
    if (!c) return;
    const list = seed.videos || (seed.gallery || []).filter((g) => g.type === 'video').slice(0, 6);
    c.innerHTML = list.map((v) => `
      <div class="video-card v2 btn-video" data-id="vd-${escapeHtml(v.id)}">
        <div class="video-thumb">
          <img src="${escapeHtml(v.img)}" alt="${escapeHtml(v.title)}">
          <span class="video-duration">${escapeHtml(v.duration || '')}</span>
          <span class="video-play-overlay"><i class="fas fa-play"></i></span>
        </div>
        <div class="video-info">
          <span class="video-tag">${escapeHtml(v.category || 'Відео')}</span>
          <h4>${escapeHtml(v.title)}</h4>
          <p>${escapeHtml(v.desc || '')}</p>
        </div>
      </div>`).join('');
  }

  function readingTimeMin(text) {
    const wpm = 180;
    const words = (text || '').trim().split(/\s+/).length;
    return Math.max(1, Math.round(words / wpm));
  }

  function renderBlog(seed) {
    const c = $('#blogContainer');
    if (!c) return;
    c.innerHTML = (seed.blog || []).map((p) => {
      const reading = p.readMin || readingTimeMin(p.fullStory || p.body);
      const author = p.author ? `<span class="blog-author"><i class="far fa-user"></i> ${escapeHtml(p.author)}</span>` : '';
      return `
      <article class="blog-card" data-id="${escapeHtml(p.id)}">
        <div class="blog-image"><img src="${escapeHtml(p.img)}" alt="${escapeHtml(p.title)}"></div>
        <div class="blog-content">
          <div class="blog-meta-row">
            <span class="blog-date"><i class="far fa-calendar"></i> ${escapeHtml(p.date)}</span>
            <span class="reading-time"><i class="far fa-clock"></i> ${reading} хв</span>
            ${author}
          </div>
          <h4>${escapeHtml(p.title)}</h4>
          <p>${escapeHtml(p.excerpt)}</p>
          <div class="card-actions">
            <button class="btn-outline open-detail-btn" type="button" data-detail-type="blog" data-detail-id="${escapeHtml(p.id)}" style="padding: 8px 18px; font-size: 13px;">
              <i class="fas fa-book-open"></i> Повна історія
            </button>
          </div>
        </div>
      </article>`;
    }).join('');
    c.querySelectorAll('.blog-card').forEach((card) => {
      const id = card.getAttribute('data-id');
      const actions = card.querySelector('.card-actions');
      attachLikeButton(actions, id);
      attachShareButton(actions);
      attachCommentsBlock(card.querySelector('.blog-content'), id);
    });
  }

  function renderFaq(seed) {
    const c = $('.faq-grid');
    if (!c || !(seed.faq || []).length) return;
    if (c.children.length > 0) return; // не перезаписуємо, якщо вже є HTML
    c.innerHTML = (seed.faq || []).map((f) => `
      <div class="faq-item">
        <div class="faq-question">
          <h4>${escapeHtml(f.q)}</h4>
          <i class="fas fa-chevron-down"></i>
        </div>
        <div class="faq-answer"><p>${escapeHtml(f.a)}</p></div>
      </div>`).join('');
  }

  function renderHeroLiveCounter(seed) {
    const heroContent = $('.hero-content');
    if (!heroContent) return;
    if (heroContent.querySelector('.live-counter')) return;
    const lc = document.createElement('div');
    lc.className = 'live-counter';
    lc.innerHTML = `<span class="pulse-dot"></span> Зібрано на сьогодні: <strong id="liveTotal">…</strong>`;
    heroContent.insertBefore(lc, heroContent.firstChild);
  }

  function applyDynamicStats(seed) {
    if (!seed.stats) return;
    const map = {
      'data-count="5000"': seed.stats.childrenHelped,
      'data-count="15"':   seed.stats.regions,
      'data-count="450"':  seed.stats.volunteers,
      'data-count="24"':   seed.stats.centers,
    };
    $$('.stat-number[data-count]').forEach((el) => {
      const cur = el.getAttribute('data-count');
      if (cur === '5000') el.setAttribute('data-count', String(seed.stats.childrenHelped || 5000));
      if (cur === '15')   el.setAttribute('data-count', String(seed.stats.regions || 15));
      if (cur === '450')  el.setAttribute('data-count', String(seed.stats.volunteers || 450));
      if (cur === '24')   el.setAttribute('data-count', String(seed.stats.centers || 24));
    });
  }

  // ============= Detail Modal (programs, projects, blog) =====
  let __detailSeed = null;
  function ensureDetailModal() {
    let m = $('#detailModal');
    if (m) return m;
    m = document.createElement('div');
    m.id = 'detailModal';
    m.className = 'detail-modal';
    m.setAttribute('aria-hidden', 'true');
    m.innerHTML = `
      <div class="detail-card" role="dialog" aria-modal="true">
        <div class="detail-hero">
          <span class="detail-tag"></span>
          <h2></h2>
          <button class="detail-close" type="button" aria-label="Закрити"><i class="fas fa-times"></i></button>
        </div>
        <div class="detail-body"></div>
        <div class="detail-actions"></div>
      </div>`;
    document.body.appendChild(m);
    const close = () => {
      m.classList.remove('is-open');
      m.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    };
    m.querySelector('.detail-close').addEventListener('click', close);
    m.addEventListener('click', (e) => { if (e.target === m) close(); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && m.classList.contains('is-open')) close();
    });
    return m;
  }
  function openDetail(item, type) {
    if (!item) return;
    const m = ensureDetailModal();
    const card  = m.querySelector('.detail-card');
    const hero  = m.querySelector('.detail-hero');
    const tag   = m.querySelector('.detail-tag');
    const title = m.querySelector('.detail-hero h2');
    const body  = m.querySelector('.detail-body');
    const acts  = m.querySelector('.detail-actions');
    hero.style.backgroundImage = `url('${(item.img || 'IMG/v1.jpg').replace(/'/g, "\\'")}')`;
    if (type === 'program')  tag.textContent = item.tag ? item.tag.toUpperCase() : 'ПРОГРАМА';
    else if (type === 'project') tag.textContent = (item.category || 'ПРОЄКТ').toString().toUpperCase();
    else if (type === 'blog')    tag.textContent = item.date || 'ІСТОРІЯ';
    else if (type === 'team')    tag.textContent = (item.tag || item.role || 'КОМАНДА').toString().toUpperCase();
    else                          tag.textContent = '';
    title.textContent = item.title || '';
    let html = '';
    // meta pills
    const metaItems = [];
    if (type === 'program') {
      if (item.duration) metaItems.push(`<span class="meta-pill"><i class="far fa-clock"></i> ${escapeHtml(item.duration)}</span>`);
      if (item.format)   metaItems.push(`<span class="meta-pill"><i class="fas fa-users"></i> ${escapeHtml(item.format)}</span>`);
      if (item.ageRange) metaItems.push(`<span class="meta-pill"><i class="fas fa-child"></i> ${escapeHtml(item.ageRange)}</span>`);
      if (item.kids)     metaItems.push(`<span class="meta-pill"><i class="fas fa-heart"></i> ${item.kids} дітей під опікою</span>`);
      if (typeof item.progress === 'number') metaItems.push(`<span class="meta-pill"><i class="fas fa-chart-line"></i> ${item.progress}% виконано</span>`);
    } else if (type === 'project') {
      if (item.year) metaItems.push(`<span class="meta-pill"><i class="far fa-calendar"></i> ${escapeHtml(item.year)}</span>`);
      (item.stats || []).forEach((s) => {
        metaItems.push(`<span class="meta-pill"><strong>${escapeHtml(s.value)}</strong> · ${escapeHtml(s.label)}</span>`);
      });
    } else if (type === 'blog') {
      if (item.author)  metaItems.push(`<span class="meta-pill"><i class="far fa-user"></i> ${escapeHtml(item.author)}</span>`);
      if (item.readMin) metaItems.push(`<span class="meta-pill"><i class="far fa-clock"></i> ${item.readMin} хв</span>`);
      (item.tags || []).forEach((t) => metaItems.push(`<span class="meta-pill">#${escapeHtml(t)}</span>`));
    } else if (type === 'team') {
      if (item.role)       metaItems.push(`<span class="meta-pill"><i class="fas fa-id-badge"></i> ${escapeHtml(item.role)}</span>`);
      if (item.experience) metaItems.push(`<span class="meta-pill"><i class="far fa-clock"></i> ${escapeHtml(item.experience)} досвіду</span>`);
      if (item.education)  metaItems.push(`<span class="meta-pill"><i class="fas fa-graduation-cap"></i> ${escapeHtml(item.education)}</span>`);
      if (item.languages)  metaItems.push(`<span class="meta-pill"><i class="fas fa-language"></i> ${escapeHtml(item.languages)}</span>`);
      (item.tags || []).forEach((t) => metaItems.push(`<span class="meta-pill">#${escapeHtml(t)}</span>`));
    }
    if (metaItems.length) html += `<div class="detail-meta">${metaItems.join('')}</div>`;
    // body text
    const text = item.fullStory || item.long || item.body || item.desc || '';
    text.split(/\n{2,}/).forEach((para) => {
      if (!para.trim()) return;
      const formatted = escapeHtml(para).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
      html += `<p>${formatted}</p>`;
    });
    // outcomes / specialists list
    if (Array.isArray(item.outcomes) && item.outcomes.length) {
      html += `<div class="detail-list"><h4><i class="fas fa-bullseye" style="color:var(--secondary-color)"></i> Що отримує дитина / результати</h4><ul>${
        item.outcomes.map((o) => `<li>${escapeHtml(o)}</li>`).join('')
      }</ul></div>`;
    }
    if (Array.isArray(item.specialists) && item.specialists.length) {
      html += `<div class="detail-list"><h4><i class="fas fa-user-md" style="color:var(--secondary-color)"></i> Команда</h4><ul>${
        item.specialists.map((o) => `<li>${escapeHtml(o)}</li>`).join('')
      }</ul></div>`;
    }
    if (Array.isArray(item.achievements) && item.achievements.length) {
      html += `<div class="detail-list"><h4><i class="fas fa-trophy" style="color:var(--secondary-color)"></i> Досягнення та визнання</h4><ul>${
        item.achievements.map((o) => `<li>${escapeHtml(o)}</li>`).join('')
      }</ul></div>`;
    }
    body.innerHTML = html || '<p>Деталі скоро з\'являться.</p>';
    // actions
    const actsHtml = [];
    if (type === 'program' || type === 'project') {
      actsHtml.push('<a href="#" class="btn-primary open-volunteer-modal"><i class="fas fa-user-plus"></i> Стати волонтером</a>');
      actsHtml.push('<a href="#" class="btn-outline open-donate-modal"><i class="fas fa-heart"></i> Підтримати</a>');
    } else if (type === 'blog') {
      actsHtml.push('<a href="contact.html" class="btn-primary"><i class="far fa-envelope"></i> Написати нам</a>');
    } else if (type === 'team') {
      if (item.email) actsHtml.push(`<a href="mailto:${escapeHtml(item.email)}" class="btn-primary"><i class="far fa-envelope"></i> Написати ${escapeHtml((item.name||'').split(' ')[0]||'')}</a>`);
      actsHtml.push('<a href="contact.html" class="btn-outline"><i class="fas fa-paper-plane"></i> Загальна форма</a>');
    }
    acts.innerHTML = actsHtml.join('');
    // wire ctas to existing modals
    acts.querySelectorAll('.open-volunteer-modal').forEach((a) => {
      a.addEventListener('click', (e) => { e.preventDefault(); m.classList.remove('is-open'); document.body.style.overflow=''; const v = $('#volunteerModal'); openModal(v); });
    });
    acts.querySelectorAll('.open-donate-modal').forEach((a) => {
      a.addEventListener('click', (e) => { e.preventDefault(); m.classList.remove('is-open'); document.body.style.overflow=''; const d = $('#donateModal'); openModal(d); });
    });
    m.classList.add('is-open');
    m.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    if (card) card.scrollTop = 0;
  }
  function findItem(seed, type, id) {
    const lookup = {
      program: seed.programs,
      project: seed.projects,
      blog:    seed.blog,
      team:    seed.team,
    }[type] || [];
    return lookup.find((x) => x.id === id);
  }

  function renderTeam(seed) {
    const c = $('#teamContainer');
    if (!c || !Array.isArray(seed.team) || !seed.team.length) return;
    c.innerHTML = seed.team.map((m) => `
      <div class="team-card open-detail-btn" data-detail-type="team" data-detail-id="${escapeHtml(m.id)}" tabindex="0" role="button" aria-label="Відкрити деталі: ${escapeHtml(m.name)}">
        <div class="team-img"><img src="${escapeHtml(m.img)}" alt="${escapeHtml(m.name)}"></div>
        <div class="team-info">
          <h4>${escapeHtml(m.name)}</h4>
          <p>${escapeHtml(m.role)}</p>
          <button type="button" class="team-detail-btn open-detail-btn" data-detail-type="team" data-detail-id="${escapeHtml(m.id)}">
            <i class="fas fa-circle-info"></i> Детальніше
          </button>
        </div>
      </div>`).join('');
    // keyboard support
    c.querySelectorAll('.team-card').forEach((card) => {
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); card.click(); }
      });
    });
  }
  function initDetailLinks(seed) {
    __detailSeed = seed;
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('.open-detail-btn, .project-details-btn');
      if (!btn) return;
      e.preventDefault();
      let type = btn.getAttribute('data-detail-type');
      let id = btn.getAttribute('data-detail-id');
      if (!type || !id) {
        // legacy support: .project-details-btn data-project="..."
        const proj = btn.getAttribute('data-project');
        if (proj) { type = 'project'; id = proj; }
      }
      const item = findItem(__detailSeed, type, id);
      if (item) openDetail(item, type);
    });
  }

  // ============= Boot ========================================
  document.addEventListener('DOMContentLoaded', async () => {
    // Loader
    const loader = $('.loader');
    if (loader) setTimeout(() => loader.classList.add('hidden'), 350);

    // Theme first to avoid flash
    initTheme();
    initScrollProgress();
    initHeader();
    initBurger();
    initScrollTop();
    initCookies();
    initSmoothScroll();
    initFab();
    initEasterEgg();

    // Ensure DB / Seed
    let seed = { services: [], features: [], programs: [], projects: [], gallery: [], blog: [], testimonials: [], faq: [], stats: {} };
    if (window.DB) {
      try { seed = await DB.ready(); } catch (e) { console.warn(e); }
    }
    buildSearchIndex(seed);
    initSearch();

    // Dynamic content
    renderServices(seed);
    renderFeatures(seed);
    renderPrograms(seed);
    renderProjectsShowcase(seed);
    renderTestimonials(seed);
    renderGallery(seed);
    renderVideos(seed);
    renderBlog(seed);
    renderTeam(seed);
    renderFaq(seed);
    renderHeroLiveCounter(seed);
    applyDynamicStats(seed);

    // Polish & interactions
    initCounters();
    initModals();
    initDetailLinks(seed);
    // initProjectModals(seed.projects || []); // замінено на initDetailLinks
    initTestimonials();
    initFaq();
    initContactForm();
    initSubscribeForms();
    initRevealOnScroll();
    initParallax();
    initTilt();
    // initCustomCursor() — вимкнено, повертаємо системний курсор
    updateLiveCounters();
    runAchievements();
  });

  // expose helpers (для admin сторінки)
  window.LT = {
    toast, confettiBurst, fmtUah, fmtDate, openModal, closeModal,
    updateLiveCounters, partyMode,
  };
})();
