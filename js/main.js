(() => {
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Loader ---------- */
  const loader = document.querySelector('.loader');
  const count = document.querySelector('.loader-count');
  const finish = () => {
    root.classList.add('is-loaded');
    try { sessionStorage.setItem('gb-intro', '1'); } catch (e) {}
  };

  if (!loader || reduce || root.classList.contains('intro-seen')) {
    requestAnimationFrame(() => requestAnimationFrame(finish));
  } else {
    const dur = 1700;
    const start = performance.now();
    const ease = t => 1 - Math.pow(1 - t, 3);
    const tick = now => {
      const t = Math.min((now - start) / dur, 1);
      if (count) count.textContent = Math.round(ease(t) * 100);
      if (t < 1) requestAnimationFrame(tick);
      else setTimeout(finish, 180);
    };
    requestAnimationFrame(tick);
    // Hide loader from AT and tab order once gone
    loader.addEventListener('transitionend', () => { loader.style.visibility = 'hidden'; }, { once: true });
  }

  /* ---------- Header: hide on scroll down, show on up ---------- */
  const header = document.querySelector('.site-header');
  let lastY = window.scrollY;
  const onScrollHeader = () => {
    const y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 24);
    header.classList.toggle('is-hidden', y > 400 && y > lastY + 4);
    if (y < lastY - 4) header.classList.remove('is-hidden');
    lastY = y;
  };

  /* ---------- Parallax ([data-speed]) ---------- */
  const movers = reduce ? [] : [...document.querySelectorAll('[data-speed]')];
  const onScrollParallax = () => {
    const vh = window.innerHeight;
    for (const el of movers) {
      const host = el.closest('[data-parallax-host]') || el.parentElement;
      const r = host.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) continue;
      const progress = (r.top + r.height / 2 - vh / 2) / vh; // ~ -1..1
      const speed = parseFloat(el.dataset.speed);
      el.style.translate = `0 ${(progress * speed * 100).toFixed(2)}px`;
    }
  };

  let ticking = false;
  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { onScrollHeader(); onScrollParallax(); ticking = false; });
  }, { passive: true });
  onScrollHeader(); onScrollParallax();

  /* ---------- Reveal on view ---------- */
  const revealables = document.querySelectorAll('[data-reveal], .flow');
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver(entries => {
      for (const e of entries) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      }
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.05 });
    revealables.forEach(el => io.observe(el));
  } else {
    revealables.forEach(el => el.classList.add('is-in'));
  }

  /* ---------- Cursor label on project ---------- */
  const targets = document.querySelectorAll('[data-cursor]');
  if (targets.length && window.matchMedia('(hover: hover) and (pointer: fine)').matches && !reduce) {
    const c = document.createElement('div');
    c.className = 'cursor';
    c.setAttribute('aria-hidden', 'true');
    document.body.appendChild(c);
    let x = -200, y = -200, tx = x, ty = y, raf;
    const loop = () => {
      x += (tx - x) * 0.18; y += (ty - y) * 0.18;
      c.style.setProperty('--x', `${x}px`); c.style.setProperty('--y', `${y}px`);
      raf = requestAnimationFrame(loop);
    };
    targets.forEach(t => {
      t.addEventListener('mouseenter', e => {
        c.textContent = t.dataset.cursor;
        x = tx = e.clientX; y = ty = e.clientY;
        c.classList.add('is-on');
        cancelAnimationFrame(raf); loop();
      });
      t.addEventListener('mousemove', e => { tx = e.clientX; ty = e.clientY; });
      t.addEventListener('mouseleave', () => { c.classList.remove('is-on'); setTimeout(() => cancelAnimationFrame(raf), 350); });
    });
  }

  /* ---------- Lightbox ---------- */
  const zooms = document.querySelectorAll('.zoom');
  if (zooms.length && typeof HTMLDialogElement === 'function') {
    const dlg = document.createElement('dialog');
    dlg.className = 'lightbox';
    dlg.innerHTML = '<button type="button">Fechar</button><img alt="">';
    document.body.appendChild(dlg);
    const big = dlg.querySelector('img');
    dlg.querySelector('button').addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', e => { if (e.target === dlg || e.target === big) dlg.close(); });
    zooms.forEach(z => z.addEventListener('click', () => {
      const img = z.querySelector('img');
      big.src = z.dataset.full || img.currentSrc || img.src;
      big.alt = img.alt;
      dlg.showModal();
    }));
  }

  /* ---------- Current section in nav ---------- */
  const navLinks = [...document.querySelectorAll('.nav a[href^="#"]')];
  if (navLinks.length && 'IntersectionObserver' in window) {
    const map = new Map(navLinks.map(a => [document.querySelector(a.getAttribute('href')), a]));
    const nio = new IntersectionObserver(entries => {
      for (const e of entries) {
        const a = map.get(e.target);
        if (a) a.setAttribute('aria-current', e.isIntersecting ? 'true' : 'false');
      }
    }, { rootMargin: '-45% 0px -50% 0px' });
    map.forEach((_, sec) => sec && nio.observe(sec));
  }
})();
