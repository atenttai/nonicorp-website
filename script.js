/* ==========================================================================
   NONICORP — Live Tech Mesh Canvas, Intro Choreography & FLIP Logo Motion
   ========================================================================== */

/**
 * To enable private email delivery without exposing your email address:
 * 1. Create a free form at https://formspree.io (or https://web3forms.com)
 * 2. Paste your form endpoint URL below (e.g. "https://formspree.io/f/abcd1234")
 */
const CONTACT_FORM_ENDPOINT = '';

(function () {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const VISITED_KEY = 'nonicorp_visited_v3';

  /* ------------------------------------------------------------------------
     1. Live Interactive Tech Mesh Network + Deep Starfield Canvas
     ------------------------------------------------------------------------ */
  const canvas = document.getElementById('meshCanvas');
  const ctx = canvas ? canvas.getContext('2d') : null;
  let stars = [];
  let nodes = [];
  let width = window.innerWidth;
  let height = window.innerHeight;
  const pointer = { x: -9999, y: -9999 };
  let animId = null;

  function initParticles() {
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Distant cosmic dust stars
    const starCount = Math.min(Math.floor((width * height) / 7200), 190);
    stars = Array.from({ length: starCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.45 + Math.random() * 1.05,
      alpha: 0.2 + Math.random() * 0.55,
      speed: 0.4 + Math.random() * 1.3,
      phase: Math.random() * Math.PI * 2,
    }));

    // Connected tech mesh nodes
    const nodeCount = Math.min(Math.floor((width * height) / 22000), 68);
    nodes = Array.from({ length: nodeCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.32,
      vy: (Math.random() - 0.5) * 0.32,
      r: 1.2 + Math.random() * 1.4,
      hue: Math.random() < 0.35 ? '168, 232, 255' : '212, 194, 255',
    }));
  }

  function drawMesh(time) {
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, width, height);
    const t = time * 0.001;

    // 1. Twinkling stars
    for (let i = 0; i < stars.length; i += 1) {
      const s = stars[i];
      const twinkle = prefersReducedMotion ? 1 : 0.6 + 0.4 * Math.sin(t * s.speed + s.phase);
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${(s.alpha * twinkle).toFixed(3)})`;
      ctx.fill();
    }

    // 2. Move mesh nodes gently
    const maxDist = Math.min(Math.max(width * 0.11, 115), 165);
    const mouseDist = 175;

    for (let i = 0; i < nodes.length; i += 1) {
      const n = nodes[i];
      if (!prefersReducedMotion) {
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < -10) n.x = width + 10;
        if (n.x > width + 10) n.x = -10;
        if (n.y < -10) n.y = height + 10;
        if (n.y > height + 10) n.y = -10;
      }

      // Connect nearby node pairs
      for (let j = i + 1; j < nodes.length; j += 1) {
        const m = nodes[j];
        const dx = n.x - m.x;
        const dy = n.y - m.y;
        const dist = Math.hypot(dx, dy);
        if (dist < maxDist) {
          const op = (1 - dist / maxDist) * 0.22;
          ctx.beginPath();
          ctx.moveTo(n.x, n.y);
          ctx.lineTo(m.x, m.y);
          ctx.strokeStyle = `rgba(196, 174, 255, ${op.toFixed(3)})`;
          ctx.lineWidth = 0.7;
          ctx.stroke();
        }
      }

      // Interactive connection to pointer
      const mdx = n.x - pointer.x;
      const mdy = n.y - pointer.y;
      const mdist = Math.hypot(mdx, mdy);
      if (mdist < mouseDist) {
        const op = (1 - mdist / mouseDist) * 0.42;
        ctx.beginPath();
        ctx.moveTo(n.x, n.y);
        ctx.lineTo(pointer.x, pointer.y);
        ctx.strokeStyle = `rgba(168, 232, 255, ${op.toFixed(3)})`;
        ctx.lineWidth = 0.9;
        ctx.stroke();
      }

      // Draw glowing node dot
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${n.hue}, 0.72)`;
      ctx.fill();
    }

    if (!prefersReducedMotion) {
      animId = window.requestAnimationFrame(drawMesh);
    }
  }

  if (canvas && ctx) {
    initParticles();
    drawMesh(0);
    window.addEventListener('resize', () => {
      initParticles();
      if (prefersReducedMotion) drawMesh(0);
    });
    window.addEventListener('pointermove', (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    });
    window.addEventListener('pointerleave', () => {
      pointer.x = -9999;
      pointer.y = -9999;
    });
  }

  /* ------------------------------------------------------------------------
     2. Preloader Gate + Cyprus Zoom-Out Intro & Returning-Visit Micro-Motion
     ------------------------------------------------------------------------ */
  const preloader = document.getElementById('preloader');
  const preloaderBar = document.getElementById('preloaderBar');
  const preloaderPct = document.getElementById('preloaderPct');
  const introHud = document.getElementById('introHud');
  const introLabel = document.getElementById('introLabel');

  let introFinished = false;
  let introTimers = [];
  let earthReady = false;
  let fontsReady = false;
  let launchStarted = false;

  function setProgress(pct) {
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    if (preloaderBar) preloaderBar.style.width = `${clamped}%`;
    if (preloaderPct) preloaderPct.textContent = `${String(clamped).padStart(2, '0')}%`;
  }

  function clearIntroTimers() {
    introTimers.forEach((t) => window.clearTimeout(t));
    introTimers = [];
  }

  function finishIntro() {
    if (introFinished) return;
    introFinished = true;
    clearIntroTimers();
    document.body.classList.remove('is-booting', 'is-loading', 'intro-return', 'intro-first');
    if (introHud) introHud.classList.remove('is-visible');
    if (window.NONICORP_EARTH && window.NONICORP_EARTH.skipIntroZoom) {
      window.NONICORP_EARTH.skipIntroZoom();
    }
    try {
      window.localStorage.setItem(VISITED_KEY, '1');
    } catch (_) {
      /* ignore storage restrictions */
    }
  }

  function launchExperience() {
    if (launchStarted) return;
    launchStarted = true;
    setProgress(100);

    // Fade preloader smoothly away once ALL textures + fonts are loaded
    window.setTimeout(() => {
      if (preloader) preloader.classList.add('is-done');
      document.body.classList.remove('is-loading');

      if (prefersReducedMotion) {
        document.body.classList.remove('is-booting');
        return;
      }

      let hasVisited = false;
      try {
        hasVisited = window.localStorage.getItem(VISITED_KEY) === '1';
      } catch (_) {
        hasVisited = false;
      }

      if (hasVisited) {
        // Returning visitor: crisp welcome-back animation
        document.body.classList.remove('is-booting');
        document.body.classList.add('intro-return');
        if (window.NONICORP_EARTH && window.NONICORP_EARTH.startIntroZoom) {
          window.NONICORP_EARTH.startIntroZoom(false);
        }
        if (introHud && introLabel) {
          introLabel.textContent = 'WELCOME BACK // SIGNAL RESTORED';
          introHud.classList.add('is-visible');
          introTimers.push(
            window.setTimeout(() => introHud.classList.remove('is-visible'), 1600)
          );
        }
        // Clear intro-return once animation ends so inline FLIP transform works
        introTimers.push(
          window.setTimeout(() => document.body.classList.remove('intro-return'), 760)
        );
        introFinished = true;
        return;
      }

      // First-time visitor: Cyprus close-up -> full planet zoom-out -> logo draw
      if (window.NONICORP_EARTH && window.NONICORP_EARTH.startIntroZoom) {
        window.NONICORP_EARTH.startIntroZoom(true);
      }

      document.body.classList.add('intro-first');
      if (introHud && introLabel) {
        introLabel.textContent = 'LOCATING NODE // CYPRUS';
        introHud.classList.add('is-visible');
      }

      // Let Cyprus close-up breathe, then reveal logo stroke-draw & menu as camera pulls back
      introTimers.push(
        window.setTimeout(() => {
          document.body.classList.remove('is-booting');
          if (introLabel) introLabel.textContent = 'ESTABLISHING P2P MESH // NONICORP';
        }, 1250)
      );

      introTimers.push(
        window.setTimeout(() => {
          if (introLabel) introLabel.textContent = 'ONLINE // CYPRUS NODE ACTIVE';
        }, 2400)
      );

      introTimers.push(window.setTimeout(finishIntro, 3150));

      window.addEventListener('pointerdown', finishIntro, { once: true });
      window.addEventListener('keydown', finishIntro, { once: true });
    }, 180);
  }

  function tryLaunch() {
    if (earthReady && fontsReady) {
      launchExperience();
    }
  }

  setProgress(15);

  window.addEventListener('nonicorp:earth-progress', (e) => {
    const pct = e.detail && typeof e.detail.pct === 'number' ? e.detail.pct : 50;
    setProgress(15 + pct * 0.72);
  });

  window.addEventListener('nonicorp:earth-ready', () => {
    earthReady = true;
    setProgress(fontsReady ? 100 : 90);
    tryLaunch();
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      fontsReady = true;
      setProgress(earthReady ? 100 : 82);
      tryLaunch();
    });
  } else {
    fontsReady = true;
  }

  // Safety fallback so a slow network/CDN never leaves the preloader stuck
  window.setTimeout(() => {
    if (!launchStarted) {
      earthReady = true;
      fontsReady = true;
      launchExperience();
    }
  }, 6000);

  /* ------------------------------------------------------------------------
     3. Expandable '=' Navigation Menu
     ------------------------------------------------------------------------ */
  const menuToggle = document.getElementById('menuToggle');
  const mainNav = document.getElementById('mainNav');
  const navLinks = Array.from(document.querySelectorAll('.nav-link'));
  const brandMark = document.getElementById('brandMark');

  let menuOpen = false;
  let activeSection = null;

  function setMenuOpen(open) {
    menuOpen = open;
    menuToggle.setAttribute('aria-expanded', String(open));
    if (open) {
      mainNav.hidden = false;
      window.requestAnimationFrame(() => mainNav.classList.add('is-open'));
    } else {
      mainNav.classList.remove('is-open');
      window.setTimeout(() => {
        if (!menuOpen) mainNav.hidden = true;
      }, 320);
    }
  }

  menuToggle.addEventListener('click', () => {
    setMenuOpen(!menuOpen);
  });

  /* ------------------------------------------------------------------------
     4. Spatial FLIP Logo Glide to Top-Left of Popup Panel
     ------------------------------------------------------------------------ */
  const panelBackdrop = document.getElementById('panelBackdrop');
  const panelLogoSlot = document.getElementById('panelLogoSlot');
  const panelTitle = document.getElementById('panelTitle');
  const panelBody = document.getElementById('panelBody');
  const panelClose = document.getElementById('panelClose');

  function positionLogoInPanel() {
    if (!activeSection || !brandMark || !panelLogoSlot) return;
    const slotRect = panelLogoSlot.getBoundingClientRect();
    const centerW = brandMark.offsetWidth || 320;
    const scale = slotRect.width / centerW;

    const targetCenterX = slotRect.left + slotRect.width / 2;
    const targetCenterY = slotRect.top + slotRect.height / 2;
    const dx = targetCenterX - window.innerWidth / 2;
    const dy = targetCenterY - window.innerHeight / 2;

    brandMark.style.transform = `translate(calc(-50% + ${dx.toFixed(1)}px), calc(-50% + ${dy.toFixed(1)}px)) scale(${scale.toFixed(3)})`;
    brandMark.classList.add('in-panel');
  }

  function resetLogoToCenter() {
    if (!brandMark) return;
    brandMark.style.transform = '';
    brandMark.classList.remove('in-panel');
  }

  window.addEventListener('resize', () => {
    if (activeSection) {
      window.requestAnimationFrame(positionLogoInPanel);
    }
  });

  function updateActiveNav(section) {
    navLinks.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.section === section);
    });
  }

  function wireContactForm() {
    const form = document.getElementById('contactForm');
    const status = document.getElementById('formStatus');
    const submitBtn = document.getElementById('contactSubmit');
    if (!form || !status || !submitBtn) return;

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      status.classList.remove('is-error');

      const name = form.name.value.trim();
      const email = form.email.value.trim();
      const message = form.message.value.trim();

      if (!name || !email || !message) {
        status.classList.add('is-error');
        status.textContent = 'Please fill in your name, email, and message.';
        return;
      }

      if (!CONTACT_FORM_ENDPOINT) {
        status.classList.add('is-error');
        status.innerHTML =
          'Private form endpoint not connected yet. For now, please message me on ' +
          '<a href="https://www.facebook.com/angelnonis" target="_blank" rel="noopener noreferrer" class="external-link">Facebook</a>.';
        return;
      }

      submitBtn.disabled = true;
      status.textContent = 'Sending...';

      try {
        const response = await fetch(CONTACT_FORM_ENDPOINT, {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ name, email, message }),
        });

        if (response.ok) {
          form.reset();
          status.textContent = 'Message sent! Thank you for reaching out.';
        } else {
          status.classList.add('is-error');
          status.textContent = 'Could not send message right now. Please try Facebook instead.';
        }
      } catch (_) {
        status.classList.add('is-error');
        status.textContent = 'Network error. Please try again or reach out on Facebook.';
      } finally {
        submitBtn.disabled = false;
      }
    });
  }

  function openSection(section) {
    const template = document.getElementById(`tpl-${section}`);
    if (!template) return;

    finishIntro();
    document.body.classList.remove('intro-return', 'intro-first');
    activeSection = section;
    panelTitle.textContent = section;
    panelBody.innerHTML = '';
    panelBody.appendChild(template.content.cloneNode(true));
    updateActiveNav(section);

    if (section === 'contact') {
      wireContactForm();
    }

    document.body.classList.add('panel-open');
    panelBackdrop.hidden = false;

    if (window.NONICORP_EARTH && window.NONICORP_EARTH.setPanelMode) {
      window.NONICORP_EARTH.setPanelMode(true);
    }

    window.requestAnimationFrame(() => {
      panelBackdrop.classList.add('is-visible');
      // Measure slot now and re-sync after panel entrance transition finishes
      window.requestAnimationFrame(positionLogoInPanel);
      window.setTimeout(positionLogoInPanel, 180);
      window.setTimeout(positionLogoInPanel, 520);
    });

    if (window.location.hash !== `#${section}`) {
      history.replaceState(null, '', `#${section}`);
    }

    panelClose.focus();
  }

  function closePanel() {
    if (!activeSection) return;
    activeSection = null;
    updateActiveNav(null);
    document.body.classList.remove('panel-open');
    panelBackdrop.classList.remove('is-visible');
    resetLogoToCenter();

    if (window.NONICORP_EARTH && window.NONICORP_EARTH.setPanelMode) {
      window.NONICORP_EARTH.setPanelMode(false);
    }

    if (window.location.hash) {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }

    window.setTimeout(() => {
      if (!activeSection) panelBackdrop.hidden = true;
    }, 340);
  }

  navLinks.forEach((btn) => {
    btn.addEventListener('click', () => {
      openSection(btn.dataset.section);
      if (window.innerWidth <= 767) {
        setMenuOpen(false);
      }
    });
  });

  panelClose.addEventListener('click', closePanel);

  panelBackdrop.addEventListener('click', (event) => {
    if (event.target === panelBackdrop) closePanel();
  });

  brandMark.addEventListener('click', () => {
    if (activeSection) {
      closePanel();
    } else {
      setMenuOpen(false);
      if (window.NONICORP_EARTH && window.NONICORP_EARTH.focusCyprus) {
        window.NONICORP_EARTH.focusCyprus();
      }
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (activeSection) {
        closePanel();
      } else if (menuOpen) {
        setMenuOpen(false);
      }
    }
  });

  /* Open section directly if URL has a matching #hash */
  const initialHash = window.location.hash.replace('#', '').toLowerCase();
  if (initialHash && document.getElementById(`tpl-${initialHash}`)) {
    setMenuOpen(true);
    openSection(initialHash);
  }

  window.addEventListener('beforeunload', () => {
    if (animId) window.cancelAnimationFrame(animId);
  });
})();
