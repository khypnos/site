import { loadingFeedback } from '/js/ui-feedback-v2.js?v=private-2cdea7db7f164af2';
import * as pdfjsLib from 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.0.379/pdf.min.mjs';

pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.0.379/pdf.worker.min.mjs';

// Shared presentation and deterrents; authorization remains on the server.
export function createAnnalesPdfViewer({ modal, titleEl, wrap, closeButton, setOpen, protectPage = false }) {
  let version = 0;
  let task = null;
  let focusReturn = null;

  function close(restoreFocus = true) {
    version++;
    const previousTask = task;
    task = null;
    if (previousTask) Promise.resolve(previousTask.destroy()).catch(() => {});
    wrap.setAttribute('aria-busy', 'false');
    setOpen(false);
    wrap.replaceChildren();
    if (restoreFocus) focusReturn?.focus();
  }

  async function open({ resolve, source, email }) {
    close(false);
    const current = ++version;
    focusReturn = source ?? document.activeElement;
    titleEl.textContent = 'Chargement du PDF…';
    const stopLoading = loadingFeedback(wrap, {
      title: 'Ouverture du PDF…', hint: 'Téléchargement et préparation du document.'
    });
    setOpen(true);
    closeButton.focus();
    try {
      const { url, title, targetPage = 1, targetYRatio = 0 } = await resolve();
      if (current !== version) return;
      titleEl.textContent = title;
      task = pdfjsLib.getDocument({ url, withCredentials: false });
      const pdf = await task.promise;
      if (current !== version) return;
      const loadingCard = wrap.querySelector('.ux-loading');
      const requested = Number(targetPage);
      const pageTarget = Number.isInteger(requested) ? Math.min(Math.max(1, requested), pdf.numPages) : 1;
      const numericRatio = Number(targetYRatio);
      const ratio = Number.isFinite(numericRatio) ? Math.max(0, Math.min(1, numericRatio)) : 0;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const available = Math.max(120, Math.min(wrap.clientWidth - 40, window.innerWidth - 48));
      let targetBox = null;
      for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
        if (current !== version) return;
        const page = await pdf.getPage(pageNum);
        if (current !== version) return;
        const base = page.getViewport({ scale: 1 });
        const cssScale = Math.min(available / base.width, 2);
        const viewport = page.getViewport({ scale: cssScale * dpr });
        const box = document.createElement('div');
        box.className = 'pdf-canvas-container';
        box.dataset.pageNum = String(pageNum);
        box.style.width = `${Math.floor(base.width * cssScale)}px`;
        const canvas = document.createElement('canvas');
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        canvas.style.width = '100%';
        canvas.style.height = 'auto';
        box.append(canvas);
        const watermark = document.createElement('div');
        watermark.className = 'pdf-watermark';
        const text = document.createElement('div');
        text.className = 'pdf-watermark-text';
        for (let i = 0; i < 15; i++) {
          text.append(document.createTextNode(`${email || 'Étudiant'} • Document strictement personnel • Khypnos`), document.createElement('br'));
        }
        watermark.append(text);
        box.append(watermark);
        wrap.append(box);
        await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
        if (current !== version) return;
        page.cleanup?.();
        if (pageNum === 1) loadingCard?.remove();
        if (pageNum === pageTarget) targetBox = box;
      }
      // Wait for all page boxes: otherwise the browser can clamp the scroll
      // before the pages following the target have increased the scroll height.
      if (targetBox && (pageTarget !== 1 || ratio > 0)) {
        const top = targetBox.getBoundingClientRect().top - wrap.getBoundingClientRect().top + wrap.scrollTop;
        wrap.scrollTo({ top: Math.max(0, top + Math.round(ratio * targetBox.offsetHeight)), behavior: 'auto' });
      }
    } catch {
      if (current === version) {
        wrap.innerHTML = '<div class="v2-error" role="alert">Impossible d’afficher ce PDF. Ferme le viewer puis réessaie.</div>';
      }
    } finally {
      if (current === version) stopLoading();
    }
  }

  closeButton.addEventListener('click', () => close());
  document.addEventListener('contextmenu', event => {
    if (protectPage || modal.classList.contains('active')) event.preventDefault();
  });
  document.addEventListener('keydown', event => {
    const open = modal.classList.contains('active');
    if (open && event.key === 'Escape') {
      event.preventDefault();
      event.stopImmediatePropagation();
      close();
      return;
    }
    if ((protectPage || open) && (event.ctrlKey || event.metaKey) && ['p', 's'].includes(event.key.toLowerCase())) {
      event.preventDefault();
      alert('Fonction désactivée sur cet espace.');
    }
  });
  return { open, close };
}
