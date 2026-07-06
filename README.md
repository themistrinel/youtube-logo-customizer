# YouTube Logo Customizer

> Chrome extension (Manifest V3) that replaces the YouTube logo with fully customizable text — colors, fonts, shadows, animations and more, all configurable in real time.

<div align="center">

![Chrome](https://img.shields.io/badge/Chrome-MV3-4285F4?logo=googlechrome&logoColor=white)
![Edge](https://img.shields.io/badge/Edge-supported-0078D4?logo=microsoftedge&logoColor=white)
![Brave](https://img.shields.io/badge/Brave-supported-FB542B?logo=brave&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-green)
![No dependencies](https://img.shields.io/badge/dependencies-none-brightgreen)

</div>

---

## Preview

| Default | Custom example |
|:---:|:---:|
| `YouTube` | `You` **`Tube`** |

The extension replaces the native SVG logo with a text element split into two parts: a **prefix** and a **highlight**. Every visual property of both parts is independently configurable.

---

## Features

- **Custom text logo** — replaces the YouTube SVG with pure text, no images
- **Real-time preview** — every change is reflected in the popup panel instantly
- **Two-part highlight system** — split text at any character index; choose which part gets the colored background
- **Reverse Highlight** — swap which side is highlighted with one toggle
- **14 independent feature toggles** — enable or disable each effect individually
- **Dark / Light theme colors** — separate color sets for each YouTube theme, with Auto detection
- **Hover animation** — scale, opacity, color and duration, applied cleanly to the whole logo
- **Text shadow** — blur, X/Y offset, color and opacity
- **Typography** — 8 font families (Google Fonts), size, weight, letter spacing and line height
- **Layout** — border radius, horizontal/vertical padding, gap between prefix and highlight
- **Rounded Theater Mode** — adds border radius to the video player in Theater mode
- **Auto persistence** — settings saved via `chrome.storage.sync`, restored on every page load
- **SPA support** — `MutationObserver` reapplies the logo after YouTube's internal navigation

---

## Installation

### From source (Developer Mode)

1. Clone or download this repository
   ```bash
   git clone https://github.com/your-username/youtube-logo-customizer.git
   ```
2. Open `chrome://extensions/` in Chrome (or any Chromium-based browser)
3. Enable **Developer mode** (toggle in the top-right corner)
4. Click **Load unpacked**
5. Select the `youtube-logo-customizer` folder
6. Navigate to [youtube.com](https://www.youtube.com) and click the extension icon in the toolbar

> No build step required. The extension runs directly from source.

---

## Usage

Click the extension icon to open the settings panel. Changes apply in real time — no page reload needed for most settings. Use the **Apply** button to force-reload all open YouTube tabs when necessary.

### Settings overview

#### Text
| Field | Description |
|---|---|
| Logo Text | The text that replaces the YouTube logo |
| Highlight Position | Character index where the highlighted part begins |
| Reverse Highlight | Swaps which part receives the colored background |

#### Colors
Each color set is independent for Dark and Light themes.

| Field | Description |
|---|---|
| Prefix Text Color | Color of the non-highlighted part |
| Highlight Text Color | Color of the text inside the highlight block |
| Highlight Fill Color | Background color of the highlight block |
| Highlight Border Color | Border color of the highlight block |
| Highlight Hover Color | Fill color on mouse hover |
| Transparent Background | Removes the fill from the highlight block |

#### Font
| Field | Range |
|---|---|
| Family | Roboto, Inter, Poppins, Montserrat, Ubuntu, Nunito, Open Sans, Segoe UI |
| Font Size | 18px – 48px |
| Font Weight | 100 – 900 |
| Letter Spacing | −2px – 10px |
| Line Height | 0.8 – 3.0 |

#### Layout
| Field | Range |
|---|---|
| Border Radius | 0 – 30px |
| Padding Horizontal | 0 – 24px |
| Padding Vertical | 0 – 16px |
| Gap Prefix/Highlight | 0 – 16px |

#### Shadow *(disabled by default)*
Blur, Offset X, Offset Y, Color, Opacity

#### Hover Animation *(disabled by default)*
Scale, Opacity, Color, Duration (ms)

#### Player
Rounded Theater Mode + Player Radius (0 – 30px)

---

## Browser compatibility

| Browser | Status |
|---|---|
| Google Chrome | ✅ Supported |
| Microsoft Edge | ✅ Supported |
| Brave | ✅ Supported |
| Opera | ✅ Supported |
| Firefox | ❌ Not supported (MV3 differences) |

---

## Project structure

```
youtube-logo-customizer/
├── manifest.json       # MV3 manifest — permissions, content scripts, icons
├── constants.js        # YouTube selectors and DEFAULT_CONFIG
├── storage.js          # chrome.storage.sync abstraction
├── utils.js            # Pure utility functions (splitText, buildShadow, etc.)
├── content.js          # Content script — DOM injection and dynamic CSS generation
├── styles.css          # Base CSS injected into YouTube
├── popup.html          # Settings panel markup
├── popup.css           # Settings panel styles
├── popup.js            # Panel logic — bindings, real-time preview, persistence
└── icons/
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

### Architecture notes

- **No external dependencies** — vanilla JS and CSS only
- **`constants.js`** is the single source of truth for YouTube selectors and all default values; changing `DEFAULT_CONFIG` here affects both the content script and the Reset button behavior
- **`storage.js`** centralizes all read/write operations; the content script and popup never call `chrome.storage` directly
- **`content.js`** is purely concerned with YouTube DOM manipulation; it delegates persistence entirely to `storage.js`
- **`popup.js`** handles UI binding and real-time preview; it delegates persistence to `storage.js`
- Dynamic CSS is generated in `content.js` and injected as a single `<style>` tag, updated on every config change — no style leaks, no specificity fights beyond the intentional `!important` overrides

---

## How the highlight system works

The logo text is split into two `<span>` elements:

```
logoText = "YouTube"   highlightPosition = 3   reverseHighlight = false
→ prefix    = "You"
→ highlight = "Tube"
```

Setting `reverseHighlight = true` swaps the spans without changing `highlightPosition`:

```
→ prefix    = "Tube"
→ highlight = "You"
```

Both spans are inline-flex children of the logo anchor, sharing the same line height and gap.

---

## Development

No build tooling is needed. Load the folder directly in Chrome via Developer Mode and edit any file — then reload the extension to pick up changes.

To regenerate the PNG icons from the SVG sources (requires `rsvg-convert`):

```bash
cd icons
rsvg-convert -w 16  -h 16  icon16.svg  -o icon16.png
rsvg-convert -w 48  -h 48  icon48.svg  -o icon48.png
rsvg-convert -w 128 -h 128 icon128.svg -o icon128.png
```

---

## License

[MIT](LICENSE)
# youtube-logo-customizer
# youtube-logo-customizer
