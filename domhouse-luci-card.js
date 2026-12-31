/*
 * DomHouse Luci Card
 * Card Lovelace per "Centro Controllo Luci" (DomHouse.it)
 * Si auto-configura: basta scegliere il sensore Stato del gruppo
 * (sensor.luci_<gruppo>_stato) e tutte le altre entità vengono ricavate.
 *
 * Salvatore Lentini · DomHouse.it
 */

const DH_LUCI_VERSION = "1.2.2";

const DH_LUCI_DAYS = [
  ["lunedi", "L", "Lunedì"],
  ["martedi", "M", "Martedì"],
  ["mercoledi", "M", "Mercoledì"],
  ["giovedi", "G", "Giovedì"],
  ["venerdi", "V", "Venerdì"],
  ["sabato", "S", "Sabato"],
  ["domenica", "D", "Domenica"],
];

const DH_SVG = {
  bulb: `<path d="M9 18h6"/><path d="M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V16h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/>`,
  bulbOff: `<path d="M9 18h6"/><path d="M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V16h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/><path d="M3 3l18 18"/>`,
  clock: `<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>`,
  sunset: `<path d="M17 18a5 5 0 0 0-10 0"/><path d="M12 2v4M4.2 10.2l1.4 1.4M1 18h2M21 18h2M18.4 11.6l1.4-1.4M23 22H1"/>`,
  manual: `<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>`,
  sun: `<path d="M12 3v3M5.6 5.6l2.1 2.1M3 12h3M18 12h3M16.3 7.7l2.1-2.1"/><circle cx="12" cy="13" r="4"/>`,
  moon: `<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>`,
  history: `<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/>`,
  tune: `<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>`,
  phone: `<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/>`,
  list: `<line x1="9" y1="6" x2="20" y2="6"/><line x1="9" y1="12" x2="20" y2="12"/><line x1="9" y1="18" x2="20" y2="18"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>`,
  calendar: `<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>`,
  bell: `<path d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8"/><path d="M10.5 20a2 2 0 0 0 3 0"/>`,
};
const DH_CHEVRON = `<svg viewBox="0 0 24 24"><path fill="currentColor" d="M7.4 8.6L12 13.2l4.6-4.6L18 10l-6 6-6-6z"/></svg>`;
const svg = (name, size = 20) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${DH_SVG[name]}</svg>`;

function dhEsc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function dhNum(v) {
  const n = Math.round(Number(v) * 100) / 100;
  if (isNaN(n)) return "";
  return String(n).replace(".", ",");
}

function dhSign(v) {
  const t = dhNum(v);
  if (t === "") return "–";
  return `${Number(v) > 0 ? "+" : ""}${t}°`;
}

function dhSince(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d)) return "";
  const now = new Date();
  const hm = d.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" });
  if (d.toDateString() === now.toDateString()) return `dalle ${hm}`;
  const y = new Date(now);
  y.setDate(now.getDate() - 1);
  if (d.toDateString() === y.toDateString()) return `da ieri ${hm}`;
  return `dal ${d.toLocaleDateString("it-IT", { day: "2-digit", month: "2-digit" })}`;
}

/* ================================================================== CARD */
class DomHouseLuciCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._open = null; // inizializzato da config
    this._sig = "";
    this.shadowRoot.addEventListener("click", (e) => this._onClick(e));
    this.shadowRoot.addEventListener("change", (e) => this._onChange(e));
    this.shadowRoot.addEventListener("keydown", (e) => {
      const el = e.target.closest('[role="switch"][data-action]');
      if (el && el.tagName !== "BUTTON" && (e.key === " " || e.key === "Enter")) { e.preventDefault(); el.click(); }
    });
  }

  static getConfigElement() {
    return document.createElement("domhouse-luci-card-editor");
  }

  static getStubConfig(hass) {
    const ent = Object.keys(hass?.states || {}).find((e) => /^sensor\.luci_.+_stato$/.test(e));
    return { entity: ent || "sensor.luci_esterno_stato" };
  }

  setConfig(config) {
    if (!config || !config.entity) throw new Error("Scegli il sensore Stato del gruppo (sensor.luci_<gruppo>_stato)");
    this._config = { ...config };
    if (this._open === undefined || this._open === null) this._open = this._config.open_panel && this._config.open_panel !== "none" ? this._config.open_panel : null;
    this._sig = "";
    if (this._hass) this._render();
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._config) return;
    const sig = this._ids().map((id) => {
      const s = hass.states[id];
      return s ? s.state + s.last_updated : "-";
    }).join("|");
    if (sig === this._sig) return;
    // non ridisegnare mentre si sta modificando un orario
    const act = this.shadowRoot.activeElement;
    if (act && act.tagName === "INPUT") {
      this._pending = true;
      return;
    }
    this._sig = sig;
    this._render();
  }

  getCardSize() {
    return 4;
  }

  /* ----------------------------------------------------------- entità */
  get _base() {
    return this._config.entity.replace(/^sensor\./, "").replace(/_stato$/, "");
  }
  _id(domain, key) {
    return `${domain}.${this._base}_${key}`;
  }
  _s(id) {
    return this._hass?.states[id];
  }
  _on(id) {
    return this._s(id)?.state === "on";
  }
  _lights() {
    return this._s(this._config.entity)?.attributes?.luci_tutte || [];
  }
  _enableSwitch(lightId) {
    const prefix = `switch.${this._base}_abilita_`;
    return Object.keys(this._hass.states).find(
      (e) => e.startsWith(prefix) && this._hass.states[e].attributes?.luce === lightId
    );
  }
  _ids() {
    const b = (d, k) => this._id(d, k);
    const ids = [
      this._config.entity,
      b("switch", "programmazione_orario"),
      b("switch", "programmazione_sole"),
      b("switch", "notifica_push"),
      b("time", "orario_accensione"),
      b("time", "orario_spegnimento"),
      b("number", "elevazione_accensione"),
      b("number", "elevazione_spegnimento"),
      b("sensor", "ultima_azione"),
      ...DH_LUCI_DAYS.map(([k]) => b("switch", `giorno_${k}`)),
      "sun.sun",
    ];
    for (const l of this._lights()) ids.push(l.entity_id);
    return ids;
  }

  /* ----------------------------------------------------------- azioni */
  _call(domain, service, data) {
    this._hass.callService(domain, service, data);
  }

  _onClick(e) {
    const el = e.target.closest("[data-action]");
    if (!el) return;
    const a = el.dataset.action;
    const id = el.dataset.entity;
    if (a === "mode") {
      const m = el.dataset.mode;
      if (m === "orario") this._call("switch", "turn_on", { entity_id: this._id("switch", "programmazione_orario") });
      else if (m === "sole") this._call("switch", "turn_on", { entity_id: this._id("switch", "programmazione_sole") });
      else this._call("switch", "turn_off", { entity_id: [this._id("switch", "programmazione_orario"), this._id("switch", "programmazione_sole")] });
    } else if (a === "switch") {
      if (this._s(id)) this._call("switch", this._on(id) ? "turn_off" : "turn_on", { entity_id: id });
    } else if (a === "light") {
      this._call("homeassistant", "toggle", { entity_id: id });
    } else if (a === "press") {
      this._call("button", "press", { entity_id: id });
    } else if (a === "step") {
      const cur = Number(this._s(id)?.state);
      if (!isNaN(cur)) {
        const v = Math.max(-20, Math.min(90, Math.round((cur + Number(el.dataset.delta)) * 10) / 10));
        this._call("number", "set_value", { entity_id: id, value: v });
      }
    } else if (a === "section") {
      const k = el.dataset.sec;
      this._open = this._open === k ? null : k;
      this._render();
    } else if (a === "more") {
      const ev = new Event("hass-more-info", { bubbles: true, composed: true });
      ev.detail = { entityId: id };
      this.dispatchEvent(ev);
    }
  }

  _onChange(e) {
    const el = e.target;
    if (el.dataset.action === "num") {
      const v = parseFloat(String(el.value).replace(",", ".").trim());
      if (!isNaN(v)) {
        const val = Math.max(-20, Math.min(90, Math.round(v * 100) / 100));
        el.value = dhNum(val);
        this._call("number", "set_value", { entity_id: el.dataset.entity, value: val });
      } else {
        el.value = dhNum(this._s(el.dataset.entity)?.state);
      }
      el.blur();
    }
    if (el.dataset.action === "time" && el.value) {
      const t = el.value.length === 5 ? `${el.value}:00` : el.value;
      this._call("time", "set_value", { entity_id: el.dataset.entity, time: t });
      el.blur();
    }
    if (this._pending) {
      this._pending = false;
      this._sig = "";
      setTimeout(() => this.hass = this._hass, 50);
    }
  }

  /* ----------------------------------------------------------- render */
  _render() {
    if (!this._config || !this._hass) return;
    const st = this._s(this._config.entity);
    if (!st) {
      this.shadowRoot.innerHTML = `${this._style()}<ha-card><div class="warn">⚠️ Entità <b>${dhEsc(this._config.entity)}</b> non trovata.<br>Verifica che il Centro Controllo Luci sia installato.</div></ha-card>`;
      return;
    }

    const at = st.attributes || {};
    const lights = this._lights().map((l) => {
      const ls = this._s(l.entity_id);
      return { ...l, on: ls?.state === "on", unav: !ls || ls.state === "unavailable", since: dhSince(ls?.last_changed), nome: ls?.attributes?.friendly_name || l.nome };
    });
    const total = lights.length;
    const onCount = lights.filter((l) => l.on).length;
    const enabledCount = lights.filter((l) => l.abilitata).length;
    const anyOn = onCount > 0;
    const name = this._config.name || at.gruppo || "Luci";

    const timeMode = this._on(this._id("switch", "programmazione_orario"));
    const sunMode = this._on(this._id("switch", "programmazione_sole"));
    const mode = timeMode ? "orario" : sunMode ? "sole" : "off";
    const modeTxt = { orario: "Orario", sole: "Sole", off: "Manuale" }[mode];
    const stateTxt = st.state === "non_disponibili" ? "Non disponibili" : onCount === 0 ? "Spente" : `${onCount}/${total} accese`;

    const tOnId = this._id("time", "orario_accensione");
    const tOffId = this._id("time", "orario_spegnimento");
    const tOn = (this._s(tOnId)?.state || "").slice(0, 5);
    const tOff = (this._s(tOffId)?.state || "").slice(0, 5);
    const eOnId = this._id("number", "elevazione_accensione");
    const eOffId = this._id("number", "elevazione_spegnimento");
    const eOn = this._s(eOnId)?.state;
    const eOff = this._s(eOffId)?.state;
    const info = mode === "sole" ? [`sotto ${dhSign(eOn)}`, `sopra ${dhSign(eOff)}`]
      : mode === "orario" ? [tOn || "–", tOff || "–"] : ["–", "–"];
    const todayOn = at.giorno_attivo === true && mode !== "off";

    // Ultima azione
    let lastTxt = "Nessuna azione registrata";
    const la = this._s(this._id("sensor", "ultima_azione"));
    if (la && la.state && !["unknown", "unavailable"].includes(la.state)) {
      const d = new Date(la.state);
      if (!isNaN(d)) {
        const verb = la.attributes?.tipo === "spegnimento" ? "Spente" : "Accese";
        const sameDay = d.toDateString() === new Date().toDateString();
        const hm = d.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" });
        const when = sameDay ? `alle ${hm}` : `il ${d.toLocaleDateString("it-IT", { day: "2-digit", month: "2-digit" })} alle ${hm}`;
        lastTxt = `${verb} ${when}${la.attributes?.modalita ? ` · ${la.attributes.modalita}` : ""}`;
      }
    }

    const sun = this._s("sun.sun");
    const elev = sun?.attributes?.elevation;
    const elevTxt = elev == null ? "–" : `${dhSign(Math.round(elev * 10) / 10).replace(".", ",")} ${sun.attributes.rising ? "in salita" : "in discesa"}`;

    const nDays = DH_LUCI_DAYS.filter(([k]) => this._on(this._id("switch", `giorno_${k}`))).length;
    const pushId = this._id("switch", "notifica_push");
    const push = this._on(pushId);

    // ---------------- barra pulsanti (stile Battery Card) ----------------
    const btns = [
      { k: "luci", icon: "list", t: "Luci", badge: onCount },
      { k: "prog", icon: mode === "sole" ? "sunset" : "clock", t: mode === "sole" ? "Soglie sole" : "Orari" },
      { k: "giorni", icon: "calendar", t: "Giorni" },
      { k: "notifiche", icon: "bell", t: "Notifiche" },
    ];
    if (this._open && !btns.some((b) => b.k === this._open)) this._open = null;
    const acts = btns.map((b) => `
      <button class="act" type="button" data-action="section" data-sec="${b.k}" aria-expanded="${this._open === b.k}" title="${b.t}" aria-label="${b.t}">
        ${svg(b.icon, 16)}${b.badge ? `<span class="badge">${b.badge > 99 ? "99+" : b.badge}</span>` : ""}
      </button>`).join("");

    // ---------------- pannelli ----------------
    let panel = "";
    if (this._open === "luci") {
      const rows = lights.map((l) => {
        const enId = this._enableSwitch(l.entity_id);
        return `
        <div class="lrow ${l.abilitata ? "" : "dim"}">
          <button class="bulb ${l.on ? "on" : ""}" data-action="light" data-entity="${dhEsc(l.entity_id)}" aria-label="${l.on ? "Spegni" : "Accendi"} ${dhEsc(l.nome)}" ${l.unav ? "disabled" : ""}>${svg("bulb", 18)}</button>
          <div class="lname" data-action="more" data-entity="${dhEsc(l.entity_id)}">
            <span class="n">${dhEsc(l.nome)}</span>
            <span class="s ${l.on ? "on" : ""}">${l.unav ? "non disp." : l.on ? (l.since || "accesa") : "spenta"}</span>
          </div>
          ${enId ? `<button class="pchip ${l.abilitata ? "on" : ""}" data-action="switch" data-entity="${enId}" title="${l.abilitata ? "Programmata" : "Esclusa"}" aria-label="${l.abilitata ? "Escludi" : "Includi"} ${dhEsc(l.nome)} dalla programmazione">${svg("clock", 16)}</button>` : ""}
        </div>`;
      }).join("");
      panel = `<p class="ptitle">Luci · ${onCount}/${total} accese · ${enabledCount} programmate</p>
        <div class="list">${rows || `<div class="empty">Nessuna luce nel gruppo</div>`}</div>
        <p class="hint">Tocca la lampadina per accendere/spegnere. L'orologio blu indica che la luce segue la programmazione.</p>`;
    } else if (this._open === "prog") {
      if (mode === "sole") {
        const field = (id, val, label) => `<label class="nbox"><input type="text" inputmode="decimal" value="${dhNum(val)}" data-action="num" data-entity="${id}" aria-label="${label}"><small>°</small></label>`;
        const arrow = sun?.attributes?.rising ? "↑" : "↓";
        const elevShort = elev == null ? "–" : `${dhNum(Math.round(elev * 10) / 10)}° ${arrow}`;
        panel = `<p class="ptitle">Elevazione sole</p>
          <div class="srow"><span>Elevazione sera</span>${field(eOnId, eOn, "Elevazione sera")}</div>
          <div class="srow"><span>Elevazione mattina</span>${field(eOffId, eOff, "Elevazione mattina")}</div>
          <div class="srow"><span>Sole ora</span><b class="now">${elevShort}</b></div>
          <p class="hint">Sera: accende quando il sole scende sotto il valore. Mattina: spegne quando il sole sale sopra. Accetta decimali (es. -1,67).</p>`;
      } else {
        panel = `<p class="ptitle">Orari programmazione</p>
          <div class="times">
            <label class="tbox"><small>Accensione</small><input type="time" value="${tOn}" data-action="time" data-entity="${tOnId}"></label>
            <label class="tbox"><small>Spegnimento</small><input type="time" value="${tOff}" data-action="time" data-entity="${tOffId}"></label>
          </div>
          ${mode === "off" ? `<p class="hint">Modalità manuale: gli orari si applicano quando attivi "Orario".</p>` : ""}`;
      }
    } else if (this._open === "giorni") {
      const days = DH_LUCI_DAYS.map(([k, l, full]) => {
        const id = this._id("switch", `giorno_${k}`);
        const on = this._on(id);
        return `<button class="day ${on ? "on" : ""}" data-action="switch" data-entity="${id}" aria-label="${full}" aria-pressed="${on}">${l}</button>`;
      }).join("");
      panel = `<p class="ptitle">Giorni programmati · ${nDays === 7 ? "tutti" : `${nDays}/7`}</p>
        <div class="days">${days}</div>
        <p class="hint">Valgono sia per la programmazione oraria che per quella del sole.</p>`;
    } else if (this._open === "notifiche") {
      panel = `<p class="ptitle">Notifiche</p>
        <div class="chan" role="switch" tabindex="0" aria-checked="${push}" data-action="switch" data-entity="${pushId}">
          ${svg("phone", 20)}<span class="cl">Notifica push</span><span class="sw"></span>
        </div>
        <p class="hint">Ultima azione: <b>${dhEsc(lastTxt)}</b></p>`;
    }

    this.shadowRoot.innerHTML = `${this._style()}
    <ha-card>
      <div class="head">
        <div class="ico ${anyOn ? "on" : ""}" data-action="more" data-entity="${dhEsc(this._config.entity)}">${svg("bulb", 22)}</div>
        <div class="title" data-action="more" data-entity="${dhEsc(this._config.entity)}">
          <div class="name">${dhEsc(name)}</div>
          <div class="status ${anyOn ? "on" : ""}">${stateTxt} · ${modeTxt}</div>
        </div>
        <button class="qbtn on" data-action="press" data-entity="${this._id("button", "accendi")}" aria-label="Accendi luci programmate" title="Accendi">${svg("bulb", 20)}</button>
        <button class="qbtn" data-action="press" data-entity="${this._id("button", "spegni")}" aria-label="Spegni luci programmate" title="Spegni">${svg("bulbOff", 20)}</button>
      </div>

      <div class="body">
        <div class="segs">
          <button class="seg ${mode === "orario" ? "on orario" : ""}" data-action="mode" data-mode="orario" aria-pressed="${mode === "orario"}">${svg("clock", 15)}Orario</button>
          <button class="seg ${mode === "sole" ? "on sole" : ""}" data-action="mode" data-mode="sole" aria-pressed="${mode === "sole"}">${svg("sunset", 15)}Sole</button>
          <button class="seg ${mode === "off" ? "on off" : ""}" data-action="mode" data-mode="off" aria-pressed="${mode === "off"}">${svg("manual", 15)}Manuale</button>
        </div>
        <div class="info">
          <span><i class="amber">${svg("sun", 15)}</i><b>${info[0]}</b></span>
          <span><i class="indigo">${svg("moon", 15)}</i><b>${info[1]}</b></span>
          <span class="sp"></span>
          <span class="tag ${todayOn ? "on" : ""}">${todayOn ? "Oggi attivo" : "Oggi no"}</span>
        </div>
      </div>

      <div class="actions" role="toolbar" aria-label="Sezioni" style="grid-template-columns:repeat(${btns.length},1fr)">${acts}</div>
      ${panel ? `<div class="panel">${panel}</div>` : ""}
    </ha-card>`;
  }

  _style() {
    return `<style>
      :host { --dh-amber: #f9a825; --dh-blue: #039be5; --dh-accent: var(--domhouse-accent, #039be5);
              --dh-chip: color-mix(in srgb, var(--secondary-text-color) 9%, transparent);
              --dh-line: var(--divider-color, rgba(127,127,127,.25)); --dh-edge: var(--divider-color, #c2cec8); }
      ha-card { overflow: hidden; }
      .warn { padding: 16px; color: var(--error-color, #db4437); line-height: 1.5; }
      button { font: inherit; color: inherit; cursor: pointer; border: none; background: none; padding: 0; }
      button:disabled { opacity: .45; cursor: default; }
      :focus-visible { outline: 2px solid var(--dh-accent); outline-offset: 2px; }

      .head { display: flex; align-items: center; gap: 10px; padding: 14px 14px 4px; }
      .ico { width: 40px; height: 40px; flex: none; border-radius: 11px; display: grid; place-items: center; cursor: pointer;
             color: var(--secondary-text-color); background: var(--dh-chip); transition: all .3s; }
      .ico.on { color: var(--dh-amber); background: rgba(253,216,53,.22); box-shadow: 0 0 12px rgba(253,216,53,.45); }
      .title { flex: 1; min-width: 0; cursor: pointer; }
      .name { font-size: 17px; font-weight: 700; line-height: 1.2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .status { font-size: 12.5px; color: var(--secondary-text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .status.on { color: var(--dh-amber); }
      .qbtn { width: 36px; height: 36px; flex: none; border-radius: 10px; display: grid; place-items: center;
              background: var(--dh-chip); color: var(--secondary-text-color); }
      .qbtn.on { background: rgba(253,216,53,.22); color: var(--dh-amber); }
      .qbtn:active, .seg:active, .day:active, .bulb:active { transform: scale(.94); }

      .body { display: flex; flex-direction: column; gap: 10px; padding: 8px 14px 0; }
      .segs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 3px; padding: 3px; border-radius: 10px; background: var(--dh-chip); }
      .seg { height: 32px; border-radius: 8px; display: flex; align-items: center; justify-content: center; gap: 5px;
             font-size: 13px; font-weight: 500; color: var(--secondary-text-color); transition: all .2s; }
      .seg.on { background: var(--ha-card-background, var(--card-background-color, #fff)); box-shadow: 0 1px 2px rgba(0,0,0,.18); font-weight: 600; color: var(--primary-text-color); }
      .seg.on.orario { color: var(--dh-blue); }
      .seg.on.sole { color: var(--dh-amber); }
      .info { display: flex; align-items: center; gap: 12px; font-size: 13px; color: var(--secondary-text-color); }
      .info span { display: flex; align-items: center; gap: 4px; }
      .info i { display: flex; } .info b { color: var(--primary-text-color); font-weight: 600; }
      .info .sp { flex: 1; }
      .amber { color: var(--dh-amber); } .indigo { color: #5c6bc0; }
      .tag { padding: 2px 8px; border-radius: 20px; font-weight: 500; font-size: 12px; background: var(--dh-chip); white-space: nowrap; }
      .tag.on { background: rgba(3,155,229,.14); color: #0288d1; }

      /* barra pulsanti: identica alla Battery Card */
      .actions { display: grid; gap: 6px; padding: 10px 14px 12px; }
      .act { height: 32px; display: grid; place-items: center; border: 1px solid var(--dh-line); border-radius: 9px; background: transparent;
             color: var(--primary-text-color); cursor: pointer; position: relative; padding: 0; }
      .act svg { width: 16px; height: 16px; }
      .act:hover { border-color: color-mix(in srgb, var(--dh-accent) 55%, var(--dh-line)); }
      .act[aria-expanded="true"] { border-color: var(--dh-accent); color: var(--dh-accent); background: color-mix(in srgb, var(--dh-accent) 10%, transparent); }
      .act .badge { position: absolute; top: 2px; right: 4px; min-width: 13px; height: 13px; padding: 0 3px; border-radius: 999px;
                    background: var(--dh-amber); color: #3e2a00; font-size: 9px; font-weight: 700; display: grid; place-items: center; line-height: 1; }

      .panel { border-top: 1px solid var(--dh-line); padding: 14px 16px 16px; animation: reveal .18s ease; }
      @keyframes reveal { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: none; } }
      .ptitle { font-size: 11px; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; color: var(--secondary-text-color); margin: 0 0 10px; }
      .hint { font-size: 12.5px; color: var(--secondary-text-color); margin: 10px 0 0; }
      .empty { padding: 10px 0; text-align: center; color: var(--secondary-text-color); font-size: 13px; }

      .list { display: flex; flex-direction: column; margin: 0 -6px; }
      .lrow { display: flex; align-items: center; gap: 10px; padding: 4px 6px; border-radius: 10px; }
      .lrow:hover { background: color-mix(in srgb, var(--primary-text-color) 4%, transparent); }
      .bulb { width: 34px; height: 34px; flex: none; border-radius: 50%; display: grid; place-items: center;
              background: var(--dh-chip); color: var(--secondary-text-color); transition: all .25s; }
      .bulb.on { background: rgba(253,216,53,.22); color: var(--dh-amber); }
      .lname { flex: 1; min-width: 0; display: flex; align-items: baseline; gap: 6px; cursor: pointer; }
      .lrow.dim .lname { opacity: .55; }
      .lname .n { font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .lname .s { font-size: 11.5px; color: var(--secondary-text-color); white-space: nowrap; }
      .lname .s.on { color: var(--dh-amber); }
      .pchip { width: 32px; height: 32px; flex: none; border-radius: 50%; display: grid; place-items: center;
               border: 1px solid var(--dh-line); color: var(--secondary-text-color); }
      .pchip.on { background: rgba(3,155,229,.14); border-color: transparent; color: #0288d1; }

      .times { display: grid; grid-template-columns: minmax(0,1fr) minmax(0,1fr); gap: 10px; }
      .tbox { border: 1px solid var(--dh-line); border-radius: 12px; padding: 10px 12px; display: flex; flex-direction: column; gap: 4px; min-width: 0; overflow: hidden; cursor: pointer; }
      .tbox small { font-size: 11px; color: var(--secondary-text-color); text-transform: uppercase; letter-spacing: .06em; font-weight: 600; }
      .tbox input { -webkit-appearance: none; appearance: none; display: block; width: 100%; min-width: 0; box-sizing: border-box; margin: 0;
                    font: inherit; font-size: 20px; font-weight: 700; line-height: 1.2; border: 0; outline: 0; background: transparent;
                    color: var(--primary-text-color); padding: 0; font-variant-numeric: tabular-nums; color-scheme: light dark; cursor: pointer; }
      .tbox input::-webkit-calendar-picker-indicator { opacity: .55; cursor: pointer; margin-left: 4px; }
      .tbox:focus-within { border-color: var(--dh-accent); }

      .srow { display: flex; align-items: center; gap: 10px; font-size: 14px; padding: 3px 0; }
      .srow span { flex: 1; }
      .srow b { width: 44px; text-align: center; font-size: 16px; font-variant-numeric: tabular-nums; }
      .nbox { display: flex; align-items: center; gap: 6px; }
      .nbox input { width: 84px; box-sizing: border-box; padding: 8px 10px; border-radius: 10px; border: 1px solid var(--dh-line);
                    background: var(--dh-chip); color: var(--primary-text-color); font: inherit; font-size: 16px; text-align: right;
                    font-variant-numeric: tabular-nums; outline: none; }
      .nbox input:focus { border-color: var(--dh-accent); }
      .nbox small { font-size: 13px; color: var(--secondary-text-color); }
      .srow .now { width: auto; font-size: 15px; }
      .step { width: 32px; height: 32px; border-radius: 50%; border: 1px solid var(--dh-line); font-size: 16px; }

      .days { display: grid; grid-template-columns: repeat(7, 1fr); gap: 5px; }
      .day { height: 34px; border-radius: 9px; font-size: 13px; font-weight: 600; border: 1px solid var(--dh-line); color: var(--secondary-text-color); }
      .day.on { background: var(--dh-blue); border-color: var(--dh-blue); color: #fff; }

      .chan { display: flex; align-items: center; gap: 12px; padding: 6px 2px; cursor: pointer; user-select: none; border-radius: 10px; }
      .chan svg { color: var(--secondary-text-color); }
      .chan .cl { flex: 1; font-size: 14.5px; }
      .sw { width: 38px; height: 22px; border-radius: 999px; background: color-mix(in srgb, var(--secondary-text-color) 45%, transparent); position: relative; transition: background .18s; flex: none; }
      .sw::after { content: ""; position: absolute; top: 2px; left: 2px; width: 18px; height: 18px; border-radius: 50%; background: #fff; box-shadow: 0 1px 2px rgba(0,0,0,.3); transition: transform .18s; }
      .chan[aria-checked="true"] .sw { background: var(--dh-accent); }
      .chan[aria-checked="true"] .sw::after { transform: translateX(16px); }
      @media (prefers-reduced-motion: reduce) { * { transition: none !important; animation: none !important; } }
    </style>`;
  }
}

