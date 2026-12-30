const OFFER_VIDEOS_2027_ENABLED = false; // passe à false pour couper les 2 vidéos d'un coup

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

function isValidYoutubeId2027(youtubeId) {
  const id = String(youtubeId || '').trim();
  return Boolean(id) && !id.startsWith('ID_YOUTUBE_');
}

function renderOfferIntroVideo2027(video) {
  if (!video || video.enabled === false || !isValidYoutubeId2027(video.youtubeId)) {
    return '';
  }
  const youtubeId = String(video.youtubeId).trim();
  const thumb = `https://img.youtube.com/vi/${encodeURIComponent(youtubeId)}/hqdefault.jpg`;

  return `
    <div class="vg-player offer-intro-player" data-youtube-id="${youtubeId}" data-title="${video.title}" data-subtitle="${video.subtitle}">
      <div class="vg-player-header">
        <span class="vg-player-label">▶ Présentation</span>
        <h3 class="vg-player-title">${video.title}</h3>
        <p class="vg-player-sub">${video.subtitle}</p>
      </div>
      <div class="vg-iframe-wrapper">
        <button type="button" class="vg-poster-btn" aria-label="Lire : ${video.title}">
          <img src="${thumb}" alt="${video.title}" loading="lazy">
          <span class="vg-poster-play">▶ Voir la présentation</span>
        </button>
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
  const thumb = `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg`;

  wrapper.innerHTML = `
    <button type="button" class="vg-poster-btn" aria-label="Lire : ${title}">
      <img src="${thumb}" alt="${title}" loading="lazy">
      <span class="vg-poster-play">▶ Voir la présentation</span>
    </button>
  `;
}

function renderKhypnosOffers2027() {
  return `
    <h2 class="section-title">Formations 2027</h2>

    <!-- Toggle Voie (placé ici, sous "Formations 2027") -->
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

      <!-- ===================== -->
      <!-- VOIE EXTERNE  -->
      <!-- ===================== -->
      <div id="offers-panel-externe" role="tabpanel" aria-labelledby="offers-tab-externe">
        ${renderOfferIntroVideo2027(OFFER_VIDEOS_2027.externe)}

        <div class="column">
          <h3>Offre de Formation 2027</h3>
          <ul class="feature-list">
            <li><span class="emoji">📅</span>Inscriptions de Janvier 2027 à Aout 2027</li>
            <li>
              <span class="emoji">📝</span>
              <a href="/medecin/demande_concours.html" class="souschap" rel="noopener noreferrer">
                Concours Blanc Khypnos
              </a> au sein d'une formule ou en stand-alone
            </li>
            <li><span class="emoji">💻</span>Formation en <strong>distanciel</strong></li>
            <li>Formation premium : Enseignements <strong>en soirée</strong></li>
            <li><span class="emoji">📆</span>Période : Aout - Octobre 2027</li>
            <li><span class="emoji">💳</span>Paiement en <strong>4 mensualités</strong> disponible</li>
            <li><span class="emoji">🟢</span><strong>Remboursement</strong> des "Formations" <strong>dans les 30 premiers jours</strong> si non adapté à tes besoins</li>
          </ul>
        </div>

        <h2 class="section-title">Tarifs Voie Externe 2027</h2>
        <p style="margin-top:-10px; margin-bottom:20px; text-align: justify;">
          Les tarifs sont indiqués en TTC. Certaines formules sont proposées à la fois en paiement intégral et en 4 mensualités (sans frais).
        </p>

        <section class="offers">
          <div class="payment-options">

            <!-- Concours blanc voie externe -->
            <article class="payment-card">
              <h3>Concours blanc<br>Voie Externe</h3>
              <div class="payment-price">120€ TTC</div>
              <ul class="payment-features">
                <li><span style="color: #28a745">✓</span> <strong>Prochaine session : automne 2027</strong> (EVCF/EVCP)</li>
                <li><span style="color: #28a745">✓</span> <strong>Format rédactionnel</strong> (EVCF/EVCP)</li>
                <li><span style="color: #28a745">✓</span> Correction en session interactive</li>
                <li><span style="color: #28a745">✓</span> Conseils méthodologiques</li>
                <li><span style="color: #dc3545">✗</span> Pas d'accès aux annales corrigées</li>
                <li><span style="color: #dc3545">✗</span> Pas d'accès aux vidéos de formation</li>
                <li><span style="color: #dc3545">✗</span> Pas d'accès session "nouvelles recommandations"</li>
              </ul>
              <a class="primary-btn" href="https://buy.stripe.com/dRm00kb1P4Ov18c0oi4c80t" target="_blank">S’inscrire</a>
            </article>

            <!-- Annales VE -->
            <article class="payment-card">
              <div class="payment-badge">⭐ Recommandé</div>
              <h3>Formation annales<br>Voie Externe</h3>
              <div class="payment-price">900€ TTC</div>
              <ul class="payment-features">
                <li><span style="color: #28a745">✓</span> Accès à toutes les annales officielles des EVC corrigées par Khypnos</li>
                <li><span style="color: #28a745">✓</span> Accès au nouveau mode 2027 "Entrainement par domaine"</li>
                <li><span style="color: #28a745">✓</span> Accès immédiat aux <a href="https://khypnos.fr/videotheque_free.html" target="_blank">vidéos de formation Khypnos</a> : 30h de cours couvrant tout le programme</li>
                <li><span style="color: #28a745">✓</span> Session "nouvelles recommandations" post SFAR : Hot topics</li>
                <li><span style="color: #28a745">✓</span> Session "nouvelles recommandations" post SFAR : Hot topics</li>
                <li><span style="color: #dc3545">✗</span> Pas d'accès aux visioconférences de formation</li>
                <li><span style="color: #dc3545">✗</span> Pas d'accès au concours blanc</li>
                <li><span style="color: #dab61a">✓</span> Accès aux formateurs Khypnos par mail</li>
              </ul>
              <a class="primary-btn" href="https://buy.stripe.com/fZu00kgm91Cj4ko8UO4c80q" target="_blank">S’inscrire</a>
            </article>

            <!-- Complète VE -->
            <article class="payment-card offer-card offer--full">
              <!-- <div class="payment-badge">⚠️ Complet</div> -->
              <h3>Formation premium<br>Voie Externe</h3>
              <div class="payment-price">2800€ TTC</div>
              <ul class="payment-features">
                <li><strong>Formation la plus complète</strong></li>
                <li><span style="color: #28a745">✓</span> 9 sessions de 2h de formation en direct (rappels physio, méthodologie, points clés, corrections d'annales)</li>
                <li><span style="color: #28a745">✓</span> Accès à toutes les annales officielles des EVC corrigées par Khypnos</li>
                <li><span style="color: #28a745">✓</span> Accès au nouveau mode 2027 "Entrainement par domaine"</li>
                <li><span style="color: #28a745">✓</span> Accès immédiat aux <a href="https://khypnos.fr/videotheque_free.html" target="_blank">vidéos de formation Khypnos</a> : 30h de cours couvrant tout le programme</li>
                <li><span style="color: #28a745">✓</span> Session "nouvelles recommandations" post SFAR : Hot topics</li>
                <li><span style="color: #28a745">✓</span> Un concours blancs inclus + les annales de concours Blanc Khypnos</li>
                <li><span style="color: #28a745">✓</span> Groupe Whatsapp avec les formateurs Khypnos</li>
                <li><span style="color: #28a745">✓</span> Accès aux QCMs Khypnos voie interne - une autre façon de réviser</li>
                <li><span style="color: #28a745">✓</span> 10 places ouvertes</li>
              </ul>
              <a class="primary-btn" href="https://buy.stripe.com/fZufZi3zncgX4ko7QK4c80s" target="_blank">S’inscrire</a>
            </article>

          </div>
        </section>

      </div>

      <!-- ===================== -->
      <!-- VOIE INTERNE  -->
      <!-- ===================== -->
      <div id="offers-panel-interne" role="tabpanel" aria-labelledby="offers-tab-interne" hidden>
        ${renderOfferIntroVideo2027(OFFER_VIDEOS_2027.interne)}

        <div class="column">
          <h3>Offre de Formation 2027</h3>
          <ul class="feature-list">
            <li><span class="emoji">📅</span>Inscriptions de Janvier 2027 à Août 2027</li>
            <li>
              <span class="emoji">📝</span>
              <a href="/medecin/demande_concours.html" class="souschap" rel="noopener noreferrer">
                Concours Blanc Khypnos
              </a> au sein d'une formule ou en stand-alone
            </li>
            <li><span class="emoji">💻</span>Formation en <strong>distanciel</strong></li>
            <li>Formation complète : Enseignements intensifs sur 4 à 6 semaines les <strong>Mercredi soir</strong> et <strong>Samedi après-midi</strong></li>
            <li><span class="emoji">📆</span>Période : Septembre - Octobre 2027</li>
            <li><span class="emoji">💳</span>Paiement en <strong>4 mensualités</strong> disponible sur demande</li>
            <li><span class="emoji">🟢</span><strong>Remboursement</strong> des "Formations" <strong>dans les 30 premiers jours</strong> si non adapté à tes besoins</li>
          </ul>
        </div>

        <h2 class="section-title">Tarifs Voie Interne 2027</h2>
        <p style="margin-top:-10px; margin-bottom:20px; text-align: justify;">
          Les tarifs sont indiqués en TTC. Les formules sont directement proposé à l'achat dans l'application QCM Khypnos.
        </p>

        <section class="offers">
          <div class="payment-options">

            <!-- Concours blanc voie interne -->
            <article class="payment-card">
              <h3>Concours blanc<br>Voie Interne</h3>
              <div class="payment-price">120€ TTC</div>
              <ul class="payment-features">
                <li><span style="color: #28a745">✓</span> <strong>Format QCM</strong></li>
                <li><span style="color: #28a745">✓</span> <strong>Physiologie</strong> et <strong>Pharmacologie</strong></li>
                <li><span style="color: #28a745">✓</span> Correction en session interactive</li>
                <li><span style="color: #28a745">✓</span> Conseils méthodologiques QCMs</li>
                <li><span style="color: #28a745">✓</span> Créer un compte gratuitement pour accéder aux QCMs gratuits</li>
                <li><span style="color: #dc3545">✗</span> Pas d'accès aux modes Quiz</li>
                <li><span style="color: #dc3545">✗</span> Pas d'accès aux vidéos de formation Khypnos</li>
                <li><span style="color: #dc3545">✗</span> Pas d'accès session "nouvelles recommandations"</li>
              </ul>
              <a class="primary-btn" href="https://khypnos-qcm.vercel.app/" target="_blank">Acheter dans l'application</a>
            </article>

            <!-- Quiz voie interne -->
            <article class="payment-card">
              <h3>Formation annales<br>Quiz infinis</h3>
              <div class="payment-price">190€ TTC</div>
              <ul class="payment-features">
                <li><span style="color: #28a745">✓</span> Quiz fondamentaux, Quiz RFE SFAR et révision par domaine</li>
                <li><span style="color: #28a745">✓</span> Corrections détaillées en autonomie</li>
                <li><span style="color: #28a745">✓</span> Accès pour 31 jours à compter de l'achat</li>
                <li><span style="color: #dc3545">✗</span> Autonomie : pas de questions à l'équipe pédagogique pour cette formule</li>
                <li><span style="color: #dc3545">✗</span> Pas d'accès aux vidéos de formation Khypnos</li>
                <li><span style="color: #dc3545">✗</span> Pas d'accès session "nouvelles recommandations"</li>
              </ul>
              <a class="primary-btn" href="https://khypnos-qcm.vercel.app/" target="_blank">Acheter dans l'application</a>
            </article>

            <!-- Complète voie interne -->
            <article class="payment-card offer-card offer--full">
              <div class="payment-badge">⭐ Recommandé</div>
              <h3>Formation complète<br>Voie Interne</h3>
              <div class="payment-price">900€ TTC</div>
              <ul class="payment-features">
                <li><strong>Formation la plus complète</strong></li>
                <li><span style="color: #28a745">✓</span> Tous les lots de QCMs</li>
                <li><span style="color: #28a745">✓</span> Accès au mode Quiz aléatoire infini</li>
                <li><span style="color: #28a745">✓</span> Accès au Quiz Recommandations SFAR</li>
                <li><span style="color: #28a745">✓</span> 2 Concours blancs inclus</li>
                <li><span style="color: #28a745">✓</span> 4 Séances de correction en visioconférence</li>
                <li><span style="color: #28a745">✓</span> Session "nouvelles recommandations" post SFAR : Hot topics</li>
                <li><span style="color: #28a745">✓</span> Réponse dans les 48 heures à toutes questions à l'équipe pédagogique Khypnos</li>
                <li><span style="color: #28a745">✓</span> Groupe Whatsapp avec les formateurs Khypnos</li>
                <li><span style="color: #28a745">✓</span> Accès immédiat aux <a href="https://khypnos.fr/videotheque_free.html" target="_blank">vidéos de formation Khypnos</a> : 30h de cours couvrant tout le programme</li>
              </ul>
              <a class="primary-btn" href="https://khypnos-qcm.vercel.app/" target="_blank">Acheter dans l'application</a>
            </article>
          </div>
        </section>
      </div>

      <p style="text-align: center; margin: 20px;">Une question sur la formule à choisir ?</p>

      <div class="back-link" style="margin-top: 30px;">
        <a href="mailto:contact@khypnos.fr">Contactez-nous</a>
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

    thumb.style.transform =
      `translateX(${activeRect.left - firstRect.left}px)`;

    thumb.style.width = `${activeRect.width}px`;
  }

  function updateFloatingToggle() {
    frameRequested = false;

    const gap = 12;
    const toggleHeight = toggle.offsetHeight;
    const anchorRect = anchor.getBoundingClientRect();
    const sectionRect = section.getBoundingClientRect();

    const navbar = document.querySelector('.overlay-nav');

    const navbarBottom = navbar
      ? navbar.getBoundingClientRect().bottom
      : 0;

    const floatingTop = navbarBottom + 8;

    document.documentElement.style.setProperty(
      '--offers-toggle-top',
      `${floatingTop}px`
    );

    const hasReachedTop =
      anchorRect.top <= floatingTop;

    const sectionIsStillVisible =
      sectionRect.bottom > floatingTop + toggleHeight + gap;

    const shouldFloat =
      hasReachedTop && sectionIsStillVisible;

    const hasChanged =
      toggle.classList.contains('is-floating') !== shouldFloat;

    toggle.classList.toggle('is-floating', shouldFloat);

    anchor.style.height = shouldFloat
      ? `${toggleHeight + 20}px`
      : '0px';

    if (hasChanged) {
      requestAnimationFrame(refreshThumb);
    }
  }

  function requestUpdate() {
    if (frameRequested) return;

    frameRequested = true;
    requestAnimationFrame(updateFloatingToggle);
  }

  window.addEventListener('scroll', requestUpdate, {
    passive: true
  });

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