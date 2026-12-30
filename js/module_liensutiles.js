const ED_LINK_ICONS = {
  guide: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
  mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 6-10 7L2 6"/></svg>',
  form: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>',
};

function renderLiensUtiles() {
  const items = [
    {
      num: '01',
      icon: 'guide',
      href: '/medecin/guide_evc.html',
      title: 'Guide de réussite Khypnos',
      desc: 'Méthodologie, calendrier et conseils pratiques pour les EVC',
      tag: 'Gratuit',
    },
    {
      num: '02',
      icon: 'mail',
      href: '/medecin/demande_programme.html',
      title: 'Recevoir le programme',
      desc: 'Détail des modules et plannings',
      tag: 'Informations',
    },
    {
      num: '03',
      icon: 'form',
      href: '/medecin/demande_inscription.html',
      title: "Formulaire d'inscription",
      desc: 'Déposer une demande ou vérifier votre éligibilité',
      tag: 'Candidature',
    },
  ];

  const rowsHtml = items
    .map(
      (item) => `
        <a class="ed-row" href="${item.href}" rel="noopener noreferrer">
          <span class="ed-num">${item.num}</span>
          <span class="ed-icon" aria-hidden="true">${ED_LINK_ICONS[item.icon]}</span>
          <div class="ed-row__body">
            <h3 class="ed-row__title">${item.title}</h3>
            <p class="ed-row__desc">${item.desc}</p>
          </div>
          <span class="ed-pill">${item.tag}</span>
          <span class="ed-arrow" aria-hidden="true">${ED_LINK_ICONS.arrow}</span>
        </a>
      `
    )
    .join('');

  return `
    <span class="ed-kicker">Accès rapides</span>
    <h2 class="section-title">Liens utiles</h2>

    <div class="ed-useful-shell">
      <nav class="ed-index" aria-label="Liens utiles">
        ${rowsHtml}
      </nav>

      <div class="ed-useful-cta">
        <div class="back-link">
          <a href="/medecin/annales/achat_corrections.html">Acheter les corrigés d'annales</a>
        </div>
      </div>
    </div>
  `;
}

document.addEventListener('DOMContentLoaded', () => {
  const container = document.getElementById('LiensUtiles');
  if (container) {
    container.innerHTML = renderLiensUtiles();
  }
});