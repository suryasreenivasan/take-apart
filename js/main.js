import { Narrator } from './narrator.js';

const $ = id => document.getElementById(id);
const store = { get: k => { try { return localStorage.getItem('take-apart.' + k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem('take-apart.' + k, v); } catch {} } };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let reduced = store.get('motion') ? store.get('motion') === 'off' : calm;
// The 3D engine is large, so the gallery does not wait for it.
let engine; const loadEngine = () => engine ??= import('./engine.js').catch(err => { engine = null; throw err; });
if (location.hash.length > 2) loadEngine().catch(() => {}); // a direct link needs it straight away
const data = await fetch('data/scripts.json').then(r => { if (!r.ok) throw new Error(`scripts.json: ${r.status}`); return r.json(); }).catch(err => { startFailed(); throw err; });
const voice = new Narrator();
let viewer, object, timings, focus = null, words = [], loadId = 0, ready = false;

// ---------- gallery ----------
$('cards').replaceChildren(); $('cards').removeAttribute('aria-busy'); $('wait').textContent = '';
for (const o of data.objects) {
  const li = document.createElement('li'), n = o.parts.length;
  li.innerHTML = `<a href="#/${o.id}"><div class="pic"><img src="assets/thumbs/${o.id}.webp" alt="" loading="lazy"><img src="assets/thumbs/${o.id}-apart.webp" alt="" loading="lazy"></div><div class="words"><h2>${o.title}</h2><p>${o.tagline} ${n} parts.</p></div></a>`;
  $('cards').append(li);
}

// ---------- routing: #/object/part ----------
async function route() {
  const [, oid] = location.hash.split('/'), o = data.objects.find(x => x.id === oid);
  if (!o) {
    closePart(); viewer?.unload(); object = null; loadId++;
    $('viewer').hidden = true; $('gallery').hidden = false; document.documentElement.classList.remove('direct'); document.title = 'Take Apart: how everyday machines work, piece by piece'; return;
  }
  $('gallery').hidden = true; $('viewer').hidden = false; document.documentElement.classList.remove('direct');
  if (object === o && !ready) return; // still loading: the part in the address opens as soon as it is done
  if (object !== o && !await openObject(o)) return;
  const now = location.hash.split('/')[2], p = o.parts.find(x => x.id === now);
  if (p) openPart(p); else if (focus) closePart();
}
const go = pid => { location.hash = `#/${object.id}${pid ? '/' + pid : ''}`; };

async function openObject(o) {
  const mine = ++loadId; ready = false; closePart(); object = o; $('loading').className = ''; $('loading').lastElementChild.textContent = 'Setting up the bench'; $('extra').hidden = true;
  $('title').textContent = o.title; $('tagline').textContent = o.tagline; document.title = `${o.title} · Take Apart`;
  $('parts').classList.toggle('long', o.parts.length > 10);
  $('parts').replaceChildren(...o.parts.map(p => {
    const li = document.createElement('li'), b = document.createElement('button'); b.textContent = p.name; b.dataset.id = p.id;
    b.onclick = () => go(p.id); b.onmouseenter = b.onfocus = () => ready && viewer.setHover(p.id); b.onmouseleave = b.onblur = () => ready && viewer.setHover(null);
    li.append(b); return li;
  }));
  let arrived = false;
  try {
    if (!viewer && !document.createElement('canvas').getContext('webgl2')) { arrived = true; throw new Error('WebGL 2 is not available'); }
    const [{ Viewer }, mod, t] = await Promise.all([loadEngine(), import(`./objects/${o.id}.js`), fetch(`data/timings/${o.id}.json`).then(r => r.ok ? r.json() : {}).catch(() => ({}))]);
    if (mine !== loadId) return false;
    arrived = true; if (!viewer) startViewer(Viewer);
    timings = t; await viewer.load(mod.default); if (mine !== loadId) return false;
  } catch (err) {
    if (mine !== loadId) return false;
    console.error(err); $('loading').className = 'fail';
    $('loading').lastElementChild.textContent = !arrived ? 'This machine could not load. Check your connection, then reload the page.' : 'This machine could not be drawn. Take Apart needs WebGL 2: try updating your browser or turning on hardware acceleration.'; object = null; return false;
  }
  ready = true; resetExtras(); layout(); viewer.settle(); slider(0); $('loading').className = 'done';
  if (!reduced && !location.hash.split('/')[2]) setTimeout(() => { if (mine === loadId && !focus && viewer.eGoal === 0) apart(1); }, 1300);
  return true;
}

function startViewer(Viewer) {
  viewer = window.takeApart = new Viewer($('stage'), { reduced });
  $('motion').setAttribute('aria-pressed', viewer.motion); $('calm').hidden = !(calm && !store.get('motion'));
  const q = store.get('quality') || 'auto'; $('quality').value = q; quality(q);
  viewer.onpick = id => { if (id && id !== focus?.id) go(id); };
  viewer.onhover = (id, x, y) => {
    const t = $('tip'); $('stage').classList.toggle('hit', !!id); t.classList.toggle('on', !!id);
    document.querySelectorAll('#parts button').forEach(b => b.classList.toggle('hot', b.dataset.id === id));
    if (id) { t.textContent = object.parts.find(p => p.id === id).name; t.style.transform = `translate(${Math.min(x + 16, innerWidth - t.offsetWidth - 8)}px, ${y + 18}px)`; }
  };
  viewer.onframe = () => { extras(); if (viewer.e !== viewer.eGoal && !dragging) paint(viewer.e); };
  addEventListener('resize', layout);
}
function quality(q) { if (!viewer) return; viewer.studio.fx = 2; viewer.fixedTier = q !== 'auto'; viewer.studio.setTier(q === 'auto' ? (matchMedia('(pointer: coarse)').matches ? 'medium' : 'medium') : q); viewer.wake(); }

// Extra switches for machines that have them (the watch): slow motion and follow the power.
let said = '';
function extras() {
  const a = viewer.def?.api; if (!a) return;
  const s = a.now >= 0 && viewer.chain && !focus ? a.chain[a.now] : `Spring ${Math.round(a.sim.wound / 6.3 * 100)}% wound`;
  if ($('slow').getAttribute('aria-pressed') !== String(a.slowed)) $('slow').setAttribute('aria-pressed', a.slowed);
  if (s !== said) $('status').textContent = said = s;
}
function resetExtras() { $('extra').hidden = !viewer.def?.api; $('slow').setAttribute('aria-pressed', false); $('follow').setAttribute('aria-pressed', false); extras(); }
$('slow').onclick = () => { const a = viewer?.def?.api; if (!a) return; a.slow = !a.slowed; a.slowed = a.slow; extras(); viewer.wake(); };
$('follow').onclick = () => { const a = viewer?.def?.api; if (!a) return; const on = !viewer.chain; a.follow(on); viewer.setChain(on ? a.solid : null); $('follow').setAttribute('aria-pressed', on); if (on && viewer.eGoal < .5) apart(1); };

// Tell the camera how much of the screen the panels cover.
function layout() {
  if (!viewer) return;
  const small = matchMedia('(max-width: 860px), (max-aspect-ratio: 85/100)').matches, squat = matchMedia('(max-height: 500px) and (min-aspect-ratio: 1/1)').matches, h = innerHeight, w = innerWidth;
  viewer.setInsets(focus
    ? squat ? { l: 10, r: w * .48, t: 20, b: 20 } : small ? { l: 14, r: 14, t: $('extra').hidden ? 66 : 116, b: Math.min(h * .46, $('card').offsetHeight || h) + 14 } : { l: 30, r: 420, t: 70, b: 30 }
    : squat ? { l: 220, r: 10, t: 50, b: 70 } : small ? { l: 16, r: 16, t: $('extra').hidden ? 150 : 232, b: 150 } : { l: 285, r: 40, t: 70, b: 95 });
}

// ---------- slider ----------
let dragging = false;
function paint(v) { const s = $('slider'); s.value = Math.round(v * 1000); s.style.setProperty('--v', v * 100 + '%'); $('toggle').textContent = viewer.eGoal > .5 ? 'Put together' : 'Take apart'; s.setAttribute('aria-valuetext', `${Math.round(v * 100)}% apart`); }
function slider(v) { viewer.setExplode(v); paint(v); }
function apart(v) { dragging = false; viewer.playExplode(v); paint(viewer.e); }
$('slider').oninput = e => { if (!ready) return; dragging = true; slider(e.target.value / 1000); };
$('slider').onchange = () => { dragging = false; };
$('toggle').onclick = () => ready && apart(viewer.eGoal > .5 ? 0 : 1);

// ---------- one part ----------
function openPart(p) {
  if (focus === p) return;
  focus = p; $('viewer').classList.add('focused'); $('tip').classList.remove('on');
  const c = $('card'); c.hidden = true; void c.offsetWidth; c.hidden = false;
  $('count').textContent = `Part ${object.parts.indexOf(p) + 1} of ${object.parts.length}`;
  $('partname').textContent = p.name; $('partname').focus({ preventScroll: true });
  words = p.script.split(/\s+/).map((w, i) => { const s = document.createElement('span'); s.textContent = w; s.onclick = () => { const t = voice.timing?.s[i]; if (t !== undefined) { voice.seek(t); voice.play(); } }; return s; });
  $('script').replaceChildren(...words.flatMap(s => [s, ' '])); $('script').scrollTop = 0; $('progress').style.transform = 'scaleX(0)';
  layout(); viewer.setFocus(p.id);
  const t = timings[p.id]; if (t) { voice.load(t.audio, t); if (navigator.userActivation?.hasBeenActive ?? true) voice.play(); }
  playState();
}
function closePart() {
  if (!focus) return;
  const id = focus.id; focus = null; voice.stop(); $('card').hidden = true; $('viewer').classList.remove('focused');
  if (viewer?.root) { layout(); viewer.setFocus(null); if (viewer.eGoal < .5) apart(1); }
  document.querySelector(`#parts button[data-id="${id}"]`)?.focus({ preventScroll: true });
}
const hop = d => { const a = object.parts, i = a.indexOf(focus); go(a[(i + d + a.length) % a.length].id); };
function playState() { $('play').classList.toggle('on', !!voice.playing); $('playlabel').textContent = voice.playing ? 'Pause' : 'Play'; }
voice.onstate = playState;
let lastWord = null;
voice.onword = (i, frac) => {
  $('progress').style.transform = `scaleX(${frac})`;
  if (lastWord === words[i] && i >= 0 && i < words.length) return;
  words.forEach((s, k) => { s.classList.toggle('said', k < i); s.classList.toggle('now', k === i); }); lastWord = words[i];
  const s = words[i], box = $('script'); if (s && (s.offsetTop - box.offsetTop < box.scrollTop || s.offsetTop - box.offsetTop + 30 > box.scrollTop + box.clientHeight)) box.scrollTo({ top: s.offsetTop - box.offsetTop - 20, behavior: reduced ? 'auto' : 'smooth' });
};
$('back').onclick = () => go(null); $('prev').onclick = () => hop(-1); $('next').onclick = () => hop(1);
$('play').onclick = () => voice.toggle(); $('replay').onclick = () => { viewer.focusTime = 0; voice.replay(); };

// ---------- settings and keys ----------
function mute(v) { voice.muted = v; $('mute').setAttribute('aria-pressed', v); store.set('mute', v ? 1 : ''); }
mute(!!store.get('mute')); $('mute').onclick = () => mute(!voice.audio.muted);
function motion(on) { reduced = !on; if (viewer) { viewer.reduced = !on; viewer.setMotion(on); } store.set('motion', on ? 'on' : 'off'); $('motion').setAttribute('aria-pressed', on); $('calm').hidden = true; }
$('motion').onclick = () => motion(reduced);
$('calmgo').onclick = () => { motion(true); if (ready && viewer.eGoal < .5) apart(1); };
$('quality').onchange = e => { store.set('quality', e.target.value); quality(e.target.value); };
addEventListener('keydown', e => {
  if (!object || !ready || e.ctrlKey || e.metaKey || e.altKey) return;
  const tag = e.target.tagName, k = e.key.toLowerCase();
  if (k === 'escape' && focus) go(null);
  else if (tag === 'SELECT' || tag === 'INPUT') return;
  else if (k === ' ' && tag !== 'BUTTON' && tag !== 'A') { e.preventDefault(); focus ? voice.toggle() : $('toggle').click(); }
  else if (k === 'r' && focus) $('replay').click();
  else if (k === 's') $('mute').click();
  else if (k === 'm') $('motion').click();
  else if (e.target === $('stage') && k.startsWith('arrow')) { e.preventDefault(); orbit(k); }
  else if (e.target === $('stage') && (k === '+' || k === '=' || k === '-')) zoom(k === '-' ? 1.12 : .89);
});
function orbit(k) {
  const c = viewer.camera, t = viewer.controls.target, d = c.position.clone().sub(t); viewer.auto = false;
  const r = d.length(), a = Math.atan2(d.x, d.z) + (k === 'arrowleft' ? -.14 : k === 'arrowright' ? .14 : 0), b = Math.min(3, Math.max(.14, Math.acos(d.y / r) + (k === 'arrowup' ? -.12 : k === 'arrowdown' ? .12 : 0)));
  c.position.set(t.x + r * Math.sin(b) * Math.sin(a), t.y + r * Math.cos(b), t.z + r * Math.sin(b) * Math.cos(a)); viewer.wake();
}
function zoom(k) { const t = viewer.controls.target; viewer.auto = false; viewer.camera.position.sub(t).multiplyScalar(k).add(t); viewer.wake(); }
addEventListener('hashchange', route);
document.addEventListener('visibilitychange', () => { if (document.hidden && voice.playing) voice.pause(); });
route();
// Fetch the engine quietly once the gallery has settled, so the first machine opens quickly.
const early = () => loadEngine().catch(() => {}); document.readyState === 'complete' ? early() : addEventListener('load', early);
