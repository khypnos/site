(() => {
  const INDEX_URLS = {
    doctor: '/index.html',
    iade: '/iade/index_iade.html',
  };

  const QCM_AUTH_MODULE = '/espace-client/auth.js?v=private-8f7f3e754a79cf36';
  const QCM_RECEIVE_URL = 'https://khypnos-qcm.vercel.app/receive-session#';
  const DETACH_THRESHOLD = 24;

  const LOCK_SVG = `
    <svg class="kh-nav__lock" viewBox="0 0 16 16" width="13" height="13" fill="none" aria-hidden="true">
      <path d="M4.5 7V5a3.5 3.5 0 0 1 7 0v2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
      <rect x="3" y="7" width="10" height="7" rx="1.75" stroke="currentColor" stroke-width="1.6"/>
    </svg>
  `;

  const LINKS_BY_PROFILE = {
    doctor: [
      { label: 'Accueil', href: '/index.html' },
      { label: 'Espace Privé', href: '/login.html', lock: true },
      { label: 'Annales', href: '/medecin/annales/annales.html' },
      { label: 'QCMs', href: 'https://khypnos-qcm.vercel.app/', qcm: true },
      { label: 'Vidéothèque', href: '/medecin/videotheque_free.html' },
      { label: 'Inscription', href: '/medecin/demande_inscription.html' },
      { label: 'Programme', href: '/medecin/demande_programme.html' },
    ],
    iade: [
      { label: 'Accueil', href: '/iade/index_iade.html' },
      { label: 'Espace Privé', href: '/login.html', lock: true },
      { label: 'Programme', href: '/iade/programme_iade.html' },
      { label: 'Inscription', href: '/iade/index_iade.html#inscription_iade' },
      { label: 'Vidéothèque', href: '/iade/videotheque_iade_free.html' },
      { label: 'QCMs', href: 'https://khypnos-qcm.vercel.app/', qcm: true },
    ],
    noToggle: [
      { label: 'Accueil', href: '__HOME__' },
      { label: 'Espace Privé', href: '/login.html', lock: true },
      { label: 'QCMs', href: 'https://khypnos-qcm.vercel.app/', qcm: true },
    ],
  };

  function getPreferredHomeHref() {
    try {
      const pref = localStorage.getItem('preferredVersion');
      if (pref === 'version2' || pref === 'iade') return INDEX_URLS.iade;
    } catch (_) {
      // localStorage inaccessible (navigation privée stricte)
    }
    return INDEX_URLS.doctor;
  }

  function resolveNavbarConfig() {
    const path = window.location.pathname.replace(/\\/g, '/').toLowerCase();
    const override = (document.body?.dataset.navbar || '').toLowerCase();
    const homeHref = getPreferredHomeHref();

    if (override === 'no-toggle' || override === 'notoggle') {
      return { profile: 'noToggle', showToggle: false, toggleChecked: false, brandHref: homeHref };
    }
    if (override === 'iade') {
      return { profile: 'iade', showToggle: true, toggleChecked: true, brandHref: INDEX_URLS.iade };
    }
    if (override === 'doctor' || override === 'medecin') {
      return { profile: 'doctor', showToggle: true, toggleChecked: false, brandHref: INDEX_URLS.doctor };
    }

    if (path.includes('/espace-client/')) {
      return { profile: 'noToggle', showToggle: false, toggleChecked: false, brandHref: homeHref };
    }
    if (
      path.endsWith('/cgv.html') ||
      path.endsWith('/mentions_legales.html') ||
      path.endsWith('/mentions-legales.html')
    ) {
      return { profile: 'noToggle', showToggle: false, toggleChecked: false, brandHref: homeHref };
    }
    if (path.includes('/iade/')) {
      return { profile: 'iade', showToggle: true, toggleChecked: true, brandHref: INDEX_URLS.iade };
    }
    if (path.includes('/medecin/annales/')) {
      return { profile: 'doctor', showToggle: false, toggleChecked: false, brandHref: INDEX_URLS.doctor };
    }

    return { profile: 'doctor', showToggle: true, toggleChecked: false, brandHref: INDEX_URLS.doctor };
  }

  function renderLinks(links, homeHref) {
    return links
      .map((item) => {
        const href = item.href === '__HOME__' ? homeHref : item.href;
        const qcmAttr = item.qcm ? ' data-qcm-link' : '';
        const lockHtml = item.lock ? ` ${LOCK_SVG}` : '';
        return `<a href="${href}"${qcmAttr}>${item.label}${lockHtml}</a>`;
      })
      .join('');
  }

  function buildNavbarMarkup(cfg) {
    const homeHref = getPreferredHomeHref();
    const linksHtml = renderLinks(LINKS_BY_PROFILE[cfg.profile], homeHref);

    const switchHtml = cfg.showToggle
      ? `
        <div class="kh-switch" role="group" aria-label="Choix du parcours">
          <span class="kh-switch__label">Médecin</span>
          <input
            type="checkbox"
            id="kh-role-toggle"
            class="kh-switch__input"
            ${cfg.toggleChecked ? 'checked' : ''}
          >
          <label for="kh-role-toggle" class="kh-switch__track">
            <span class="kh-switch__thumb"></span>
          </label>
          <span class="kh-switch__label">IADE</span>
        </div>
      `
      : '';

    return `
      <div class="kh-nav" data-kh-nav data-kh-profile="${cfg.profile}">
        <div class="kh-nav__bar">
          <a class="kh-nav__brand" href="${cfg.brandHref}" aria-label="Accueil Khypnos">
            <img src="/img/KhypnosLogo.png" alt="Khypnos">
          </a>

          <nav class="kh-nav__links" aria-label="Navigation principale">
            ${linksHtml}
          </nav>

          <div class="kh-nav__actions">
            ${switchHtml}
            <button
              type="button"
              class="kh-nav__burger"
              aria-label="Ouvrir le menu"
              aria-expanded="false"
              aria-controls="kh-nav-drawer"
            >
              <span></span>
              <span></span>
              <span></span>
            </button>
          </div>
        </div>

        <nav class="kh-nav__drawer" id="kh-nav-drawer" aria-label="Navigation mobile" hidden>
          ${linksHtml}
        </nav>
      </div>
    `;
  }

  function bindRoleToggle(root) {
    const toggle = root.querySelector('#kh-role-toggle');
    if (!toggle) return;

    toggle.addEventListener('change', () => {
      const isIade = toggle.checked;
      const target = isIade ? INDEX_URLS.iade : INDEX_URLS.doctor;
      try {
        localStorage.setItem('preferredVersion', isIade ? 'version2' : 'version1');
      } catch (_) {}
      document.body.style.opacity = '0.88';
      window.setTimeout(() => {
        window.location.href = target;
      }, 140);
    });
  }

  function bindQcmLinks(root) {
    root.querySelectorAll('[data-qcm-link]').forEach((link) => {
      link.addEventListener('click', (event) => {
        event.preventDefault();
        const fallbackHref = link.href;

        import(QCM_AUTH_MODULE)
          .then(({ supabase }) => supabase.auth.getSession())
          .then(({ data: { session } }) => {
            if (!session) {
              window.location.href = fallbackHref;
              return;
            }
            const params = new URLSearchParams({
              access_token: session.access_token,
              refresh_token: session.refresh_token,
            });
            window.location.href = QCM_RECEIVE_URL + params.toString();
          })
          .catch(() => {
            window.location.href = fallbackHref;
          });
      });
    });
  }

  function bindDrawerAndScroll(root) {
    const bar = root.querySelector('.kh-nav__bar');
    const burger = root.querySelector('.kh-nav__burger');
    const drawer = root.querySelector('.kh-nav__drawer');
    if (!bar || !burger || !drawer) return;

    let isOpen = false;
    let rafId = 0;

    const positionDrawer = () => {
      const rect = bar.getBoundingClientRect();
      root.style.setProperty('--kh-nav-drawer-top', `${Math.round(rect.bottom + 8)}px`);
    };

    const setDrawerOpen = (open) => {
      isOpen = open;
      burger.classList.toggle('is-open', open);
      burger.setAttribute('aria-expanded', String(open));
      drawer.hidden = !open;
      root.classList.toggle('is-open', open);
      syncScrollState();
      if (open) window.requestAnimationFrame(positionDrawer);
    };

    const syncScrollState = () => {
      rafId = 0;
      const header = document.querySelector('header, .header, .headerbis, .site-header');
      const headerRect = header ? header.getBoundingClientRect() : null;
      const detached =
        isOpen ||
        window.scrollY > DETACH_THRESHOLD ||
        (headerRect && headerRect.height > 0 && headerRect.top < -DETACH_THRESHOLD);

      root.classList.toggle('is-detached', detached);
      if (isOpen) positionDrawer();
    };

    const onScrollOrResize = () => {
      if (!rafId) rafId = window.requestAnimationFrame(syncScrollState);
    };

    burger.addEventListener('click', (event) => {
      event.stopPropagation();
      setDrawerOpen(!isOpen);
    });

    drawer.addEventListener('click', (event) => {
      if (event.target.closest('a')) setDrawerOpen(false);
    });

    document.addEventListener('click', (event) => {
      if (isOpen && !root.contains(event.target)) setDrawerOpen(false);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && isOpen) setDrawerOpen(false);
    });

    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });
    syncScrollState();
  }

  function mountNavbar() {
    if (document.querySelector('[data-kh-nav]')) return;
    const cfg = resolveNavbarConfig();
    document.body.insertAdjacentHTML('afterbegin', buildNavbarMarkup(cfg));
    const root = document.querySelector('[data-kh-nav]');
    if (!root) return;

    bindRoleToggle(root);
    bindQcmLinks(root);
    bindDrawerAndScroll(root);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountNavbar, { once: true });
  } else {
    mountNavbar();
  }
})();