// Screen-space HUD for the 3D view: planet tags, target pointer, prompts and flight readout.
import * as T from '../vendor/three.min.js';

export function createHud({ engine, locations, layer, onSelect, onPrompt, onLeave, statusOf, onHover }) {
  const $ = (id) => document.getElementById(id);
  const prompt = $('flightPrompt'), promptKey = $('flightPromptKey'), promptText = $('flightPromptText'), promptSub = $('flightPromptSub');
  const leave = $('leavePlanet'), speed = $('flightSpeed'), bar = $('flightBar'), help = $('flightHelp'), helpToggle = $('flightHelpToggle'), helpClose = $('flightHelpClose'), pointer = $('targetPointer');
  const S = engine.state, p = new T.Vector3(), s = {};

  const tags = locations.map((loc) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'planet-tag';
    el.dataset.id = loc.id;
    el.style.setProperty('--tag', engine.solar.byId(loc.id).look.atmosphere);
    el.innerHTML = `<strong>${loc.mapLabel}</strong><small>${loc.destSub}</small><em></em>`;
    el.setAttribute('aria-label', `Travel to ${loc.mapLabel}`);
    el.addEventListener('click', () => { el.blur(); onSelect(loc.id); });
    el.addEventListener('pointerenter', (e) => onHover(loc, e));
    el.addEventListener('pointermove', (e) => onHover(loc, e));
    el.addEventListener('pointerleave', () => onHover(null));
    layer.appendChild(el);
    return { el, loc, range: el.querySelector('em'), planet: engine.solar.byId(loc.id), shown: null };
  });
  const me = document.createElement('div');
  me.className = 'explorer-tag';
  me.innerHTML = '<span></span>You are here';
  layer.appendChild(me);

  const set = (el, key, v) => { if (el[key] !== v) el[key] = v; };
  const show = (el, on) => { if (el.classList.contains('on') !== on) { el.classList.toggle('on', on); el.setAttribute('aria-hidden', on ? 'false' : 'true'); if ('tabIndex' in el && el.tagName === 'BUTTON') el.tabIndex = on ? 0 : -1; } };

  function setHelp(open) {
    show(help, open);
    helpToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  helpToggle.addEventListener('click', () => { setHelp(!help.classList.contains('on')); helpToggle.blur(); });
  helpClose.addEventListener('click', () => setHelp(false));
  leave.addEventListener('click', () => { leave.blur(); onLeave(); });
  prompt.addEventListener('click', () => { prompt.blur(); onPrompt(); });

  let clock = 0;
  return {
    toggleHelp(force) { setHelp(typeof force === 'boolean' ? force : !help.classList.contains('on')); },
    get helpOpen() { return help.classList.contains('on'); },
    update(dt, { panelOpen }) {
      const inSpace = (S.phase === 'space' && S.ov < 0.5) || S.ov > 0.55;
      clock += dt;
      const slow = clock > 0.15;
      if (slow) clock = 0;
      let targetOff = null;
      for (const t of tags) {
        const pl = t.planet, r = pl.radius * pl.group.scale.x;
        const dist = pl.pos.distanceTo(engine.flight.pos);
        p.copy(engine.camera.up).setY(Math.max(0.4, engine.camera.up.y)).normalize().multiplyScalar(r * 1.12);
        if (S.ov > 0.5) p.set(0, 0, -r * 1.5);
        p.add(pl.pos);
        const front = engine.project(p, s);
        const inside = front && s.x > 40 && s.x < S.w - 40 && s.y > 46 && s.y < S.h - 20;
        const on = inSpace && inside && !(S.near === pl && S.ov === 0) && (S.ov > 0 || S.phase === 'space');
        if (t.shown !== on) { t.shown = on; t.el.classList.toggle('on', on); t.el.tabIndex = on ? 0 : -1; }
        if (on) t.el.style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px) translate(-50%, -100%)`;
        if (slow) {
          set(t.range, 'textContent', S.ov > 0.5 ? '' : `${Math.max(0, Math.round((dist - pl.radius) / 2))} u`);
          const st = statusOf(t.loc);
          if (t.el.dataset.status !== st) t.el.dataset.status = st;
          t.el.classList.toggle('target', S.target === t.loc.id);
        }
        if (S.target === t.loc.id && S.phase === 'space' && S.ov === 0 && !inside && S.near !== pl) targetOff = pl;
      }

      if (targetOff) {
        const front = engine.project(targetOff.pos, s);
        const cx = S.w / 2 - S.offX, cy = S.h / 2;
        let dx = s.x - cx, dy = s.y - cy;
        if (!front) { dx = -dx; dy = -dy; }
        const k = Math.min((S.w * 0.24) / (Math.abs(dx) || 1), (S.h * 0.3) / (Math.abs(dy) || 1));
        pointer.style.transform = `translate(${cx + dx * k}px, ${cy + dy * k}px) rotate(${Math.atan2(dy, dx)}rad)`;
      }
      pointer.classList.toggle('on', !!targetOff);

      const meOn = S.ov > 0.55;
      if (meOn) { engine.project(S.interior ? engine.solar.byId(S.planet.id).pos : engine.flight.pos, s); me.style.transform = `translate(${s.x}px, ${s.y}px) translate(-50%, 10px)`; }
      me.classList.toggle('on', meOn);
      if (!slow) return;

      // contextual prompt
      let key = '', text = '', sub = '';
      if (S.ov === 0) {
        if (S.phase === 'space' && S.auto) { text = `Flying to ${name(S.auto.id)}`; sub = 'Steer at any time to take back control'; }
        else if (S.phase === 'space' && S.near) { key = 'E'; text = `Enter ${name(S.near.id)}`; sub = 'Press E, or fly straight into the atmosphere'; }
        else if (S.phase === 'inside' && S.tour) { text = `Flying to ${S.interior.boards[S.tour.i].station.title}`; sub = 'Steer at any time to take back control'; }
        else if (S.phase === 'inside' && S.board && !panelOpen) { key = 'E'; text = `Open ${S.board.station.title}`; sub = 'Full details'; }
        else if (S.phase === 'inside' && !panelOpen) { key = 'E'; text = 'Read everything here'; sub = 'Pick a place and fly to it'; }
      }
      set(promptKey, 'textContent', key);
      promptKey.hidden = !key;
      set(promptText, 'textContent', text);
      set(promptSub, 'textContent', sub);
      prompt.disabled = !key;
      show(prompt, !!text);
      show(leave, S.phase === 'inside' && S.ov === 0);
      const n = Math.max(engine.flight.speedN * 0.45, 0.45 * Math.min(1, engine.flight.speedN) + engine.flight.boostN * 0.55);
      bar.style.transform = `scaleX(${n.toFixed(3)})`;
      set(speed, 'textContent', String(Math.round(engine.flight.speed)));
    },
  };
  function name(id) { return locations.find((l) => l.id === id).mapLabel; }
}
