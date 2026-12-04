/* ha-console-starter-card: a small, readable example of a Home Assistant custom card that uses ha-console.css.
 *
 * It is a starting point, not a finished dashboard. It shows the patterns you need to build your own panels:
 *   - loading the stylesheet into the card's shadow root, fixing its paths, and loading the fonts at page level
 *   - one panel on the grained faceplate, values on glass, controls in plastic
 *   - round scene buttons, on/off slide switches and vertical light faders wired to entities
 *   - vertical fader dragging (the card handles the pointer itself; see docs/GUIDE.md)
 *
 * Install: copy the ha-console/ folder and this file to /config/www/ha-console/, add this file as a dashboard
 * resource (/local/ha-console/ha-console-starter-card.js, type: JavaScript module), then add the card:
 *
 *   type: custom:ha-console-starter-card
 *   title: Living room
 *   scenes:
 *     - { entity: scene.relax, name: Relax, icon: moon }
 *   switches:
 *     - { entity: switch.desk_lamp, name: Desk lamp }
 *   lights:
 *     - { entity: light.living_room, name: Living }
 *
 * MIT License, see LICENSE.
 */
const BASE_DEFAULT = '/local/ha-console/';

const SCENE_ICONS = {
  bulb: ['M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z', ''],
  sun: ['M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4', ''],
  half: ['M12 6a6 6 0 1 1 0 12 6 6 0 0 1 0-12z', 'M12 6a6 6 0 0 0 0 12z'],
  sunrise: ['M3 16h18M7 16a5 5 0 0 1 10 0M12 5v3M5.6 9.6l1.4 1.4M18.4 9.6L17 11M9 20l3-2 3 2', ''],
  moon: ['M19 14.5A7.5 7.5 0 1 1 9.5 5a6 6 0 0 0 9.5 9.5z', 'M18 2.5l.7 1.6 1.6.7-1.6.7-.7 1.6-.7-1.6-1.6-.7 1.6-.7z'],
};

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hx = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mixc = (a, b, t) => { const x = hx(a), y = hx(b); return [0, 1, 2].map((i) => Math.round(x[i] + (y[i] - x[i]) * t)); };
const RING = '0 0 0 2px #afaba3, 0 0 0 3px rgba(58,55,50,.4)';
const briLamp = (v) => { const t = v / 100, c = mixc('#4a4741', '#fff2d2', t), core = t > 0.04 ? '#ffffff' : '#6a675f';
  return `background:radial-gradient(circle at 35% 30%,${core},rgb(${c}) 55%);box-shadow:${RING},0 0 ${Math.round(4 + 12 * t)}px ${Math.round(4 * t)}px rgba(255,240,205,${(0.95 * t).toFixed(2)})`; };
const warmLamp = (v) => { const c = mixc('#eef3ff', '#ff9a3c', v / 100);
  return `background:radial-gradient(circle at 35% 30%,#ffffff,rgb(${c}) 55%);box-shadow:${RING},0 0 12px 3px rgba(${c},.8)`; };

