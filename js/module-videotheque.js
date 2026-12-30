// ─── Module Vidéothèque YouTube ──────────────────────────────────────────────

(function () {
  const videos = [
    { youtubeId: "1O7ump5G0kI", title: "Résumé des Recommandations SFAR/HAS Sepsis 2025", sub: "Recommandations • 16 min" },
    { youtubeId: "HaJ5hthx1XI", title: "Les courbes pression-volume : les comprendre facilement", sub: "Physiologie • 10 min" },
    { youtubeId: "9C9vGZJF2UI", title: "Douleur : Allodynie / Hyperalgésie", sub: "Douleur • 9 min" },
    { youtubeId: "AEVfOCNk4Zw", title: "Résumé des Recommandations SFAR sur l'allergie (HSI) 2025 au bloc", sub: "Recommandations • 16 min" },
  ];

  function buildEmbedUrl(youtubeId, autoplay) {
    const params = new URLSearchParams({
      rel: "0",
      modestbranding: "1",
    });
    if (autoplay) params.set("autoplay", "1");
    return `https://www.youtube.com/embed/${encodeURIComponent(youtubeId)}?${params.toString()}`;
  }

  document.addEventListener("DOMContentLoaded", function () {
    const tabs    = Array.from(document.querySelectorAll(".vg-tab"));
    const iframe  = document.getElementById("vg-iframe");
    const titleEl = document.getElementById("vg-current-title");
    const subEl   = document.getElementById("vg-current-sub");

    if (!tabs.length || !iframe || !videos.length) return;

    // Évite qu'un ancien width/height HTML ne bride le CSS responsive
    iframe.removeAttribute("width");
    iframe.removeAttribute("height");

    function activateTab(index) {
      const safeIndex = Math.max(0, Math.min(index, videos.length - 1));
      const video = videos[safeIndex];

      tabs.forEach(function (t, idx) {
        const isActive = idx === safeIndex;
        t.classList.toggle("active", isActive);
        t.setAttribute("aria-selected", String(isActive));
      });

      if (titleEl) titleEl.textContent = video.title;
      if (subEl)   subEl.textContent   = video.sub;
      iframe.title = video.title;
      return video;
    }

    // Initialisation au chargement (sans autoplay)
    const firstVideo = activateTab(0);
    iframe.src = buildEmbedUrl(firstVideo.youtubeId, false);

    tabs.forEach(function (tab, i) {
      const video = videos[i];
      if (!video) return;

      const img   = tab.querySelector(".vg-thumb");
      const title = tab.querySelector(".vg-tab-title");
      const sub   = tab.querySelector(".vg-tab-sub");

      if (img) {
        img.src = `https://img.youtube.com/vi/${encodeURIComponent(video.youtubeId)}/mqdefault.jpg`;
        img.alt = video.title;
      }
      if (title) title.textContent = video.title;
      if (sub)   sub.textContent   = video.sub;

      tab.addEventListener("click", function () {
        const selected = activateTab(i);
        iframe.src = buildEmbedUrl(selected.youtubeId, true);
      });
    });
  });
})();