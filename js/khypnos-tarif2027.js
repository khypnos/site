const OFFER_VIDEOS_2027_ENABLED = false; // passe à true quand les vidéos sont prêtes

const OFFER_VIDEOS_2027 = {
  externe: {
    enabled: OFFER_VIDEOS_2027_ENABLED,
    youtubeId: 'ID_YOUTUBE_EXTERNE_2027',
    title: 'Présentation de la formation — Voie externe 2027',
    subtitle: 'Programme, modalités et organisation',
  },
  interne: {
    enabled: OFFER_VIDEOS_2027_ENABLED,
    youtubeId: 'ID_YOUTUBE_INTERNE_2027',
    title: 'Présentation de la formation — Voie interne 2027',
    subtitle: 'Format QCM, quiz et accompagnement',
  },
};

const ED_ICONS = {
  calendar: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
  doc: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>',
  laptop: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="4" width="20" height="12" rx="2"/><line x1="2" y1="20" x2="22" y2="20"/></svg>',
  spark: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l1.9 5.6L20 10.5l-5.6 1.9L12 18l-1.9-5.6L4 10.5l5.6-1.9L12 3z"/></svg>',
  card: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>',
  shield: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',
  cross: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>',
  star: '<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="12 2 15.1 8.5 22 9.3 17 14.1 18.2 21 12 17.7 5.8 21 7 14.1 2 9.3 8.9 8.5 12 2"/></svg>',
};

function isValidYoutubeId2027(youtubeId) {
  const id = String(youtubeId || '').trim();
  return Boolean(id) && !id.startsWith('ID_YOUTUBE_');
}

function renderOfferPoster2027(youtubeId, title) {
  const thumb = `https://img.youtube.com/vi/${encodeURIComponent(youtubeId)}/hqdefault.jpg`;
  return `
    <button type="button" class="vg-poster-btn" aria-label="Lire : ${title}">
      <img src="${thumb}" alt="${title}" loading="lazy">
      <span class="vg-poster-play">${ED_ICONS.play} Voir la présentation</span>
    </button>
  `;
}

function renderOfferIntroVideo2027(video) {
  if (!video || video.enabled === false || !isValidYoutubeId2027(video.youtubeId)) {
    return '';
  }
  const youtubeId = String(video.youtubeId).trim();

  return `
    <div class="vg-player offer-intro-player" data-youtube-id="${youtubeId}" data-title="${video.title}" data-subtitle="${video.subtitle}">
      <div class="vg-player-header">
        <span class="vg-player-label">${ED_ICONS.play} Présentation</span>
        <h3 class="vg-player-title">${video.title}</h3>
        <p class="vg-player-sub">${video.subtitle}</p>
      </div>
      <div class="vg-iframe-wrapper">
        ${renderOfferPoster2027(youtubeId, video.title)}
      </div>
    </div>
  `;
}

function resetOfferVideo2027(panel) {
  if (!panel) return;
  const player = panel.querySelector('.offer-intro-player');
  const wrapper = player?.querySelector('.vg-iframe-wrapper');
  if (!wrapper || !wrapper.querySelector('iframe')) return;

  const youtubeId = player.dataset.youtubeId;
  const title = player.dataset.title || 'Présentation vidéo';
  wrapper.innerHTML = renderOfferPoster2027(youtubeId, title);
}

function renderMetaList2027(items) {
  return `
    <div class="ed-offers-meta">
      <h3 class="ed-offers-meta__title">Offre de Formation 2027</h3>
      <ul class="ed-meta-list">
        ${items.map((item) => `
          <li class="ed-meta-item ${item.accent ? 'is-accent' : ''}">
            <span class="ed-meta-icon">${ED_ICONS[item.icon]}</span>
            <div class="ed-meta-text">${item.html}</div>
          </li>
        `).join('')}
      </ul>
    </div>
  `;
}

function renderFeatureItems2027(rows) {
  return rows.map((row) => {
    const cls = row.type === 'ok' ? 'is-ok' : row.type === 'warn' ? 'is-warn' : 'is-no';
    const icon = row.type === 'no' ? ED_ICONS.cross : ED_ICONS.check;
    return `
      <li class="${cls}">
        <span class="ed-check-icon">${icon}</span>
        <span>${row.html}</span>
      </li>
    `;
  }).join('');
}

