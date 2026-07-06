// constants.js — Seletores centralizados do YouTube e configurações padrão

const YT_SELECTORS = {
  logoLink:     'a#logo, ytd-topbar-logo-renderer a, #logo-icon-container a',
  logoImg:      'ytd-logo, #logo ytd-logo, ytd-topbar-logo-renderer ytd-logo',
  logoContainer:'ytd-topbar-logo-renderer, #logo',
  player:       '#movie_player',
  playerTheater:'ytd-watch-flexy[theater] #movie_player, #full-bleed-container #movie_player',
  theaterContainer: 'ytd-watch-flexy[theater]',
};

const CUSTOM_LOGO_ID   = 'ytlc-custom-logo';
const INJECTED_STYLE_ID = 'ytlc-injected-styles';

const FONTS = [
  'Roboto', 'Inter', 'Poppins', 'Montserrat', 'Montserrat ExtraBold',
  'Ubuntu', 'Nunito', 'Open Sans', 'Segoe UI',
];

// Fontes que são aliases de outra família com peso fixo
// Quando selecionadas, a família real é usada e o peso é sobrescrito
const FONT_ALIASES = {
  'Montserrat ExtraBold': { family: 'Montserrat', weight: 800 },
};

const DEFAULT_CONFIG = {
  // Texto
  logoText:          'YouTube',
  highlightPosition: 3,
  reverseHighlight:  false,

  // Esquema de cores: 'auto' segue o sistema, 'dark' e 'light' forçam o tema
  colorScheme: 'auto',

  // Cores por tema
  colorsDark: {
    prefixColor:          '#ffffff',
    highlightTextColor:   '#0f0f0f',
    highlightBgColor:     '#ff0000',
    highlightBorderEnabled: false,
    highlightBorderColor: '#000000',
    highlightHoverColor:  '#cc0000',
    transparentBg:        false,
  },
  colorsLight: {
    prefixColor:          '#0f0f0f',
    highlightTextColor:   '#ffffff',
    highlightBgColor:     '#ff0000',
    highlightBorderEnabled: false,
    highlightBorderColor: '#000000',
    highlightHoverColor:  '#cc0000',
    transparentBg:        false,
  },

  // Fonte
  fontFamily:    'Roboto',
  fontSize:      24,
  fontWeight:    700,
  letterSpacing: 0,
  lineHeight:    1.2,

  // Layout
  borderRadius:      4,
  paddingH:          6,
  paddingV:          2,
  prefixHighlightGap:2,

  // Sombra
  shadowEnabled: false,
  shadowBlur:    8,
  shadowOffsetX: 0,
  shadowOffsetY: 2,
  shadowColor:   '#000000',
  shadowOpacity: 0.4,

  // Hover
  hoverScale:    1.05,
  hoverOpacity:  1,
  hoverColor:    '#cc0000',
  hoverDuration: 200,

  // Player
  roundedTheater:   true,
  playerRadius:     12,
  autoTheater:      false,
  expandedPlayer:   false,
  playerExpandRatio: 85,

  // Features
  features: {
    customLogo:    true,
    roundedTheater:true,
    customColors:  true,
    customFont:    true,
    highlight:     true,
    hoverEffects:  false,  // desativado por padrão
    borderRadius:  true,
    padding:       true,
    letterSpacing: true,
    fontWeight:    true,
    fontSize:      true,
    customFill:    true,
    shadow:        false,  // desativado por padrão
    animations:    true,
    autoTheater:   false,  // desativado por padrão
    expandedPlayer:false,  // desativado por padrão
  },
};