/* ================================================================ EDITOR */
const DH_LUCI_SCHEMA = [
  {
    name: "entity",
    required: true,
    selector: { entity: { filter: { integration: "centro_controllo_luci", domain: "sensor", device_class: "enum" } } },
  },
  { name: "name", selector: { text: {} } },
  {
    name: "open_panel",
    selector: { select: { mode: "dropdown", options: [
      { value: "none", label: "Nessuno (card chiusa)" },
      { value: "luci", label: "Luci" },
      { value: "prog", label: "Orari / Soglie sole" },
      { value: "giorni", label: "Giorni" },
      { value: "notifiche", label: "Notifiche" },
    ] } },
  },
];

const DH_LUCI_LABELS = {
  entity: "Gruppo luci (sensore Stato del Centro Controllo Luci)",
  name: "Nome (vuoto = nome del gruppo)",
  open_panel: "Pannello aperto all'avvio",
};

class DomHouseLuciCardEditor extends HTMLElement {
  setConfig(config) {
    this._config = { open_panel: "none", ...config };
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    if (this._form) this._form.hass = hass;
  }

  _render() {
    if (!this._form) {
      this._form = document.createElement("ha-form");
      this._form.computeLabel = (s) => DH_LUCI_LABELS[s.name] || s.name;
      this._form.addEventListener("value-changed", (e) => {
        e.stopPropagation();
        this.dispatchEvent(new CustomEvent("config-changed", {
          detail: { config: { type: "custom:domhouse-luci-card", ...e.detail.value } },
          bubbles: true,
          composed: true,
        }));
      });
      this.appendChild(this._form);

      const credit = document.createElement("div");
      credit.style.cssText = "margin-top:16px;font-size:12px;color:var(--secondary-text-color);text-align:center;";
      credit.innerHTML = `Salvatore Lentini · <a href="https://www.domhouse.it" target="_blank" rel="noopener" style="color:var(--primary-color)">DomHouse.it</a> · v${DH_LUCI_VERSION}`;
      this.appendChild(credit);
    }
    this._form.schema = DH_LUCI_SCHEMA;
    this._form.data = this._config;
    if (this._hass) this._form.hass = this._hass;
  }
}

/* ============================================================== REGISTRO */
if (!customElements.get("domhouse-luci-card")) {
  customElements.define("domhouse-luci-card", DomHouseLuciCard);
}
if (!customElements.get("domhouse-luci-card-editor")) {
  customElements.define("domhouse-luci-card-editor", DomHouseLuciCardEditor);
}

window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === "domhouse-luci-card")) {
  window.customCards.push({
    type: "domhouse-luci-card",
    name: "DomHouse Luci Card",
    description: "Centro Controllo Luci — gruppi di luci programmati a orario o elevazione sole (DomHouse.it)",
    preview: true,
    documentationURL: "https://github.com/SalvatoreITA/domhouse-luci-card",
  });
}

console.info(
  `%c DOMHOUSE LUCI CARD %c v${DH_LUCI_VERSION} `,
  "color:#fff;background:#f9a825;font-weight:700;border-radius:4px 0 0 4px;padding:2px 4px",
  "color:#f9a825;background:#fff;font-weight:700;border-radius:0 4px 4px 0;padding:2px 4px;border:1px solid #f9a825"
);
