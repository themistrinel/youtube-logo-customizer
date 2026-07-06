// popup.js — Lógica do painel: binding de controles, preview em tempo real, persistência

(() => {
  'use strict';

  // ─── Estado ───────────────────────────────────────────────────────────────
  let config        = null;
  let activeTheme   = 'dark'; // 'dark' | 'light' — qual aba de cores está ativa

  // ─── Controles NÃO relacionados a cores (flat no config) ─────────────────
  const CONTROLS = [
    ['cfg-logoText',           'logoText',          'text'],
    ['cfg-highlightPos',       'highlightPosition', 'number'],
    ['cfg-reverseHighlight',   'reverseHighlight',  'checkbox'],
    ['cfg-colorScheme',        'colorScheme',       'scheme'],   // tratado separadamente
    ['cfg-fontFamily',         'fontFamily',        'select'],
    ['cfg-fontSize',           'fontSize',          'range'],
    ['cfg-fontWeight',         'fontWeight',        'range'],
    ['cfg-letterSpacing',      'letterSpacing',     'range'],
    ['cfg-lineHeight',         'lineHeight',        'range'],
    ['cfg-borderRadius',       'borderRadius',      'range'],
    ['cfg-paddingH',           'paddingH',          'range'],
    ['cfg-paddingV',           'paddingV',          'range'],
    ['cfg-prefixHighlightGap', 'prefixHighlightGap','range'],
    ['cfg-shadowEnabled',      'shadowEnabled',     'checkbox'],
    ['cfg-shadowBlur',         'shadowBlur',        'range'],
    ['cfg-shadowOffsetX',      'shadowOffsetX',     'range'],
    ['cfg-shadowOffsetY',      'shadowOffsetY',     'range'],
    ['cfg-shadowColor',        'shadowColor',       'color'],
    ['cfg-shadowOpacity',      'shadowOpacity',     'range'],
    ['cfg-hoverScale',         'hoverScale',        'range'],
    ['cfg-hoverOpacity',       'hoverOpacity',      'range'],
    ['cfg-hoverColor',         'hoverColor',        'color'],
    ['cfg-hoverDuration',      'hoverDuration',     'range'],
    ['cfg-playerRadius',       'playerRadius',      'range'],
    ['cfg-playerExpandRatio',  'playerExpandRatio', 'range'],
  ];

  // Controles de cor — lidos/escritos em cfg.colorsDark ou cfg.colorsLight
  const COLOR_CONTROLS = [
    ['cfg-prefixColor',           'prefixColor',           'color'],
    ['cfg-highlightTextColor',    'highlightTextColor',    'color'],
    ['cfg-highlightBgColor',      'highlightBgColor',      'color'],
    ['cfg-highlightBorderColor',  'highlightBorderColor',  'color'],
    ['cfg-highlightBorderEnabled','highlightBorderEnabled','checkbox'],
    ['cfg-highlightHoverColor',   'highlightHoverColor',   'color'],
    ['cfg-transparentBg',         'transparentBg',         'checkbox'],
  ];

  const SLIDER_UNITS = {
    fontSize:          'px',
    fontWeight:        '',
    letterSpacing:     'px',
    lineHeight:        '',
    borderRadius:      'px',
    paddingH:          'px',
    paddingV:          'px',
    prefixHighlightGap:'px',
    shadowBlur:        'px',
    shadowOffsetX:     'px',
    shadowOffsetY:     'px',
    shadowOpacity:     '',
    hoverScale:        'x',
    hoverOpacity:      '',
    hoverDuration:     'ms',
    playerRadius:      'px',
    playerExpandRatio: 'vw',
  };

  // ─── Utilitários DOM ──────────────────────────────────────────────────────
  const $ = (id) => document.getElementById(id);
  const hexRE = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

  // Fallback para quando o valor não é um hex válido (ex: "transparent", "")
  const FALLBACK_COLOR = '#000000';

  function readControl(el, type) {
    if (type === 'checkbox') return el.checked;
    if (type === 'range')    return parseFloat(el.value);
    if (type === 'number')   return parseInt(el.value, 10);
    // color: devolve o valor do elemento (já sanitizado pelo writeControl)
    // mas se vier vazio por algum motivo, guarda string vazia para não crashar o CSS
    return el.value;
  }

  function writeControl(el, type, value) {
    if (type === 'checkbox') {
      el.checked = !!value;
    } else if (type === 'color' || el.type === 'color') {
      // input[type="color"] só aceita #rrggbb — sanitiza antes
      el.value = hexRE.test(String(value)) ? value : FALLBACK_COLOR;
    } else {
      el.value = value ?? '';
    }
  }

  // ─── Debounce para o save (evita MAX_WRITE_OPERATIONS) ────────────────────
  let saveTimer = null;
  function debouncedSave(cfg) {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => Storage.save(cfg), 400);
  }

  // ─── Badge de valor dos sliders ───────────────────────────────────────────
  function updateBadge(key, value) {
    const badge = $(`val-${key}`);
    if (!badge) return;
    badge.textContent = `${value}${SLIDER_UNITS[key] ?? ''}`;
  }

  function updateBadgesAll(cfg) {
    for (const key of Object.keys(SLIDER_UNITS)) {
      if (cfg[key] !== undefined) updateBadge(key, cfg[key]);
    }
  }

  // ─── Aba de cores ativa ───────────────────────────────────────────────────
  function getActiveColors() {
    return activeTheme === 'dark' ? config.colorsDark : config.colorsLight;
  }

  // ─── Color pairs para sincronia color picker ↔ hex input ─────────────────
  const COLOR_PAIRS = [
    ['cfg-prefixColor',          'cfg-prefixColorHex'],
    ['cfg-highlightTextColor',   'cfg-highlightTextColorHex'],
    ['cfg-highlightBgColor',     'cfg-highlightBgColorHex'],
    ['cfg-highlightBorderColor', 'cfg-highlightBorderColorHex'],
    ['cfg-highlightHoverColor',  'cfg-highlightHoverColorHex'],
    ['cfg-shadowColor',          'cfg-shadowColorHex'],
    ['cfg-hoverColor',           'cfg-hoverColorHex'],
  ];

  // ─── Preencher painel com config ──────────────────────────────────────────
  function populateControls(cfg) {
    // Controles flat
    for (const [id, key, type] of CONTROLS) {
      const el = $(id);
      if (!el) continue;
      writeControl(el, type, cfg[key]);
      if (type === 'range') updateBadge(key, cfg[key]);
    }

    // Controles de cor — usa o tema ativo
    populateColorControls(cfg);

    // Features
    document.querySelectorAll('[data-feature]').forEach((el) => {
      el.checked = !!cfg.features[el.dataset.feature];
    });

    updateSplitPreview(cfg);
    updateConditionalUI(cfg);
    updateSchemeUI(cfg.colorScheme ?? 'auto');
  }

  function populateColorControls(cfg) {
    const clr = activeTheme === 'dark' ? cfg.colorsDark : cfg.colorsLight;
    for (const [id, key, type] of COLOR_CONTROLS) {
      const el = $(id);
      if (!el) continue;
      writeControl(el, type, clr[key]);
    }
    // Sincroniza hex inputs com o valor real do color picker (já sanitizado)
    for (const [colorId, hexId] of COLOR_PAIRS) {
      const colorEl = $(colorId);
      const hexEl   = $(hexId);
      if (colorEl && hexEl) hexEl.value = colorEl.value;
    }
    updateConditionalUI(cfg);
  }

  // ─── Coleta config atual dos controles ────────────────────────────────────
  function collectConfig() {
    const out = {
      colorsDark:  { ...config.colorsDark },
      colorsLight: { ...config.colorsLight },
      colorScheme: config.colorScheme ?? 'auto',
      features: {},
    };

    for (const [id, key, type] of CONTROLS) {
      if (type === 'scheme') continue; // tratado via bindSchemeBtns
      const el = $(id);
      if (!el) continue;
      out[key] = readControl(el, type);
    }

    // Cores do tema ativo
    const clrTarget = activeTheme === 'dark' ? out.colorsDark : out.colorsLight;
    for (const [id, key, type] of COLOR_CONTROLS) {
      const el = $(id);
      if (!el) continue;
      clrTarget[key] = readControl(el, type);
    }

    document.querySelectorAll('[data-feature]').forEach((el) => {
      out.features[el.dataset.feature] = el.checked;
    });

    return out;
  }

  // ─── Preview em tempo real ────────────────────────────────────────────────
  function updatePreview(cfg) {
    const f   = cfg.features;
    // Preview sempre mostra as cores do tema ativo no popup
    const clr = activeTheme === 'dark' ? cfg.colorsDark : cfg.colorsLight;

    const prefixEl    = $('prev-prefix');
    const highlightEl = $('prev-highlight');
    const logoEl      = $('preview-logo');
    if (!prefixEl || !highlightEl || !logoEl) return;

    const [part1, part2] = splitTextLocal(
      cfg.logoText,
      cfg.highlightPosition,
      cfg.reverseHighlight,
    );

    prefixEl.textContent    = part1;
    highlightEl.textContent = part2;

    const alias         = (typeof FONT_ALIASES !== 'undefined') ? FONT_ALIASES[cfg.fontFamily] : null;
    const realFamily    = alias ? alias.family : cfg.fontFamily;
    const resolvedWeight= alias ? alias.weight : cfg.fontWeight;
    const fontFamily    = f.customFont    ? `'${realFamily}', sans-serif` : 'inherit';
    const fontSize      = f.fontSize      ? `${cfg.fontSize}px`               : '24px';
    const fontWeight    = f.fontWeight    ? resolvedWeight                     : 400;
    const letterSpacing = f.letterSpacing ? `${cfg.letterSpacing}px`          : '0';

    logoEl.style.cssText = `
      font-family:    ${fontFamily};
      font-size:      ${fontSize};
      font-weight:    ${fontWeight};
      letter-spacing: ${letterSpacing};
      line-height:    ${cfg.lineHeight};
      gap:            ${cfg.prefixHighlightGap}px;
    `;

    prefixEl.style.color = f.customColors ? clr.prefixColor : '';

    if (f.highlight) {
      const bg     = (f.customFill && !clr.transparentBg) ? clr.highlightBgColor : 'transparent';
      const border = (f.borderRadius && clr.highlightBorderEnabled) ? clr.highlightBorderColor : 'transparent';
      const radius = f.borderRadius ? `${cfg.borderRadius}px` : '0';
      const padH   = f.padding ? cfg.paddingH : 0;
      const padV   = f.padding ? cfg.paddingV : 0;
      const shadow = f.shadow ? buildShadowLocal(cfg) : 'none';

      highlightEl.style.cssText = `
        color:            ${clr.highlightTextColor};
        background-color: ${bg};
        border-color:     ${border};
        border-radius:    ${radius};
        padding:          ${padV}px ${padH}px;
        box-shadow:       ${shadow};
        border-style:     solid;
        border-width:     1px;
      `;
    } else {
      highlightEl.style.cssText = `
        color:        ${clr.prefixColor};
        background:   transparent;
        border-color: transparent;
        border-style: solid;
        border-width: 1px;
      `;
    }

    ensureFontLocal(cfg.fontFamily);
  }

  // ─── Split preview ────────────────────────────────────────────────────────
  function updateSplitPreview(cfg) {
    const el = $('preview-split');
    if (!el) return;
    const [a, b] = splitTextLocal(cfg.logoText, cfg.highlightPosition, cfg.reverseHighlight);
    el.textContent = a && b ? `"${a}" | "${b}"` : a ? `"${a}"` : `"${b}"`;
  }

  // ─── UI condicional ───────────────────────────────────────────────────────
  function updateConditionalUI(cfg) {
    document.querySelectorAll('.shadow-controls').forEach((el) => {
      el.classList.toggle('disabled', !cfg.shadowEnabled);
    });
    document.querySelectorAll('.theater-controls').forEach((el) => {
      el.classList.toggle('disabled', !cfg.features?.roundedTheater);
    });
    document.querySelectorAll('.expand-controls').forEach((el) => {
      el.classList.toggle('disabled', !cfg.features?.expandedPlayer);
    });
    const clr = activeTheme === 'dark' ? cfg.colorsDark : cfg.colorsLight;
    document.querySelectorAll('.border-controls').forEach((el) => {
      el.classList.toggle('disabled', !clr.highlightBorderEnabled);
    });
  }

  // ─── Tabs Dark / Light ────────────────────────────────────────────────────
  function bindThemeTabs() {
    document.querySelectorAll('.theme-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        config = collectConfig();
        activeTheme = btn.dataset.theme;
        document.querySelectorAll('.theme-tab').forEach((b) => {
          b.classList.toggle('active', b === btn);
        });
        populateColorControls(config);
        updatePreview(config);
      });
    });
  }

  // ─── Scheme buttons (Auto / Dark / Light) ────────────────────────────────
  function updateSchemeUI(scheme) {
    document.querySelectorAll('.scheme-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.scheme === scheme);
    });
  }

  function bindSchemeBtns() {
    document.querySelectorAll('.scheme-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        config = collectConfig();
        config.colorScheme = btn.dataset.scheme;
        updateSchemeUI(config.colorScheme);
        debouncedSave(config);
        // Envia para o content script imediatamente (sem reload)
        chrome.tabs.query({ url: 'https://www.youtube.com/*' }, (tabs) => {
          for (const tab of tabs) {
            chrome.tabs.sendMessage(tab.id, { type: 'CONFIG_UPDATE', config }).catch(() => {});
          }
        });
      });
    });
  }

  // ─── Bindings de cor ↔ hex input ─────────────────────────────────────────
  function bindColorPairs() {
    for (const [colorId, hexId] of COLOR_PAIRS) {
      const colorEl = $(colorId);
      const hexEl   = $(hexId);
      if (!colorEl || !hexEl) continue;

      colorEl.addEventListener('input', () => {
        hexEl.value = colorEl.value;
        onAnyChange();
      });

      hexEl.addEventListener('input', () => {
        const v = hexEl.value.trim();
        if (hexRE.test(v)) {
          colorEl.value = v;
          onAnyChange();
        }
      });

      hexEl.addEventListener('blur', () => {
        if (!hexRE.test(hexEl.value.trim())) hexEl.value = colorEl.value;
      });
    }
  }

  // ─── Handler de qualquer mudança ─────────────────────────────────────────
  function onAnyChange() {
    config = collectConfig();
    updateBadgesAll(config);
    updateSplitPreview(config);
    updateConditionalUI(config);
    updatePreview(config);
    debouncedSave(config);
  }

  // ─── Bindings gerais ─────────────────────────────────────────────────────
  function bindControls() {
    for (const [id, , type] of CONTROLS) {
      const el = $(id);
      if (!el) continue;
      el.addEventListener((type === 'checkbox' || type === 'select') ? 'change' : 'input', onAnyChange);
    }

    for (const [id, , type] of COLOR_CONTROLS) {
      const el = $(id);
      if (!el) continue;
      // color pickers são tratados em bindColorPairs; checkboxes aqui
      if (type === 'checkbox') el.addEventListener('change', onAnyChange);
    }

    document.querySelectorAll('[data-feature]').forEach((el) => {
      el.addEventListener('change', onAnyChange);
    });

    bindColorPairs();
    bindThemeTabs();
    bindSchemeBtns();
  }

  // ─── Helpers locais ───────────────────────────────────────────────────────
  function splitTextLocal(text, pos, reverse) {
    const p = Math.max(0, Math.min(pos, text.length));
    const a = text.slice(0, p);
    const b = text.slice(p);
    return reverse ? [b, a] : [a, b];
  }

  function buildShadowLocal(cfg) {
    if (!cfg.shadowEnabled) return 'none';
    const hex  = cfg.shadowColor.replace('#', '');
    const full = hex.length === 3 ? hex.split('').map(c => c+c).join('') : hex;
    const r = parseInt(full.slice(0,2), 16);
    const g = parseInt(full.slice(2,4), 16);
    const b = parseInt(full.slice(4,6), 16);
    return `${cfg.shadowOffsetX}px ${cfg.shadowOffsetY}px ${cfg.shadowBlur}px rgba(${r},${g},${b},${cfg.shadowOpacity})`;
  }

  const GFONTS_LOADED = new Set(['Segoe UI']);
  function ensureFontLocal(family) {
    // Resolve aliases (ex: 'Montserrat ExtraBold' → 'Montserrat')
    const alias      = (typeof FONT_ALIASES !== 'undefined') ? FONT_ALIASES[family] : null;
    const realFamily = alias ? alias.family : family;

    if (GFONTS_LOADED.has(realFamily)) return;
    GFONTS_LOADED.add(realFamily);
    const id = `ytlc-popup-font-${realFamily.replace(/\s/g, '-')}`;
    if (document.getElementById(id)) return;
    const link = document.createElement('link');
    link.id  = id;
    link.rel = 'stylesheet';
    link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(realFamily)}:wght@100;200;300;400;500;600;700;800;900&display=swap`;
    document.head.appendChild(link);
  }

  // ─── Botão Aplicar ────────────────────────────────────────────────────────
  async function applyToAllTabs() {
    const tabs = await chrome.tabs.query({ url: 'https://www.youtube.com/*' });
    for (const tab of tabs) chrome.tabs.reload(tab.id);
  }

  // ─── Botão Reset ─────────────────────────────────────────────────────────
  async function resetToDefaults() {
    config = JSON.parse(JSON.stringify(DEFAULT_CONFIG));
    await Storage.save(config);
    populateControls(config);
    updatePreview(config);
  }

  // ─── Bootstrap ───────────────────────────────────────────────────────────
  async function init() {
    config = await Storage.load();
    bindControls();
    populateControls(config);
    updatePreview(config);
    $('btn-apply').addEventListener('click', applyToAllTabs);
    $('btn-reset').addEventListener('click', resetToDefaults);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
