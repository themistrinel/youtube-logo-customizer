// content.js — Content script principal: injeta o logo e aplica todas as configurações

(() => {
  'use strict';

  let currentConfig = null;
  let observer      = null;

  // ─── Detecção de tema ─────────────────────────────────────────────────────

  function isDarkTheme(cfg) {
    if (cfg.colorScheme === 'dark')  return true;
    if (cfg.colorScheme === 'light') return false;
    // auto: tenta atributo do YouTube, senão usa prefers-color-scheme do sistema
    if (document.documentElement.hasAttribute('dark')) return true;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }

  function getColors(cfg) {
    return isDarkTheme(cfg) ? cfg.colorsDark : cfg.colorsLight;
  }

  // ─── Geração do CSS dinâmico ───────────────────────────────────────────────

  function buildDynamicCSS(cfg) {
    const f   = cfg.features;
    const clr = getColors(cfg);
    const rules = [];

    // Fonte
    const alias        = (typeof FONT_ALIASES !== 'undefined') ? FONT_ALIASES[cfg.fontFamily] : null;
    const realFamily   = alias ? alias.family : cfg.fontFamily;
    const resolvedWeight = alias ? alias.weight : cfg.fontWeight;
    const fontFamily   = f.customFont    ? `'${realFamily}', sans-serif` : 'inherit';
    const fontSize     = f.fontSize      ? `${cfg.fontSize}px`               : 'inherit';
    const fontWeight   = f.fontWeight    ? resolvedWeight                     : 'inherit';
    const letterSpacing= f.letterSpacing ? `${cfg.letterSpacing}px`          : 'inherit';
    const lineHeight   = cfg.lineHeight;

    rules.push(`
      #ytlc-custom-logo {
        font-family:    ${fontFamily};
        font-size:      ${fontSize};
        font-weight:    ${fontWeight};
        letter-spacing: ${letterSpacing};
        line-height:    ${lineHeight};
        --ytlc-hover-duration: ${f.animations ? cfg.hoverDuration : 0}ms;
        gap: ${cfg.prefixHighlightGap}px;
      }
    `);

    // Cor do prefixo — !important para vencer a especificidade do CSS do YouTube
    if (f.customColors) {
      rules.push(`#ytlc-custom-logo .ytlc-prefix { color: ${clr.prefixColor} !important; }`);
    }

    // Highlight
    if (f.highlight) {
      const bgColor     = (f.customFill && !clr.transparentBg) ? clr.highlightBgColor : 'transparent';
      const borderColor = clr.highlightBorderEnabled ? clr.highlightBorderColor : 'transparent';
      const radius      = f.borderRadius ? `${cfg.borderRadius}px` : '0';
      const padH        = f.padding ? `${cfg.paddingV}px ${cfg.paddingH}px` : '0';
      const shadow      = f.shadow ? Utils.buildShadow(cfg) : 'none';

      rules.push(`
        #ytlc-custom-logo .ytlc-highlight {
          color:            ${clr.highlightTextColor} !important;
          background-color: ${bgColor} !important;
          border-color:     ${borderColor} !important;
          border-radius:    ${radius} !important;
          padding:          ${padH} !important;
          box-shadow:       ${shadow} !important;
        }
      `);
    } else {
      rules.push(`
        #ytlc-custom-logo .ytlc-highlight {
          color:            ${clr.prefixColor} !important;
          background:       transparent !important;
          border-color:     transparent !important;
        }
      `);
    }

    // Hover — escala e opacidade no container inteiro; cor de fundo só no highlight
    if (f.hoverEffects) {
      const scale   = f.animations ? `scale(${cfg.hoverScale})` : 'scale(1)';
      const opacity = cfg.hoverOpacity;
      const color   = cfg.hoverColor || clr.highlightBgColor;

      rules.push(`
        #ytlc-custom-logo {
          transform-origin: left center;
        }
        #ytlc-custom-logo:hover {
          transform: ${f.animations ? scale : 'none'} !important;
          opacity:   ${opacity} !important;
        }
        #ytlc-custom-logo:hover .ytlc-highlight {
          background-color: ${f.customFill && !clr.transparentBg ? color : 'transparent'} !important;
        }
      `);
    }

    // Player expandido no modo teatro — aumenta a largura do container do player,
    // empurrando-o para as bordas da janela. O aspect ratio é preservado pelo
    // próprio YouTube (o player ajusta a altura automaticamente).
    // playerExpandRatio representa a % da largura da viewport (50–100 vw).
    if (f.expandedPlayer) {
      const ratio = Math.max(50, Math.min(100, cfg.playerExpandRatio ?? 85));
      rules.push(`
        /* Remove a margem lateral que o YT impõe em modo teatro */
        ytd-watch-flexy[theater] #full-bleed-container.ytd-watch-flexy {
          max-width: ${ratio}vw !important;
          width:     ${ratio}vw !important;
          margin-left:  auto !important;
          margin-right: auto !important;
        }
        ytd-watch-flexy[theater] #player-theater-container.ytd-watch-flexy {
          max-width: ${ratio}vw !important;
          width:     ${ratio}vw !important;
        }
        ytd-watch-flexy[theater] #movie_player,
        ytd-watch-flexy[theater] .html5-video-player {
          width: 100% !important;
        }
      `);
    }

    // Player arredondado no modo teatro
    // Cobre: YouTube padrão, com Ambient Light (wrapper .ytpa-ambientlight-container),
    // e qualquer outro wrapper que o YT possa adicionar
    if (f.roundedTheater && cfg.roundedTheater) {
      const r = cfg.playerRadius;
      rules.push(`
        /* Teatro padrão do YouTube */
        ytd-watch-flexy[theater] #movie_player,
        ytd-watch-flexy[theater] .html5-video-player,
        #full-bleed-container,
        #full-bleed-container #movie_player,
        #full-bleed-container .html5-video-player,
        ytd-watch-flexy[theater] #ytd-player,
        ytd-watch-flexy[theater] ytd-player,
        ytd-watch-flexy[theater] #player-container-outer,
        ytd-watch-flexy[theater] #player-container-inner,
        ytd-watch-flexy[theater] #player-theater-container {
          border-radius: ${r}px !important;
          overflow:      hidden !important;
        }
        /* Canvases e containers do Ambient Light dentro do player */
        ytd-watch-flexy[theater] .ytpa-ambientlight-container,
        ytd-watch-flexy[theater] .ambientlight__video-canvas-container,
        #full-bleed-container canvas,
        ytd-watch-flexy[theater] #movie_player canvas {
          border-radius: ${r}px !important;
          overflow:      hidden !important;
        }
        /* Vídeo em si */
        ytd-watch-flexy[theater] #movie_player video,
        #full-bleed-container #movie_player video {
          border-radius: ${r}px !important;
        }
      `);
    }

    return rules.join('\n');
  }

  // ─── Montagem do HTML do logo ──────────────────────────────────────────────

  function buildLogoHTML(cfg) {
    const [part1, part2] = Utils.splitText(
      cfg.logoText,
      cfg.highlightPosition,
      cfg.reverseHighlight,
    );

    const prefixHTML    = part1 ? `<span class="ytlc-prefix">${escapeHTML(part1)}</span>` : '';
    const highlightHTML = part2 ? `<span class="ytlc-highlight">${escapeHTML(part2)}</span>` : '';

    return prefixHTML + highlightHTML;
  }

  function escapeHTML(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // ─── Injeção e atualização do logo ────────────────────────────────────────

  function injectLogo(cfg) {
    if (!cfg.features.customLogo) {
      removeLogo();
      return;
    }

    Utils.ensureFont(cfg.fontFamily);

    const logoLink = Utils.findLogoLink();
    if (!logoLink) return;

    const container = logoLink.closest(YT_SELECTORS.logoContainer.split(',')[0].trim())
      || logoLink.parentElement;

    let wrapper = document.getElementById(CUSTOM_LOGO_ID);

    if (!wrapper) {
      wrapper        = document.createElement('a');
      wrapper.id     = CUSTOM_LOGO_ID;
      wrapper.href   = logoLink.href || '/';
      wrapper.title  = 'Página inicial do YouTube';
      wrapper.setAttribute('aria-label', 'Página inicial do YouTube');
      container.insertBefore(wrapper, container.firstChild);
    }

    wrapper.href      = logoLink.href || '/';
    wrapper.innerHTML = buildLogoHTML(cfg);
  }

  function removeLogo() {
    const el = document.getElementById(CUSTOM_LOGO_ID);
    if (el) el.remove();
  }

  // ─── Auto Theater Mode ────────────────────────────────────────────────────

  // Clica no botão de teatro do player se ainda não estiver ativado.
  // Aguarda o botão aparecer no DOM (YouTube SPA demora a renderizar o player).
  function triggerAutoTheater(cfg, maxAttempts = 30, interval = 300) {
    if (!cfg.features?.autoTheater) return;
    if (!window.location.pathname.startsWith('/watch')) return;

    let attempts = 0;

    const tryClick = () => {
      attempts++;

      const flexy = document.querySelector('ytd-watch-flexy');
      if (flexy && flexy.hasAttribute('theater')) return; // já está em teatro

      // Botão de teatro: ícone de tamanho no player
      const btn = document.querySelector('.ytp-size-button');
      if (btn) {
        btn.click();
        return;
      }

      if (attempts < maxAttempts) setTimeout(tryClick, interval);
    };

    tryClick();
  }

  // ─── Observer de navegação SPA ────────────────────────────────────────────

  // O YouTube é uma SPA: a URL muda sem recarregar a página. Observamos
  // o evento "yt-navigate-finish" (disparado pelo próprio YouTube) para
  // re-aplicar o auto theater e o logo após cada navegação.
  let spaListenerAttached = false;

  function attachSPAListener() {
    if (spaListenerAttached) return;
    spaListenerAttached = true;

    document.addEventListener('yt-navigate-finish', () => {
      if (!currentConfig) return;
      // Re-injeta o logo (pode ter sumido após a navegação)
      injectLogo(currentConfig);
      // Re-tenta ativar o modo teatro na nova página de vídeo
      triggerAutoTheater(currentConfig);
    });
  }



  function applyConfig(cfg) {
    currentConfig = cfg;
    Utils.upsertStyle(INJECTED_STYLE_ID, buildDynamicCSS(cfg));
    injectLogo(cfg);
    triggerAutoTheater(cfg);
  }

  // ─── MutationObserver para SPA ────────────────────────────────────────────

  function startObserver() {
    if (observer) observer.disconnect();

    const throttledReapply = Utils.throttle(() => {
      if (!document.getElementById(CUSTOM_LOGO_ID) && currentConfig) {
        injectLogo(currentConfig);
      }
    }, 300);

    // Reaplica CSS quando o YouTube muda o atributo "dark" no <html>
    // (troca entre tema claro e escuro sem recarregar a página)
    const themeObserver = new MutationObserver(() => {
      if (currentConfig) {
        Utils.upsertStyle(INJECTED_STYLE_ID, buildDynamicCSS(currentConfig));
      }
    });
    themeObserver.observe(document.documentElement, {
      attributes:      true,
      attributeFilter: ['dark', 'class'],
    });

    // Também observa prefers-color-scheme para monitores que mudam via SO
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
      if (currentConfig) {
        Utils.upsertStyle(INJECTED_STYLE_ID, buildDynamicCSS(currentConfig));
      }
    });

    observer = new MutationObserver(throttledReapply);
    observer.observe(document.body, { childList: true, subtree: true });
  }

  // ─── Bootstrap ────────────────────────────────────────────────────────────

  // Tenta injetar o logo repetidamente até o DOM do YouTube estar pronto
  function waitForLogoAndApply(cfg, maxAttempts = 30, interval = 300) {
    let attempts = 0;

    const tryInject = () => {
      attempts++;
      const logoLink = Utils.findLogoLink();

      if (logoLink) {
        // DOM pronto — aplica e encerra
        injectLogo(cfg);
        return;
      }

      if (attempts < maxAttempts) {
        setTimeout(tryInject, interval);
      }
    };

    tryInject();
  }

  async function init() {
    const cfg = await Storage.load();

    // Injeta os estilos dinâmicos imediatamente (não depende do DOM do YT)
    Utils.upsertStyle(INJECTED_STYLE_ID, buildDynamicCSS(cfg));
    currentConfig = cfg;

    // Aguarda o DOM do YouTube estar pronto para injetar o logo
    waitForLogoAndApply(cfg);

    // Auto theater na página atual (se for /watch)
    triggerAutoTheater(cfg);

    // Observer de navegação SPA (yt-navigate-finish)
    attachSPAListener();

    startObserver();

    // Reaplica quando configurações mudam (popup → storage → content)
    Storage.onChange((newCfg) => applyConfig(newCfg));
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