// Load the stylesheet once. url(./ is rewritten to the served folder. @font-face rules are also added to
// document.head, because fonts declared only inside a shadow root don't load reliably.
const cssCache = {};
function loadCss(base) {
  if (!cssCache[base]) {
    cssCache[base] = fetch(base + 'ha-console.css').then((r) => r.text()).then((t) => {
      const css = t.replace(/url\(\.\//g, 'url(' + base);
      if (!document.getElementById('ha-console-fonts')) {
        const st = document.createElement('style');
        st.id = 'ha-console-fonts';
        st.textContent = (css.match(/@font-face\{[^}]*\}/g) || []).join('\n');
        document.head.appendChild(st);
      }
      return css;
    });
  }
  return cssCache[base];
}

class HaConsoleStarterCard extends HTMLElement {
  setConfig(config) {
    this._config = { base: BASE_DEFAULT, scenes: [], switches: [], lights: [], ...config };
    this._pending = {};   // values we just sent, shown until Home Assistant reports back (stops the fader snapping back)
    this._busy = false;   // true while a fader is held: don't redraw under the pointer
    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
    loadCss(this._config.base).then((css) => { this._css = css; this._render(true); });
  }

  set hass(hass) { this._hass = hass; this._render(false); }

  getCardSize() { return 6; }

  // ---------- state helpers ----------
  _st(id) { return this._hass && this._hass.states[id]; }
  _on(id) { const s = this._st(id); return !!s && s.state === 'on'; }
  _bri(id) {
    if (this._pending[id + ':bri'] != null) return this._pending[id + ':bri'];
    const s = this._st(id); if (!s || s.state !== 'on') return 0;
    return Math.round((s.attributes.brightness || 0) / 255 * 100);
  }
  // warmth 0-100: 0 = coolest the bulb supports, 100 = warmest
  _warm(id) {
    if (this._pending[id + ':warm'] != null) return this._pending[id + ':warm'];
    const s = this._st(id); if (!s) return 50;
    const a = s.attributes, lo = a.min_color_temp_kelvin || 2200, hi = a.max_color_temp_kelvin || 6500, k = a.color_temp_kelvin;
    if (!k) return 50;
    return Math.max(0, Math.min(100, Math.round((hi - k) / (hi - lo) * 100)));
  }
  _kelvin(id, warm) {
    const a = (this._st(id) || {}).attributes || {}, lo = a.min_color_temp_kelvin || 2200, hi = a.max_color_temp_kelvin || 6500;
    return Math.round(hi - (hi - lo) * warm / 100);
  }
  _call(domain, service, data) { this._hass.callService(domain, service, data); }

  // ---------- render ----------
  _render(force) {
    if (!this._css || !this._hass || (this._busy && !force)) return;
    const c = this._config;
    // only redraw when something we show has changed
    const sig = JSON.stringify([...c.switches.map((s) => this._on(s.entity)), ...c.lights.map((l) => [this._bri(l.entity), this._warm(l.entity)])]);
    if (!force && sig === this._sig) return;
    this._sig = sig;

    const scenes = c.scenes.map((s, i) => {
      const [d, fill] = SCENE_ICONS[s.icon] || SCENE_ICONS.bulb;
      return `<button class="rbtn" data-scene="${i}" aria-label="${esc(s.name)}"><svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="#3a3833" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"></path>${fill ? `<path d="${fill}" fill="#3a3833"></path>` : ''}</svg></button>`;
    }).join('');
    const sceneLabels = c.scenes.map((s) => `<span class="silk" style="font-size:9px;text-align:center">${esc(s.name)}</span>`).join('');

    const readout = c.lights.map((l) => { const b = this._bri(l.entity);
      return `<div><div class="lcd-label">${esc(l.name)}</div><div class="lcd-value" style="margin-top:6px">${b ? b + '%' : 'OFF'}</div><div class="lcd-label" style="margin-top:6px">WRM ${this._warm(l.entity)}%</div></div>`; }).join('');
    const chan = (i, kind, v, name) => `<div class="chan"><span class="lens" data-lens="${i}:${kind}" style="${kind === 'bri' ? briLamp(v) : warmLamp(v)}" aria-hidden="true"></span>
      <div class="vf drag"><input class="fader" type="range" min="0" max="100" step="1" value="${v}" data-light="${i}" data-kind="${kind}" aria-label="${esc(name)} ${kind === 'bri' ? 'brightness' : 'warmth'}"></div>
      <span class="silk soft" style="font-size:9px">${kind === 'bri' ? 'Bri' : 'Wrm'}</span></div>`;
    const faders = c.lights.map((l, i) => `<div class="strip"><span class="silk">${esc(l.name)}</span><div style="display:flex;gap:4px">${chan(i, 'bri', this._bri(l.entity), l.name)}${chan(i, 'warm', this._warm(l.entity), l.name)}</div></div>`).join('');

    const switches = c.switches.map((s, i) => { const on = this._on(s.entity);
      return `<div style="display:flex;align-items:center;gap:14px;min-height:52px"><span class="led ${on ? 'on' : ''}" aria-hidden="true"></span>
        <span style="flex:1;min-width:0;font-size:14px;font-weight:600;color:#33312d;text-shadow:0 1px 0 rgba(255,255,255,.45)">${esc(s.name)}</span>
        <span class="silk soft">Off</span><button class="switch" data-switch="${i}" aria-label="${esc(s.name)}" aria-pressed="${on}"><span class="cap" style="left:${on ? 37 : 5}px"></span></button><span class="silk soft">On</span></div>`; }).join('');

    const n = Math.max(1, c.scenes.length);
    this.shadowRoot.innerHTML = `<style>${this._css}
:host{display:block;--hc-grain:url(${c.base}assets/grain.png)}
ha-card{background:none;box-shadow:none;border:0;border-radius:0}
.darkwell{grid-template-columns:repeat(${n},minmax(0,1fr))}
</style>
<ha-card><div class="plate" style="padding:16px;border-radius:12px">
<section class="etch panel">
  <div class="phead"><span class="ptitle">${esc(c.title || 'Console')}</span><span class="silk soft">${c.switches.filter((s) => this._on(s.entity)).length}/${c.switches.length} on</span></div>
  ${c.scenes.length ? `<div class="darkwell">${scenes}</div><div style="display:grid;grid-template-columns:repeat(${n},minmax(0,1fr));gap:4px;margin-top:-2px">${sceneLabels}</div>` : ''}
  ${c.lights.length ? `<div class="seam"></div><div class="screen" style="padding:10px 14px;display:grid;grid-template-columns:repeat(${c.lights.length},minmax(0,1fr));gap:8px">${readout}</div>
    <div style="display:flex;justify-content:space-around;gap:10px">${faders}</div>` : ''}
  ${c.switches.length ? `<div class="seam"></div>${switches}` : ''}
</section></div></ha-card>`;
    this._wire();
  }

  // ---------- events ----------
  _wire() {
    const sr = this.shadowRoot, c = this._config;
    sr.querySelectorAll('[data-scene]').forEach((b) => b.addEventListener('click', () => {
      const s = c.scenes[+b.dataset.scene];
      const [domain] = s.entity.split('.');
      this._call(domain, domain === 'scene' || domain === 'script' ? 'turn_on' : 'toggle', { entity_id: s.entity });
    }));
    sr.querySelectorAll('[data-switch]').forEach((b) => b.addEventListener('click', () => {
      const id = c.switches[+b.dataset.switch].entity;
      this._call('homeassistant', 'toggle', { entity_id: id });
    }));

    // Vertical faders. The rotated <input> only shows the level; the .vf box handles the drag so the page doesn't
    // scroll, keeps the pointer captured past the ends, and turns pointer height into 0-100 (with a small margin at
    // each end so off and full are easy to hit). One command goes to Home Assistant on release.
    sr.querySelectorAll('.vf.drag').forEach((vf) => {
      const f = vf.querySelector('.fader'); let active = false;
      const set = (e) => {
        const r = vf.getBoundingClientRect(), pad = Math.min(12, r.height * 0.1);
        const v = Math.max(0, Math.min(100, Math.round((r.bottom - pad - e.clientY) / (r.height - 2 * pad) * 100)));
        if (+f.value !== v) { f.value = v; this._preview(f); }
      };
      vf.addEventListener('pointerdown', (e) => { e.preventDefault(); active = true; this._busy = true; try { vf.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ } set(e); });
      vf.addEventListener('pointermove', (e) => { if (active) set(e); });
      const end = () => { if (!active) return; active = false; this._send(f); setTimeout(() => { this._busy = false; this._render(true); }, 1500); };
      vf.addEventListener('pointerup', end); vf.addEventListener('pointercancel', end);
      f.addEventListener('input', () => this._preview(f));    // keyboard arrows on the focused input
      f.addEventListener('change', () => this._send(f));
    });
  }
  _preview(f) {
    const v = +f.value, kind = f.dataset.kind, lens = this.shadowRoot.querySelector(`[data-lens="${f.dataset.light}:${kind}"]`);
    if (lens) lens.setAttribute('style', kind === 'bri' ? briLamp(v) : warmLamp(v));
  }
  _send(f) {
    const v = +f.value, kind = f.dataset.kind, id = this._config.lights[+f.dataset.light].entity, key = id + ':' + kind;
    this._pending[key] = v;
    setTimeout(() => { delete this._pending[key]; this._render(true); }, 8000);
    if (kind === 'bri') {
      if (v === 0) this._call('light', 'turn_off', { entity_id: id });
      else this._call('light', 'turn_on', { entity_id: id, brightness_pct: v });
    } else {
      this._call('light', 'turn_on', { entity_id: id, color_temp_kelvin: this._kelvin(id, v) });
    }
  }
}

customElements.define('ha-console-starter-card', HaConsoleStarterCard);
window.customCards = window.customCards || [];
window.customCards.push({ type: 'ha-console-starter-card', name: 'Home Assistant Console starter', description: 'Example card using the Home Assistant Console style' });
