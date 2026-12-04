# Home Assistant Console style guide

How the style works, what each class is for, and how to use it in a Home Assistant card. If you just want to see it, open `demo/index.html` in a browser.

## The one rule

- **Physical = input.** Anything you can press, flip or drag is molded grey plastic on the faceplate: keys, wells, switches, faders, the rocker, round scene buttons.
- **Digital = output.** Anything that reports a value sits on black glass: readouts, traces, meters, tags, lists, camera feeds.
- **Indicator lights** are the one physical thing you can't press. They're flush orange lenses that show **state** (off / lit / blinking), never values.
- **Deliberate exceptions:** link tiles (services, cameras) sit on glass but can be clicked. Fader lamps preview the light itself (see Behaviours).
- No cards and no shadows between panels. Panels are divided by **laser-etched** lines on one grained faceplate.
- **Light comes from the top left.** Raised parts (keys, caps, fader knobs) cast soft shadows down and to the right. Recessed parts (wells, switch tracks, fader slots) are shaded inside along their top-left edge.

## Files

| Path | What |
|---|---|
| `ha-console/ha-console.css` | Tokens (`--hc-*`), `@font-face`, every component class. |
| `ha-console/tokens.json` | The same tokens as data. |
| `ha-console/icons.json` | SVG path data: generic glyphs, scene icons, weather and UI marks. |
| `ha-console/assets/grain.png` | 256×256 tileable plastic grain. Tiled over the plate color via `--hc-grain`. |
| `ha-console/fonts/` | Space Grotesk (faceplate) and JetBrains Mono (glass), woff2, with their OFL licenses. |
| `demo/index.html` | Every component on one page, plain HTML. The easiest place to copy markup from. |
| `example/ha-console-starter-card.js` | A small Home Assistant custom card using the style. |

## Using it in Home Assistant

Standard Lovelace cards can't take this look (they don't have wells, caps or faders to style), so it's used from a **custom card**: a small web component that renders its own HTML with these classes.

1. Copy the `ha-console/` folder to `/config/www/ha-console/`. Home Assistant serves it at `/local/ha-console/`.
2. In your card's shadow root:
   - fetch `ha-console.css` and inject it in a `<style>`;
   - rewrite `url(./` to `url(/local/ha-console/` so the fonts and grain resolve;
   - set `--hc-grain: url(/local/ha-console/assets/grain.png)` on `:host`;
   - **also add the `@font-face` rules to `document.head` once.** Fonts declared only inside a shadow root don't load reliably.
3. Make `ha-card` invisible (`background:none; box-shadow:none; border:0; border-radius:0`). The faceplate is the page.
4. For a full-page console, put the card in a view with `type: panel` and use `<div class="plate hc-page"><div class="hc-wrap">…` as the root.
5. The style sets its own colors. Don't use Home Assistant theme variables (`--primary-color` etc.) inside it.

`example/ha-console-starter-card.js` does all of this in about 200 lines, so it's a good place to start.

## Tokens

Faceplate: plate `#C9C6BE` + grain · key `#DAD7D0` (pressed `#C6C2BA`) · well `#BBB7AF` · dark well `#4B4941` · key shadow `#9B978F` · fader slot `#34322E` · etch line `rgba(58,55,50,.30)` with a catch-light `rgba(255,255,255,.55)` 1px below · label ink `#45413C` / soft `#524E48` · record `#C9481C`.

Glass: `#0B0B0B` with a 20px grid at 3.5% white · phosphor `#ECE9E2` · dim `#8F8C85` · rules `#262626` · unlit segment `#1F1F1F` · signal orange `#FF6A2B` · up `#3DDC84` / down `#FF5A4F`.

Type: faceplate labels are Space Grotesk 600, 10px, uppercase, `letter-spacing:.16em`, with a 1px white text-shadow below (etched). Glass is JetBrains Mono only (400–800).

Sizes: every control is at least 44px (touch target). Panel radius 10px, screen radius 5px, gaps 24px.

## Components

**Faceplate**
- `.plate`: page background. `.etch.panel`: a panel with an etched rounded outline (padding 18px, gap 14px). `.phead`: title row (`.ptitle` left, `.silk.soft` right). `.seam`: horizontal etched divider. `.vseam`: vertical one.
- `.bracket`: etched corner mark before a title.
- `.silk` / `.silk.soft` / `.ptitle`: etched labels.