function renderKhypnosOffers2027() {
  const externeMeta = [
    { icon: 'calendar', html: 'Inscriptions de <strong>Janvier 2027 à Août 2027</strong>' },
    { icon: 'doc', html: '<a href="/medecin/demande_concours.html" class="souschap" rel="noopener noreferrer">Concours Blanc Khypnos</a> au sein d\'une formule ou en stand-alone' },
    { icon: 'laptop', html: 'Formation en <strong>distanciel</strong>' },
    { icon: 'spark', html: 'Formation premium : <strong>9 sessions de visioconférence en soirée</strong>' },
    { icon: 'calendar', html: 'Période : <strong>Août – Octobre 2027</strong>' },
    { icon: 'card', html: 'Paiement en <strong>4 mensualités</strong> disponible' },
    { icon: 'shield', accent: true, html: '<strong>Remboursement</strong> des formations <strong>dans les 30 premiers jours</strong> si non adapté à vos besoins' },
  ];

  const interneMeta = [
    { icon: 'calendar', html: 'Inscriptions de <strong>Janvier 2027 à Août 2027</strong>' },
    { icon: 'doc', html: '<a href="/medecin/demande_concours.html" class="souschap" rel="noopener noreferrer">Concours Blanc Khypnos</a> au sein d\'une formule ou en stand-alone' },
    { icon: 'laptop', html: 'Formation en <strong>distanciel</strong>' },
    { icon: 'spark', html: 'Formation complète : <strong>4 séances de visioconférence</strong> pour aborder les sujets de manière approfondie' },
    { icon: 'calendar', html: 'Période : <strong>Septembre – Octobre 2027</strong>' },
    { icon: 'card', html: 'Paiement en <strong>4 mensualités</strong> disponible sur demande' },
    { icon: 'shield', accent: true, html: '<strong>Remboursement</strong> des formations <strong>dans les 30 premiers jours</strong> si non adapté à vos besoins' },
  ];

  return `
    <div class="ed-offers-shell">
      <span class="ed-kicker">Nous vous accompagnons</span>
      <h2 class="section-title">Formations 2027</h2>

      <div class="offers-toggle" role="tablist" aria-label="Choix de la voie">
        <button type="button" role="tab"
          aria-selected="true"
          aria-controls="offers-panel-externe"
          id="offers-tab-externe"
          class="is-active">
          Voie externe
        </button>

        <button type="button" role="tab"
          aria-selected="false"
          aria-controls="offers-panel-interne"
          id="offers-tab-interne">
          Voie interne
        </button>

        <span class="offers-toggle__thumb" aria-hidden="true"></span>
      </div>

      <div class="offers-panels">

        <!-- VOIE EXTERNE -->
        <div id="offers-panel-externe" role="tabpanel" aria-labelledby="offers-tab-externe">
          ${renderOfferIntroVideo2027(OFFER_VIDEOS_2027.externe)}
          ${renderMetaList2027(externeMeta)}

          <h3 class="section-title ed-subtitle">Tarifs Voie Externe 2027</h3>
          <p class="ed-lead ed-offers-note">
            Les tarifs sont indiqués en TTC. Certaines formules sont proposées en paiement intégral et en 4 mensualités (sans frais).
          </p>

          <section class="offers">
            <div class="payment-options ed-payment-grid">
              <article class="payment-card ed-offer-card">
                <div class="ed-offer-head">
                  <h3>Concours blanc<br>Voie Externe</h3>
                  <div class="payment-price">120€ TTC</div>
                </div>
                <ul class="payment-features ed-offer-features">
                  ${renderFeatureItems2027([
                    { type: 'ok', html: '<strong>Prochaine session : automne 2027</strong> (EVCF/EVCP)' },
                    { type: 'ok', html: '<strong>Format rédactionnel</strong> (EVCF/EVCP)' },
                    { type: 'ok', html: 'Correction en session interactive' },
                    { type: 'ok', html: 'Conseils méthodologiques' },
                    { type: 'no', html: 'Pas d\'accès aux annales corrigées' },
                    { type: 'no', html: 'Pas d\'accès aux vidéos de formation' },
                    { type: 'no', html: 'Pas d\'accès session « nouvelles recommandations »' },
                  ])}
                </ul>
                <a class="primary-btn" href="https://buy.stripe.com/dRm00kb1P4Ov18c0oi4c80t" target="_blank" rel="noopener">S’inscrire</a>
              </article>

              <article class="payment-card ed-offer-card is-recommended">
                <div class="payment-badge">${ED_ICONS.star} Recommandé</div>
                <div class="ed-offer-head">
                  <h3>Formation annales<br>Voie Externe</h3>
                  <div class="payment-price">900€ TTC</div>
                </div>
                <ul class="payment-features ed-offer-features">
                  ${renderFeatureItems2027([
                    { type: 'ok', html: 'Accès à toutes les annales officielles des EVC corrigées par Khypnos' },
                    { type: 'ok', html: 'Accès au nouveau mode 2027 « Entraînement par domaine »' },
                    { type: 'ok', html: 'Accès immédiat aux <a href="https://khypnos.fr/videotheque_free.html" target="_blank" rel="noopener">vidéos de formation Khypnos</a> : 30h de cours couvrant tout le programme' },
                    { type: 'ok', html: 'Session « nouvelles recommandations » post SFAR : Hot topics' },
                    { type: 'no', html: 'Pas d\'accès aux visioconférences de formation' },
                    { type: 'no', html: 'Pas d\'accès au concours blanc' },
                    { type: 'warn', html: 'Accès aux formateurs Khypnos par mail' },
                  ])}
                </ul>
                <a class="primary-btn" href="https://buy.stripe.com/fZu00kgm91Cj4ko8UO4c80q" target="_blank" rel="noopener">S’inscrire</a>
              </article>

              <article class="payment-card ed-offer-card offer-card offer--full">
                <div class="ed-offer-head">
                  <h3>Formation premium<br>Voie Externe</h3>
                  <div class="payment-price">2800€ TTC</div>
                </div>
                <ul class="payment-features ed-offer-features">
                  ${renderFeatureItems2027([
                    { type: 'ok', html: '<strong>Formation la plus complète</strong>' },
                    { type: 'ok', html: '9 sessions de 2h de formation en direct (rappels physio, méthodologie, points clés, corrections d\'annales)' },
                    { type: 'ok', html: 'Accès à toutes les annales officielles des EVC corrigées par Khypnos' },
                    { type: 'ok', html: 'Accès au nouveau mode 2027 « Entraînement par domaine »' },
                    { type: 'ok', html: 'Accès immédiat aux <a href="https://khypnos.fr/videotheque_free.html" target="_blank" rel="noopener">vidéos de formation Khypnos</a> : 30h de cours couvrant tout le programme' },
                    { type: 'ok', html: 'Session « nouvelles recommandations » post SFAR : Hot topics' },
                    { type: 'ok', html: 'Un concours blanc inclus + les annales de concours blanc Khypnos' },
                    { type: 'ok', html: 'Groupe WhatsApp avec les formateurs Khypnos' },
                    { type: 'ok', html: 'Accès aux QCMs Khypnos voie interne — une autre façon de réviser' },
                    { type: 'ok', html: '10 places ouvertes' },
                  ])}
                </ul>
                <a class="primary-btn" href="https://buy.stripe.com/fZufZi3zncgX4ko7QK4c80s" target="_blank" rel="noopener">S’inscrire</a>
              </article>
            </div>
          </section>
        </div>

        <!-- VOIE INTERNE -->
        <div id="offers-panel-interne" role="tabpanel" aria-labelledby="offers-tab-interne" hidden>
          ${renderOfferIntroVideo2027(OFFER_VIDEOS_2027.interne)}
          ${renderMetaList2027(interneMeta)}

          <h3 class="section-title ed-subtitle">Tarifs Voie Interne 2027</h3>
          <p class="ed-lead ed-offers-note">
            Les tarifs sont indiqués en TTC. Les formules sont directement proposées à l'achat dans l'application QCM Khypnos.
          </p>

          <section class="offers">
            <div class="payment-options ed-payment-grid">
              <article class="payment-card ed-offer-card">
                <div class="ed-offer-head">
                  <h3>Concours blanc<br>Voie Interne</h3>
                  <div class="payment-price">120€ TTC</div>
                </div>
                <ul class="payment-features ed-offer-features">
                  ${renderFeatureItems2027([
                    { type: 'ok', html: '<strong>Format QCM</strong>' },
                    { type: 'ok', html: '<strong>Physiologie</strong> et <strong>Pharmacologie</strong>' },
                    { type: 'ok', html: 'Correction en session interactive' },
                    { type: 'ok', html: 'Conseils méthodologiques QCMs' },
                    { type: 'ok', html: 'Créer un compte gratuitement pour accéder aux QCMs gratuits' },
                    { type: 'no', html: 'Pas d\'accès aux modes Quiz' },
                    { type: 'no', html: 'Pas d\'accès aux vidéos de formation Khypnos' },
                    { type: 'no', html: 'Pas d\'accès session « nouvelles recommandations »' },
                  ])}
                </ul>
                <a class="primary-btn" href="https://khypnos-qcm.vercel.app/" target="_blank" rel="noopener">Acheter dans l'application</a>
              </article>

              <article class="payment-card ed-offer-card">
                <div class="ed-offer-head">
                  <h3>Formation annales<br>Quiz infinis</h3>
                  <div class="payment-price">190€ TTC</div>
                </div>
                <ul class="payment-features ed-offer-features">
                  ${renderFeatureItems2027([
                    { type: 'ok', html: 'Quiz fondamentaux, Quiz RFE SFAR et révision par domaine' },
                    { type: 'ok', html: 'Corrections détaillées en autonomie' },
                    { type: 'ok', html: 'Accès pour 31 jours à compter de l\'achat' },
                    { type: 'no', html: 'Autonomie : pas de questions à l\'équipe pédagogique pour cette formule' },
                    { type: 'no', html: 'Pas d\'accès aux vidéos de formation Khypnos' },
                    { type: 'no', html: 'Pas d\'accès session « nouvelles recommandations »' },
                  ])}
                </ul>
                <a class="primary-btn" href="https://khypnos-qcm.vercel.app/" target="_blank" rel="noopener">Acheter dans l'application</a>
              </article>

              <article class="payment-card ed-offer-card offer-card offer--full is-recommended">
                <div class="payment-badge">${ED_ICONS.star} Recommandé</div>
                <div class="ed-offer-head">
                  <h3>Formation complète<br>Voie Interne</h3>
                  <div class="payment-price">900€ TTC</div>
                </div>
                <ul class="payment-features ed-offer-features">
                  ${renderFeatureItems2027([
                    { type: 'ok', html: '<strong>Formation la plus complète</strong>' },
                    { type: 'ok', html: 'Tous les lots de QCMs' },
                    { type: 'ok', html: 'Accès au mode Quiz aléatoire infini' },
                    { type: 'ok', html: 'Accès au Quiz Recommandations SFAR' },
                    { type: 'ok', html: '2 Concours blancs inclus' },
                    { type: 'ok', html: '4 Séances de correction en visioconférence' },
                    { type: 'ok', html: 'Session « nouvelles recommandations » post SFAR : Hot topics' },
                    { type: 'ok', html: 'Réponse dans les 48 heures à toutes questions à l\'équipe pédagogique Khypnos' },
                    { type: 'ok', html: 'Groupe WhatsApp avec les formateurs Khypnos' },
                    { type: 'ok', html: 'Accès immédiat aux <a href="https://khypnos.fr/videotheque_free.html" target="_blank" rel="noopener">vidéos de formation Khypnos</a> : 30h de cours couvrant tout le programme' },
                  ])}
                </ul>
                <a class="primary-btn" href="https://khypnos-qcm.vercel.app/" target="_blank" rel="noopener">Acheter dans l'application</a>
              </article>
            </div>
          </section>
        </div>

                <div class="ed-action-card">
            <div class="ed-action-card__body">
                <h3 class="ed-action-card__title">Une question sur la formule à choisir ?</h3>
                <p class="ed-action-card__text">Contactez-nous directement — nous vous répondons rapidement.</p>
            </div>
            <a href="mailto:contact@khypnos.fr" class="ed-action-card__cta">contact@khypnos.fr</a>
        </div>

      </div>
    </div>
  `;
}

