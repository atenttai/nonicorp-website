/* ==========================================================================
   NONICORP — Interactive Starfield, Menu & Section Panels
   ========================================================================== */

/**
 * To enable private email delivery without exposing your email address:
 * 1. Create a free form at https://formspree.io (or https://web3forms.com)
 * 2. Paste your form endpoint URL below (e.g. "https://formspree.io/f/abcd1234")
 */
const CONTACT_FORM_ENDPOINT = '';

(function () {
  'use strict';

  /* ------------------------------------------------------------------------
     1. Subtle Twinkling Starfield Canvas
     ------------------------------------------------------------------------ */
  const canvas = document.getElementById('starfield');
  const ctx = canvas ? canvas.getContext('2d') : null;
  let stars = [];
  let animationFrameId = null;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function resizeCanvas() {
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = Math.min(Math.floor((width * height) / 4800), 280);
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() < 0.85 ? 0.6 + Math.random() * 0.9 : 1.3 + Math.random() * 0.8,
      baseAlpha: 0.25 + Math.random() * 0.65,
      twinkleSpeed: 0.4 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
      tint: Math.random() < 0.25 ? '222, 206, 255' : '255, 255, 255',
    }));
  }

  function renderStars(time) {
    if (!canvas || !ctx) return;
    const width = window.innerWidth;
    const height = window.innerHeight;
    ctx.clearRect(0, 0, width, height);

    const t = time * 0.001;
    for (let i = 0; i < stars.length; i += 1) {
      const s = stars[i];
      const twinkle = prefersReducedMotion
        ? 1
        : 0.65 + 0.35 * Math.sin(t * s.twinkleSpeed + s.phase);
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${s.tint}, ${(s.baseAlpha * twinkle).toFixed(3)})`;
      ctx.fill();
    }

    if (!prefersReducedMotion) {
      animationFrameId = window.requestAnimationFrame(renderStars);
    }
  }

  if (canvas && ctx) {
    resizeCanvas();
    renderStars(0);
    window.addEventListener('resize', () => {
      resizeCanvas();
      if (prefersReducedMotion) renderStars(0);
    });
  }

  /* ------------------------------------------------------------------------
     2. Expandable '=' Navigation Menu
     ------------------------------------------------------------------------ */
  const menuToggle = document.getElementById('menuToggle');
  const mainNav = document.getElementById('mainNav');
  const navLinks = Array.from(document.querySelectorAll('.nav-link'));
  const brandReset = document.getElementById('brandReset');

  let menuOpen = false;
  let activeSection = null;

  function setMenuOpen(open) {
    menuOpen = open;
    menuToggle.setAttribute('aria-expanded', String(open));
    if (open) {
      mainNav.hidden = false;
      window.requestAnimationFrame(() => {
        mainNav.classList.add('is-open');
      });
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
     3. Floating Glass Section Panel
     ------------------------------------------------------------------------ */
  const panelBackdrop = document.getElementById('panelBackdrop');
  const panelTitle = document.getElementById('panelTitle');
  const panelBody = document.getElementById('panelBody');
  const panelClose = document.getElementById('panelClose');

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
      } catch (err) {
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
    window.requestAnimationFrame(() => {
      panelBackdrop.classList.add('is-visible');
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

    if (window.location.hash) {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }

    window.setTimeout(() => {
      if (!activeSection) {
        panelBackdrop.hidden = true;
      }
    }, 280);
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
    if (event.target === panelBackdrop) {
      closePanel();
    }
  });

  brandReset.addEventListener('click', () => {
    closePanel();
    setMenuOpen(false);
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

  /* Subtle mouse parallax for the globe on desktop */
  const globeContainer = document.getElementById('globeContainer');
  if (globeContainer && !prefersReducedMotion) {
    document.addEventListener('pointermove', (event) => {
      if (activeSection || window.innerWidth <= 767) return;
      const x = (event.clientX / window.innerWidth - 0.5) * 14;
      const y = (event.clientY / window.innerHeight - 0.5) * 14;
      globeContainer.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    });
  }

  /* Open section directly if URL has a matching #hash */
  const initialHash = window.location.hash.replace('#', '').toLowerCase();
  if (initialHash && document.getElementById(`tpl-${initialHash}`)) {
    setMenuOpen(true);
    openSection(initialHash);
  }

  /* Clean up animation on page unload */
  window.addEventListener('beforeunload', () => {
    if (animationFrameId) window.cancelAnimationFrame(animationFrameId);
  });
})();