**Controls (physical)**
- `.key`: pill key, 44px. Add `.on` for latched (sits lower, darker). Can hold a `.led.sm` before its text.
- `.well`: recessed pill holding a row of keys (key groups, −/+ pairs).
- `.switch` > `.cap`: two-state slide switch. Cap at `left:5px` is off, `left:37px` is on. Etched OFF / ON labels either side.
- `.fader`: `<input type=range>` with a ridged cap and orange center line. `.fader.master` = dark cap (a master that drives others).
- `.vf` > `.fader`: vertical fader (150px tall, rotated input). Add `.drag` and handle the pointer yourself (see below).
- `.rbezel` > `.rock.l` + `.rock.r`: ON | OFF rocker in a dark bezel. The pressed side gets `.on`.
- `.darkwell` > `.rbtn`: deep dark pill holding round 58px buttons (momentary). Labels etched below at 9px. The well is a 5-column grid by default; change `grid-template-columns` for other counts.
- `.rec`: orange record/arm button.
- `.grille`: decorative speaker grille.

**Lights**
- `.led` (10px) / `.led.sm` (6px, sits inside keys). No class = off, `.on` = lit orange, `.blink` = 1s blink (stops under `prefers-reduced-motion`).
- `.lens`: 14px fader lamp. Its color is set inline per value (see Behaviours).

**Glass (digital)**
- `.screen`: black glass inset into the plate with a bezel ring. Everything inside is mono.
- `.dim`, `.lcd-label`, `.lcd-value` (`.xl`), `.lcd-box` (boxed headline number), `.lcd-tag` (`.solid`, `.signal`), `.lcd-rule`, `.segs > .seg` (`.lit`, `.hot`), `.trace`, `.trace-limit` (SVG), `.hot-text`.
- `.tile`: link tile (icon + name). Add `.up` / `.down` to color the icon green / red.
- `.camtile` + `.camlabel` (`.num`, `.name`, `.zone`): 16:10 camera tile with a label strip along the bottom.

**Layout helpers**
- `.hc-page`, `.hc-wrap`: full-page padding and max width.
- `.hc-cols` > `.hc-col.a|b|c`: three columns that wrap on narrow screens.
- `.strips`, `.strip`, `.chan`, `.bus`, `.bustick`, `.busdot`: a mixing-desk style row of fader strips with an etched bus line over the top.

## Behaviours

**Vertical faders.** A sideways `<input type=range>` doesn't drag well: on touch screens, dragging up usually scrolls the page instead. So the input is only the display. With `.vf.drag`, the input ignores the pointer and the page won't scroll over the fader; your code listens on the `.vf` box:

- `pointerdown`: `setPointerCapture`, so the drag keeps following even past the ends; stop redrawing the card while held.
- `pointermove`: value = `(rect.bottom - pad - clientY) / (rect.height - 2*pad) * 100`, clamped to 0–100, with `pad` about 12px so off and full are easy to hit. Update the input and the lamp lens; don't call Home Assistant yet.
- `pointerup`: send one service call (`light.turn_on` with `brightness_pct`, `light.turn_off` at 0, or `color_temp_kelvin` for warmth). Then keep showing the sent value for a few seconds, so a late state update can't flick the fader back.

The demo page and the starter card both have this code.

**Lamp lenses.**
- Brightness: `t = bri/100`; body color mixes `#4A4741 → #FFF2D2` by t; center highlight `#FFF` when t > 0.04 (else `#6A675F`); glow `0 0 (4+12t)px (4t)px rgba(255,240,205, .95t)`; plus a ring `0 0 0 2px #AFABA3, 0 0 0 3px rgba(58,55,50,.4)`.
- Warmth: color mixes `#EEF3FF` (cool) → `#FF9A3C` (warm) by `warm/100`; constant glow `0 0 12px 3px` of that color at .8; same ring.

**Other**
- Master fader: moving it sets the same value on everything it drives. A readout can show MIX when they then differ.
- Rocker: the pressed side latches. Round scene buttons are momentary (no light, no latch).
- Link tiles: icon stroke `--hc-up` / `--hc-down`; put the state in words in `aria-label`.
- Segment bars: lit segments = round(used / size × count).
- Pressed states animate in 60ms. Pressing moves a part slightly down and to the right, into its shadow.
- Focus: orange 2px outline, offset 3px, on every control.

## Example layout

The original dashboard this came from uses three wrapping columns under a full-width row of service tiles:

- **Lights:** Quick controls (ALL LIGHTS rocker, a dark well of five scene buttons) · Rooms (a glass readout of each room's brightness and warmth, then a fader strip per room plus a master) · Switches (LED + name + slide switch, grouped).
- **Today:** Weather (condition, HI/LO, boxed current temperature, five-day row) · Calendar (rows per day, date in a small box, orange bullet, time column) · Climate (mode tags, heat/cool targets, range bar, thermostat switch and −/+ well).
- **Watch:** Cameras (a 3×3 grid of camera tiles) · Server and storage (readouts, segment bars, drive list) · Solar (◀ key, a glass screen with a curve trace, ▶ key).

## Don'ts

- No hover effects or pointer cursor on glass (except link tiles).
- No gradients, glows or bevels inside a screen.
- No color without a word or position next to it (tags say ALERT / ARMED; lights have etched labels).
- Don't put live values on the faceplate. Values go on glass, labels go on plastic.
