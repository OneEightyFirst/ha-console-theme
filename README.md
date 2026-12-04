# HA Console theme

A hardware-console look for Home Assistant dashboards: molded grey plastic for everything you press, flip or drag, and black glass for everything that reports a value.

![Component sheet](docs/screenshots/demo-controls.jpg)

This repo is the styling only: one stylesheet, two open-source fonts, a grain texture, a demo page and a small example card. It isn't a drop-in dashboard. You build your own layout from the parts, and the guide explains how.

## What's here

| Path | What it is |
|---|---|
| `ha-console/` | The style itself: `ha-console.css`, fonts, the grain texture, `tokens.json` (colors and sizes) and `icons.json` (SVG paths). Copy this folder into Home Assistant. |
| `demo/index.html` | Every component on one page, in plain HTML. Open it in any browser to see and copy the markup. |
| `example/` | `ha-console-starter-card.js`, a small working Home Assistant card (scene buttons, light faders, switches), plus an example config. |
| `docs/GUIDE.md` | The design rules, every class, the behaviours (how the vertical faders work, lamp colors) and how to use it in a card. |

## Try it

Open `demo/index.html` in a browser, either from a clone or by downloading the repo as a zip. Nothing to install. The faders, switches and keys on the demo page all move.

## Use it in Home Assistant

Standard dashboard cards can't take this look, because they don't have wells, caps or faders to style. So it's used from a custom card that draws its own HTML with these classes. The included starter card is the quickest way in:

1. Copy the `ha-console/` folder to `/config/www/ha-console/`.
2. Copy `example/ha-console-starter-card.js` into that same folder.
3. In Home Assistant, go to **Settings → Dashboards → ⋮ → Resources** and add `/local/ha-console/ha-console-starter-card.js` as a **JavaScript module**.
4. Add a card to a dashboard with the YAML from `example/example-card.yaml`, swapping in your own entities.

![Starter card](docs/screenshots/starter-card.jpg)

From there, build your own panels the same way. The guide has the full component list, and the demo page source has ready-to-copy markup.

## About

This started as my own dashboard. I wanted Home Assistant to feel like a piece of hardware instead of a stack of cards. The design, the "physical in, digital out" rule and the small refinements are mine: where the light falls, how deep the wells sit, the ridges on the switch caps. Most of those came from looking at it on my phone and deciding something still felt off.

I built it with [Claude Code](https://claude.com/claude-code), Anthropic's AI coding tool. Claude wrote most of the CSS and JavaScript and turned my notes, screenshots and reference photos into working controls. I'd describe what I wanted, it would build it, and we'd go back and forth until it looked right.

## License

MIT, see [LICENSE](LICENSE). Use it, change it and share it; just keep the license note.

The fonts aren't covered by the MIT license. Space Grotesk and JetBrains Mono are under the SIL Open Font License; their license files are in `ha-console/fonts/`.
