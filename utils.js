// utils.js — Funções utilitárias reutilizáveis

const Utils = (() => {
  // Divide o texto em [prefix, highlight] respeitando reverseHighlight
  function splitText(text, position, reverse) {
    const pos = Math.max(0, Math.min(position, text.length));
    const a   = text.slice(0, pos);
    const b   = text.slice(pos);
    return reverse ? [b, a] : [a, b];
  }

  // Converte hex + opacidade em rgba
  function hexToRgba(hex, alpha = 1) {
    const clean = hex.replace('#', '');
    const full  = clean.length === 3
      ? clean.split('').map(c => c + c).join('')
      : clean;
    const r = parseInt(full.slice(0, 2), 16);
    const g = parseInt(full.slice(2, 4), 16);
    const b = parseInt(full.slice(4, 6), 16);
    return `rgba(${r},${g},${b},${alpha})`;
  }

  // Gera o CSS de box-shadow a partir da configuração
  function buildShadow(cfg) {
    if (!cfg.shadowEnabled) return 'none';
    return `${cfg.shadowOffsetX}px ${cfg.shadowOffsetY}px ${cfg.shadowBlur}px ${hexToRgba(cfg.shadowColor, cfg.shadowOpacity)}`;
  }

  // Gera o CSS da fonte com Google Fonts se necessário
  function ensureFont(family) {
    const systemFonts = ['Segoe UI'];
    // Resolve aliases (ex: 'Montserrat ExtraBold' → 'Montserrat')
    const alias      = typeof FONT_ALIASES !== 'undefined' ? FONT_ALIASES[family] : null;
    const realFamily = alias ? alias.family : family;

    if (systemFonts.includes(realFamily)) return;

    const linkId = `ytlc-font-${realFamily.replace(/\s/g, '-')}`;
    if (document.getElementById(linkId)) return;

    const link  = document.createElement('link');
    link.id     = linkId;
    link.rel    = 'stylesheet';
    link.href   = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(realFamily)}:wght@100;200;300;400;500;600;700;800;900&display=swap`;
    document.head.appendChild(link);
  }

  // Busca o nó de link do logo do YouTube (para preservar href e evento de clique)
  function findLogoLink() {
    for (const sel of YT_SELECTORS.logoLink.split(',')) {
      const el = document.querySelector(sel.trim());
      if (el) return el;
    }
    return null;
  }

  // Injeta ou atualiza um elemento <style> no document.head
  function upsertStyle(id, css) {
    let el = document.getElementById(id);
    if (!el) {
      el = document.createElement('style');
      el.id = id;
      document.head.appendChild(el);
    }
    el.textContent = css;
  }

  // Throttle simples
  function throttle(fn, ms) {
    let last = 0;
    return (...args) => {
      const now = Date.now();
      if (now - last >= ms) { last = now; fn(...args); }
    };
  }

  return { splitText, hexToRgba, buildShadow, ensureFont, findLogoLink, upsertStyle, throttle };
})();
