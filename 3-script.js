/* Eyad Wael — portfolio interactions */
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- year ---------- */
  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- scroll progress + nav state ---------- */
  const bar = $('#progressBar');
  const nav = $('#nav');
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      const p = max > 0 ? h.scrollTop / max : 0;
      if (bar) bar.style.width = (p * 100).toFixed(2) + '%';
      if (nav) nav.classList.toggle('scrolled', h.scrollTop > 40);
      ticking = false;
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- reveal on scroll ---------- */
  const revealEls = $$('.reveal, [data-reveal]');
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const el = e.target;
        const siblings = el.parentElement ? [...el.parentElement.children].filter(n => n.classList.contains('reveal')) : [];
        const idx = siblings.indexOf(el);
        if (idx > 0) el.style.transitionDelay = Math.min(idx * 80, 320) + 'ms';
        el.classList.add('in');
        io.unobserve(el);
      });
    }, { threshold: 0.14, rootMargin: '0px 0px -8% 0px' });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('in'));
  }

  /* ---------- count up ---------- */
  const counts = $$('.count');
  const runCount = (el) => {
    const to = parseFloat(el.dataset.to || '0');
    const suffix = el.dataset.suffix || '';
    const dur = 1400;
    const t0 = performance.now();
    const tick = (t) => {
      const k = Math.min((t - t0) / dur, 1);
      const eased = 1 - Math.pow(1 - k, 3);
      el.textContent = Math.round(to * eased) + (k === 1 ? suffix : '');
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  if ('IntersectionObserver' in window && !reduce) {
    const cio = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) { runCount(e.target); cio.unobserve(e.target); } });
    }, { threshold: 0.6 });
    counts.forEach((c) => cio.observe(c));
  } else {
    counts.forEach((c) => { c.textContent = (c.dataset.to || '') + (c.dataset.suffix || ''); });
  }

  /* ---------- text scramble on nav hover ---------- */
  const glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ#%&@$';
  $$('[data-scramble]').forEach((el) => {
    const text = el.textContent.trim();
    let raf = null;
    el.addEventListener('mouseenter', () => {
      if (reduce) return;
      let frame = 0;
      cancelAnimationFrame(raf);
      const step = () => {
        const progress = frame / 14;
        el.textContent = text
          .split('')
          .map((ch, i) => (i < text.length * progress ? ch : ch === ' ' ? ' ' : glyphs[Math.floor(Math.random() * glyphs.length)]))
          .join('');
        frame++;
        if (frame <= 14) raf = requestAnimationFrame(step);
        else el.textContent = text;
      };
      step();
    });
  });

  /* ---------- magnetic buttons ---------- */
  if (fine && !reduce) {
    $$('.magnetic').forEach((el) => {
      el.addEventListener('mousemove', (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * 0.18;
        const y = (e.clientY - r.top - r.height / 2) * 0.28;
        el.style.transform = `translate(${x}px, ${y}px)`;
      });
      el.addEventListener('mouseleave', () => { el.style.transform = ''; });
    });

    /* ---------- custom cursor ---------- */
    const cursor = $('.cursor');
    const dot = $('.cursor-dot');
    const ring = $('.cursor-ring');
    if (cursor && dot && ring) {
      let mx = window.innerWidth / 2, my = window.innerHeight / 2, rx = mx, ry = my;
      window.addEventListener('mousemove', (e) => {
        mx = e.clientX; my = e.clientY;
        dot.style.transform = `translate(${mx}px, ${my}px) translate(-50%,-50%)`;
        const hot = e.target.closest('a, button, [data-tilt], .skill-card, .info-card');
        cursor.classList.toggle('is-hot', !!hot);
      }, { passive: true });
      const loop = () => {
        rx += (mx - rx) * 0.16;
        ry += (my - ry) * 0.16;
        ring.style.transform = `translate(${rx}px, ${ry}px) translate(-50%,-50%)`;
        requestAnimationFrame(loop);
      };
      loop();
    }

    /* ---------- 3D tilt on project visuals ---------- */
    $$('[data-tilt]').forEach((el) => {
      const card = el.querySelector('.mock') || el;
      el.addEventListener('mousemove', (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = `rotateX(${(-py * 7).toFixed(2)}deg) rotateY(${(px * 9).toFixed(2)}deg) translateZ(0)`;
      });
      el.addEventListener('mouseleave', () => { card.style.transform = ''; });
    });

    /* ---------- spotlight cards ---------- */
    $$('[data-spot]').forEach((el) => {
      el.addEventListener('mousemove', (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
        el.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
      });
    });
  }

  /* ---------- background constellation field ---------- */
  const canvas = $('#field');
  if (canvas && !reduce) {
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
    let pts = [];
    const mouse = { x: -999, y: -999 };

    const resize = () => {
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const target = Math.min(70, Math.round((w * h) / 26000));
      pts = Array.from({ length: target }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.16,
        vy: (Math.random() - 0.5) * 0.16,
        r: Math.random() * 1.4 + 0.4
      }));
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (const p of pts) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;
        const dmx = p.x - mouse.x, dmy = p.y - mouse.y;
        const md = Math.hypot(dmx, dmy);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = md < 160 ? 'rgba(240,217,164,.75)' : 'rgba(244,232,215,.22)';
        ctx.fill();
      }
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const a = pts[i], b = pts[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 118) {
            ctx.beginPath();
            ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = `rgba(217,181,109,${(1 - d / 118) * 0.18})`;
            ctx.lineWidth = 0.6;
            ctx.stroke();
          }
        }
      }
      requestAnimationFrame(draw);
    };

    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
    window.addEventListener('mouseout', () => { mouse.x = mouse.y = -999; });
    resize();
    draw();
  }


  /* ---------- dragon mascot ---------- */
  const dragonEl = document.getElementById('dragon');
  const bubble = document.getElementById('dragonBubble');
  const bubbleText = document.getElementById('dragonText');
  if (dragonEl && bubble && bubbleText) {
    let typingTimer = null;
    let hideTimer = null;
    let idleTimer = null;
    let currentLine = '';

    const say = (msg) => {
      if (!msg) return;
      bubble.classList.add('show');
      clearInterval(typingTimer);
      clearTimeout(hideTimer);
      if (reduce) { bubbleText.textContent = msg; }
      else {
        bubbleText.textContent = '';
        let i = 0;
        typingTimer = setInterval(() => {
          bubbleText.textContent = msg.slice(0, ++i);
          if (i >= msg.length) clearInterval(typingTimer);
        }, 20);
      }
      hideTimer = setTimeout(() => bubble.classList.remove('show'), 4400);
    };

    /* position along the right rail as the page scrolls */
    const place = () => {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      const p = max > 0 ? Math.min(h.scrollTop / max, 1) : 0;
      const size = dragonEl.offsetHeight || 100;
      const narrow = window.innerWidth <= 720;
      const top = narrow
        ? window.innerHeight - size - 74
        : window.innerHeight * 0.17 + p * (window.innerHeight * 0.62 - size);
      dragonEl.style.transform = `translateY(${top.toFixed(1)}px)`;
      if (narrow) {
        const hide = window.scrollY < window.innerHeight * 0.55;
        dragonEl.style.opacity = hide ? '0' : '1';
        dragonEl.style.transition = 'opacity .5s ease';
      } else {
        dragonEl.style.opacity = '1';
      }
    };

    /* talks once the page settles on a section */
    window.addEventListener('scroll', () => {
      place();
      bubble.classList.remove('show');
      clearTimeout(idleTimer);
      clearTimeout(hideTimer);
      idleTimer = setTimeout(() => say(currentLine), 850);
    }, { passive: true });
    window.addEventListener('resize', place);
    place();

    const sections = $$('[data-mascot]');
    if ('IntersectionObserver' in window) {
      const mio = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) currentLine = e.target.dataset.mascot;
        });
      }, { threshold: 0, rootMargin: '-45% 0px -45% 0px' });
      sections.forEach((s) => mio.observe(s));
    } else if (sections[0]) {
      currentLine = sections[0].dataset.mascot;
    }

    if (sections[0]) currentLine = sections[0].dataset.mascot;
    setTimeout(() => say(currentLine), 1200);

    /* little puff of smoke when the page settles on a new section */
    const puff = () => {
      if (reduce) return;
      const dot = document.createElement('span');
      dot.className = 'dragon-puff';
      dragonEl.appendChild(dot);
      setTimeout(() => dot.remove(), 1400);
    };
    window.addEventListener('scroll', (() => {
      let t = null;
      return () => { clearTimeout(t); t = setTimeout(puff, 320); };
    })(), { passive: true });
  }

  /* ---------- smooth anchor offset ---------- */
  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      if (!id || id === '#') return;
      const t = document.querySelector(id);
      if (!t) return;
      e.preventDefault();
      const y = t.getBoundingClientRect().top + window.scrollY - 70;
      window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
    });
  });
})();