function initOffersToggle() {
  const toggle = document.querySelector('.offers-toggle');
  if (!toggle) return;

  const thumb = toggle.querySelector('.offers-toggle__thumb');
  const tabExterne = document.getElementById('offers-tab-externe');
  const tabInterne = document.getElementById('offers-tab-interne');
  const tabs = [tabExterne, tabInterne];

  const panelExterne = document.getElementById('offers-panel-externe');
  const panelInterne = document.getElementById('offers-panel-interne');
  const panels = [panelExterne, panelInterne];

  function measureAndMove(idx) {
    const firstRect = tabs[0].getBoundingClientRect();
    const targetRect = tabs[idx].getBoundingClientRect();
    thumb.style.transform = `translateX(${targetRect.left - firstRect.left}px)`;
    thumb.style.width = `${targetRect.width}px`;
  }

  function activate(idx) {
    tabs.forEach((t, i) => {
      const active = i === idx;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', String(active));
      t.setAttribute('tabindex', active ? '0' : '-1');
    });

    panels.forEach((p, i) => {
      if (!p) return;
      const isHidden = i !== idx;
      p.hidden = isHidden;
      if (isHidden) resetOfferVideo2027(p);
    });
    requestAnimationFrame(() => measureAndMove(idx));
  }

  panels.forEach((panel) => {
    panel?.addEventListener('click', (event) => {
      const poster = event.target.closest('.vg-poster-btn');
      if (!poster) return;

      const player = poster.closest('.offer-intro-player');
      const wrapper = poster.closest('.vg-iframe-wrapper');
      const youtubeId = player?.dataset.youtubeId;
      if (!wrapper || !youtubeId || youtubeId.startsWith('ID_YOUTUBE_')) return;

      const iframe = document.createElement('iframe');
      iframe.src = `https://www.youtube.com/embed/${encodeURIComponent(youtubeId)}?autoplay=1&rel=0&modestbranding=1`;
      iframe.title = player.dataset.title || 'Présentation vidéo';
      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
      iframe.allowFullscreen = true;

      wrapper.replaceChildren(iframe);
    });
  });

  tabExterne.addEventListener('click', () => activate(0));
  tabInterne.addEventListener('click', () => activate(1));

  activate(0);

  window.addEventListener('resize', () => {
    const idx = tabExterne.classList.contains('is-active') ? 0 : 1;
    requestAnimationFrame(() => measureAndMove(idx));
  });
}

