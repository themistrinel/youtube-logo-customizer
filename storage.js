// storage.js — Abstração do chrome.storage.sync com merge profundo de defaults

const Storage = (() => {
  const STORAGE_KEY = 'ytlc_config';

  function deepMerge(target, source) {
    const out = { ...target };
    for (const key of Object.keys(source)) {
      if (
        source[key] !== null &&
        typeof source[key] === 'object' &&
        !Array.isArray(source[key]) &&
        key in target &&
        typeof target[key] === 'object'
      ) {
        out[key] = deepMerge(target[key], source[key]);
      } else {
        out[key] = source[key];
      }
    }
    return out;
  }

  async function load() {
    return new Promise((resolve) => {
      chrome.storage.sync.get(STORAGE_KEY, (result) => {
        const saved = result[STORAGE_KEY] ?? {};

        // Migração: config antiga tinha as cores flat; move para colorsDark
        const colorKeys = ['prefixColor','highlightTextColor','highlightBgColor',
          'highlightBorderColor','highlightBorderEnabled','highlightHoverColor','transparentBg'];
        const needsMigration = colorKeys.some((k) => k in saved);
        if (needsMigration) {
          const legacyColors = {};
          colorKeys.forEach((k) => { if (k in saved) { legacyColors[k] = saved[k]; delete saved[k]; } });
          saved.colorsDark  = { ...DEFAULT_CONFIG.colorsDark,  ...legacyColors };
          saved.colorsLight = saved.colorsLight ?? { ...DEFAULT_CONFIG.colorsLight };
        }

        // Migração: hoverColor vazio (formato antigo) → valor padrão
        if (!saved.hoverColor || !saved.hoverColor.startsWith('#')) {
          saved.hoverColor = DEFAULT_CONFIG.hoverColor;
        }

        // Migração: highlightBorderColor 'transparent' → hex válido
        const hexRE = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
        for (const themeKey of ['colorsDark', 'colorsLight']) {
          if (saved[themeKey]?.highlightBorderColor &&
              !hexRE.test(saved[themeKey].highlightBorderColor)) {
            saved[themeKey].highlightBorderColor = '#000000';
          }
        }

        resolve(deepMerge(DEFAULT_CONFIG, saved));
      });
    });
  }

  async function save(config) {
    return new Promise((resolve) => {
      chrome.storage.sync.set({ [STORAGE_KEY]: config }, resolve);
    });
  }

  async function patch(partial) {
    const current = await load();
    const updated  = deepMerge(current, partial);
    await save(updated);
    return updated;
  }

  function onChange(callback) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'sync' && changes[STORAGE_KEY]) {
        const saved = changes[STORAGE_KEY].newValue ?? {};
        callback(deepMerge(DEFAULT_CONFIG, saved));
      }
    });
  }

  return { load, save, patch, onChange };
})();