function initFloatingOffersToggle() {
  const section = document.getElementById('khypnos-offers-2027');
  const toggle = section?.querySelector('.offers-toggle');

  if (!section || !toggle) return;

  const thumb = toggle.querySelector('.offers-toggle__thumb');
  const tabs = [...toggle.querySelectorAll('[role="tab"]')];

  const anchor = document.createElement('div');
  anchor.className = 'offers-toggle-anchor';
  toggle.before(anchor);

  let frameRequested = false;

  function refreshThumb() {
    const firstTab = tabs[0];
    const activeTab = toggle.querySelector('[role="tab"].is-active');

    if (!firstTab || !activeTab || !thumb) return;

    const firstRect = firstTab.getBoundingClientRect();
    const activeRect = activeTab.getBoundingClientRect();

    thumb.style.transform = `translateX(${activeRect.left - firstRect.left}px)`;
    thumb.style.width = `${activeRect.width}px`;
  }

  function updateFloatingToggle() {
    frameRequested = false;

    const gap = 12;
    const toggleHeight = toggle.offsetHeight;
    const anchorRect = anchor.getBoundingClientRect();
    const sectionRect = section.getBoundingClientRect();

    const navbar =
      document.querySelector('.kh-nav__bar') ||
      document.querySelector('.kh-nav') ||
      document.querySelector('.overlay-nav');
    const navbarRect = navbar ? navbar.getBoundingClientRect() : null;
    const navbarBottom = navbarRect && navbarRect.height > 0 ? navbarRect.bottom : 0;
    const floatingTop = Math.max(navbarBottom + 8, 8);

    document.documentElement.style.setProperty('--offers-toggle-top', `${floatingTop}px`);

    const hasReachedTop = anchorRect.top <= floatingTop;
    const sectionIsStillVisible = sectionRect.bottom > floatingTop + toggleHeight + gap;
    const shouldFloat = hasReachedTop && sectionIsStillVisible;
    const hasChanged = toggle.classList.contains('is-floating') !== shouldFloat;

    toggle.classList.toggle('is-floating', shouldFloat);
    anchor.style.height = shouldFloat ? `${toggleHeight + 20}px` : '0px';

    if (hasChanged) {
      requestAnimationFrame(refreshThumb);
    }
  }

  function requestUpdate() {
    if (frameRequested) return;
    frameRequested = true;
    requestAnimationFrame(updateFloatingToggle);
  }

  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', () => {
    requestUpdate();
    requestAnimationFrame(refreshThumb);
  });

  updateFloatingToggle();
}

document.addEventListener('DOMContentLoaded', () => {
  const container = document.getElementById('khypnos-offers-2027');
  if (!container) return;

  container.innerHTML = renderKhypnosOffers2027();

  initOffersToggle();
  initFloatingOffersToggle();
});