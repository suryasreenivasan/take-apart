"""Checks every object.   python dev/test.py [object ...]
Files: script, audio, timings and captions agree.  Browser: every part can be clicked (real ray casts in the
exploded view, desktop and phone shapes), captions match, and slider 0 puts every part back exactly."""
import json, subprocess, sys, threading, time
from pathlib import Path
from shot import serve, open_object
from cdp import Browser
from make_audio import digest
ROOT = Path(__file__).resolve().parent.parent
OBJECTS = [o for o in json.loads((ROOT / "data/scripts.json").read_text(encoding="utf-8"))["objects"] if not sys.argv[1:] or o["id"] in sys.argv[1:]]
bad = []; good = [0]
def check(ok, what):
    if ok: good[0] += 1
    else: bad.append(what); print("  FAIL", what)

def files():
    for o in OBJECTS:
        T = json.loads((ROOT / f"data/timings/{o['id']}.json").read_text(encoding="utf-8"))
        check([p["id"] for p in o["parts"]] == list(T), f"{o['id']}: timings list the same parts as the scripts")
        for k in ("", "-apart"): check((ROOT / f"assets/thumbs/{o['id']}{k}.webp").exists(), f"{o['id']}: thumbnail{k}")
        for p in o["parts"]:
            n = f"{o['id']}/{p['id']}"; t = T[p["id"]]; words = p["script"].split(); s = t["s"]
            check(len(s) == len(words), f"{n}: one time per caption word ({len(s)} vs {len(words)})")
            check(all(a <= b for a, b in zip(s, s[1:])) and s[-1] < t["dur"], f"{n}: times run forward and end inside the audio")
            check(max(b - a for a, b in zip(s, s[1:])) < 2.5, f"{n}: no long gap between words")
            check(t["hash"] == digest(p["script"], t["voice"]), f"{n}: audio was made from the current script")
            check(14 <= t["dur"] <= 26, f"{n}: length {t['dur']} s")
            r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(ROOT / t["audio"])], capture_output=True, text=True)
            check(r.returncode == 0 and abs(float(r.stdout) - t["dur"]) < .25, f"{n}: mp3 is as long as its timings say")

PICK = """(() => { const v = takeApart, out = {}; v.setMotion(false); v.setExplode(1); v.freshView = true; v.place(); v.settle();
  const W = v.studio.w, H = v.studio.h, left = new Set(v.parts.map(p => p.id));
  // aim at points on each part first, then sweep the whole screen for any part still missing
  const q = v.camera.position.clone(), tryAt = (x, y) => { const id = v.pick(x, y); if (id && left.delete(id)) out[id] = [x, y]; };
  for (const p of v.parts) { const mesh = []; p.obj.traverse(o => o.isMesh && !o.userData.fx && mesh.push(o));
    for (let i = 0; i < 90 && left.has(p.id); i++) { const g = mesh[i % mesh.length], P = g.geometry.attributes.position; q.fromBufferAttribute(P, (i * 7919) % P.count).applyMatrix4(g.matrixWorld).project(v.camera); tryAt((q.x + 1) / 2 * W, (1 - q.y) / 2 * H); } }
  for (const n of [40, 90]) for (let i = 0; i < n; i++) for (let j = 0; j < n && left.size; j++) tryAt((i + .5) / n * W, (j + .5) / n * H);
  return out; })()"""
HOME = """(() => { const v = takeApart; v.setExplode(0); v.settle(); v.step(.016);
  return v.parts.filter(p => !p.obj.position.equals(p.home) || p.op !== 1 || p.mats.some(m => m.opacity !== m.userData.opacity)).map(p => p.id); })()"""

SIZES = [(1280, 800), (390, 844)]

def first_paint(b, base):
    """What shows before, or without, the scripts."""
    from PIL import Image
    html = (ROOT / "index.html").read_text(encoding="utf-8"); im = ROOT / "docs/share.jpg"
    check(html.count('class="ph"') == len(json.loads((ROOT / "data/scripts.json").read_text(encoding="utf-8"))["objects"]), "one placeholder card per machine")
    check('content="https://suryasreenivasan.github.io/take-apart/docs/share.jpg"' in html and Image.open(im).size == (1200, 630) and im.stat().st_size < 300_000, "share picture is linked, 1200x630 and under 300 KB")
    shown = "[...document.querySelectorAll('main')].filter(m => getComputedStyle(m).display !== 'none').map(m => m.id).join()"
    b.page("Network.enable"); b.page("Network.setCacheDisabled", {"cacheDisabled": True}); b.page("Network.setBlockedURLs", {"urls": ["*js/main.js*"]})
    for link, screen, words in (("", "gallery", "#wait"), ("#/watch", "viewer", "#loading.fail p")):
        b.page("Page.navigate", {"url": f"{base}index.html?blocked{link[2:]}{link}"}); b.wait_for(f"/could not load/.test(document.querySelector('{words}')?.textContent)", 20)
        check(b.eval(shown) == screen, f"without its script '{link}' shows only the {screen}, with a message")
    b.page("Network.setBlockedURLs", {"urls": []}); b.page("Network.setCacheDisabled", {"cacheDisabled": False}); b.page("Network.disable")

# The studio effects, looked at through the small pictures they draw. Runs with the slider open, or on one part.
EFFECTS = r"""(async () => { const { DataUtils: D } = await import('three'), v = takeApart, s = v.studio, r = s.renderer, id = location.hash.split('/')[1], out = []; const ok = (c, m) => out.push([!!c, m]);
  const peak = (rt, ch) => { const p = new Uint16Array(rt.width * rt.height * 4); r.readRenderTargetPixels(rt, 0, 0, rt.width, rt.height, p); let m = 0; for (let i = ch; i < p.length; i += 4) m = Math.max(m, D.fromHalfFloat(p[i])); return m; };
  const at = t => { v.time = v.focusTime = t; v.def.update?.(t, v.focus?.id || null, t, v.e); v.sparks(); s.render(); };
  const focus = f => { v.setFocus(f); v.settle(); };
  s.setFx(2); s.setTier('medium'); v.setExplode(1); v.settle(); s.render();
  const shown = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); shown.canvas.width = 160; shown.canvas.height = 100;
  const grab = () => { s.render(); shown.clearRect(0, 0, 160, 100); shown.drawImage(r.domElement, 0, 0, 160, 100); return [...shown.getImageData(0, 0, 160, 100).data]; };
  const change = (a, b) => a.reduce((m, x, i) => Math.max(m, Math.abs(x - b[i])), 0);
  ok(s.mirrors && peak(s.mirror.soft, 3) > .05, 'the floor mirrors the object'); const a = grab(); s.setFx(1); const b = grab(); s.setFx(2); ok(change(a, b) > 6, 'and the mirror shows on screen (' + change(a, b) + ')');
  ok(r.toneMapping === 5 /* custom */ && r.info.programs.some(p => /ACESFilmicToneMapping\( color \);\s*float l/.test(r.getContext().getShaderSource(p.fragmentShader))), 'the grade is part of the surface shaders');
  const lit = { keyswitch: ['board', 1, 2.3], engine: ['plug', 2.754, 1], motor: ['coils', 1, null] }[id];
  ok(!s.bloom.mesh.visible, 'nothing blooms while nothing gives off light');
  if (lit) { focus(lit[0]); at(lit[1]); ok(s.bloom.mesh.visible && peak(s.bloom.b[0], 0) > .05, lit[0] + ' blooms while lit'); if (lit[2]) { at(lit[2]); ok(!s.bloom.mesh.visible, lit[0] + ' stops blooming when it goes out'); } focus(null); }
  if (id === 'lens') { focus('front'); let beams = 0; v.focus.fx.traverseVisible(o => { if (o.material?.uniforms?.ends) beams++; }); ok(beams, 'light is a visible beam through the lens'); focus(null); }
  if (id === 'mecanum') { let n = 0; v.byId.rollers.obj.traverse(o => { if (o.isInstancedMesh) n += o.count; }); ok(n === 20, 'ten rollers, two draws'); }
  // a slow machine loses the effects first, then sharpness
  const steps = [], fixed = v.fixedTier; v.fixedTier = false; v.warm = 0; v.slow = 0; let was = ''; for (let i = 0; i < 600; i++) { Object.getPrototypeOf(v).pace.call(v, .05); const now = s.fx + s.tier; if (now !== was) steps.push(was = now); }
  ok(steps.join() === '2medium,1medium,0medium,0low', 'slow machine steps down: ' + steps); s.render(); ok(!s.mirror.mesh.visible && !s.bloom.mesh.visible, 'and then draws no effects');
  if (v.halos.length) ok(!s.blooms && (v.sparks(), v.halos.every(h => h.material.visible)), 'painted glow stands in for bloom');
  v.fixedTier = fixed; s.setFx(2); s.setTier('low'); v.setExplode(0); v.settle(); return JSON.stringify(out); })()"""

def effects(b, oid):
    for c, m in json.loads(b.eval(EFFECTS)): check(c, f"{oid} effects: {m}")

def browser():
    """One browser, each object loaded once and then checked at both screen shapes: quick, and light on memory."""
    s, base = serve(); b = Browser(*SIZES[0])
    try:
        first_paint(b, base)
        b.page("Page.navigate", {"url": base + "index.html"}); b.wait_for("document.querySelector('#cards a')", 40)
        b.eval("localStorage.setItem('take-apart.quality', 'low')")  # geometry checks need no shadows
        for o in OBJECTS:
            ids = [p["id"] for p in o["parts"]]
            if o is OBJECTS[0]: open_object(b, base, o["id"])
            else:
                b.eval(f"location.hash = '#/{o['id']}'"); b.wait_for(f"takeApart.running && document.querySelector('#loading').className === 'done' && takeApart.byId['{ids[0]}'] && document.title.startsWith({json.dumps(o['title'])})", 60)
            b.eval("takeApart.running = false; takeApart.studio.render()")
            check(b.eval("takeApart.parts.map(p => p.id).sort().join()") == ",".join(sorted(ids)), f"{o['id']}: model parts match the scripts")
            check(b.eval("document.querySelectorAll('#parts button').length") == len(ids), f"{o['id']}: every part has a keyboard button")
            for w, h in SIZES:
                b.page("Emulation.setDeviceMetricsOverride", {"width": w, "height": h, "deviceScaleFactor": 1, "mobile": False}); b.wait_for(f"takeApart.studio.w === {w}", 10)
                shape(b, o, ids, f"{w}x{h} {o['id']}")
            if o["id"] == "watch": watch(b)
            effects(b, o["id"])
            b.page("Emulation.setDeviceMetricsOverride", {"width": SIZES[0][0], "height": SIZES[0][1], "deviceScaleFactor": 1, "mobile": False})
        # turn the screen while it is running: the camera has to find the object again
        b.eval("takeApart.setExplode(1); takeApart.settle()"); b.page("Emulation.setDeviceMetricsOverride", {"width": 390, "height": 844, "deviceScaleFactor": 1, "mobile": False}); b.wait_for("takeApart.studio.w === 390", 10)
        check(b.eval("(() => { const v = takeApart; for (let i = 0; i < 200; i++) v.step(.03); return v.controls.target.distanceTo(v.goal.target) < .05 && Math.abs(v.camera.position.distanceTo(v.controls.target) - v.goal.dist) < .1; })()"), "turning the screen re-aims the camera")
        b.page("Emulation.setDeviceMetricsOverride", {"width": SIZES[0][0], "height": SIZES[0][1], "deviceScaleFactor": 1, "mobile": False}); b.wait_for(f"takeApart.studio.w === {SIZES[0][0]}", 10); b.eval("takeApart.settle()")
        playback(b, OBJECTS[-1])
        errs = list(dict.fromkeys(b.errors())); check(not errs, f"no console errors {errs[:3]}")
    finally: b.close(); s.shutdown()

def playback(b, o):
    """Really play one voice-over (muted browser): the lit word must be the one being spoken."""
    p = o["parts"][0]; T = json.loads((ROOT / f"data/timings/{o['id']}.json").read_text(encoding="utf-8"))[p["id"]]
    b.eval(f"location.hash = '#/{o['id']}/{p['id']}'"); b.wait_for("document.querySelector('#play').classList.contains('on')", 10)
    b.wait_for("document.querySelectorAll('#script .said').length > 4", 15)
    q = "(() => { const w = [...document.querySelectorAll('#script span')]; return [w.findIndex(x => x.classList.contains('now')), +document.querySelector('#progress').style.transform.slice(7, -1)]; })()"
    i, frac = b.eval(q); t = frac * T["dur"]; check(T["s"][i] <= t + .1 and (i + 1 >= len(T["s"]) or t <= T["s"][i + 1] + .1), f"the lit word is the spoken word (word {i} at {t:.2f} s)")
    b.eval("document.querySelector('#play').click()"); a = b.eval(q); time.sleep(.5); check(a == b.eval(q) and not b.eval("document.querySelector('#play').classList.contains('on')"), "pause holds the voice and the caption")
    b.eval("document.querySelector('#replay').click()"); time.sleep(.4); check(b.eval(q)[1] < a[1] and b.eval("document.querySelector('#play').classList.contains('on')"), "replay starts again from the beginning")
    b.eval("document.querySelector('#mute').click()"); check(b.eval("document.querySelector('#mute').getAttribute('aria-pressed')") == "true", "mute switches the voice off"); b.eval("document.querySelector('#mute').click()")
    b.page("Input.dispatchKeyEvent", {"type": "keyDown", "key": "Escape", "code": "Escape"}); b.wait_for("document.querySelector('#card').hidden && !document.querySelector('#play').classList.contains('on')", 5); check(True, "Escape goes back and stops the voice")

def shape(b, o, ids, n):
    hits = b.eval(PICK)
    for i in ids: check(i in hits, f"{n}/{i}: can be hit by a ray in the exploded view")
    for i, (x, y) in hits.items():  # one real mouse click, end to end
        if b.eval(f"document.elementFromPoint({x},{y})?.id") != "stage": continue
        for k in ("mousePressed", "mouseReleased"): b.page("Input.dispatchMouseEvent", {"type": k, "x": x, "y": y, "button": "left", "clickCount": 1})
        b.wait_for(f"location.hash.endsWith('/{i}')", 8); check(True, f"{n}: a mouse click opens a part"); break
    else: check(False, f"{n}: some part can be clicked")
    for p in o["parts"]:
        b.eval(f"location.hash = '#/{o['id']}/{p['id']}'"); b.wait_for(f"!document.querySelector('#card').hidden && document.querySelector('#partname').textContent === {json.dumps(p['name'])}", 10)
        check(b.eval("document.querySelector('#script').textContent.trim()") == p["script"], f"{n}/{p['id']}: caption matches the script")
        check(b.eval(f"(() => {{ const v = takeApart; v.settle(); return v.focus.id === '{p['id']}' && v.focus.op === 1 && isFinite(v.camera.position.x); }})()"), f"{n}/{p['id']}: isolates")
    b.eval(f"location.hash = '#/{o['id']}'"); b.wait_for("document.querySelector('#card').hidden", 10)
    check(b.eval(HOME) == [], f"{n}: slider at 0 returns every part exactly to its place")

WATCH = r"""(async () => {
  const { createSim, N, AT, MOD, BEAT, SPRING, swing } = await import('./js/objects/watch-sim.js'), T = Math.PI * 2, out = [], ok = (c, m) => out.push([!!c, m]), near = (a, b, e = 1e-6) => Math.abs(a - b) < e;
  // a whole beat at a time, so the escapement is at the same point of its cycle before and after
  const run = (s, sec, dt) => { const a = { ...s }; for (let t = 0; t < sec - dt / 2; t += dt) s.step(dt); return a; };
  let s = createSim(); s.wound = 6; let a = run(s, 60, 1 / 6); ok(near(s.sweep - a.sweep, T), 'seconds hand: 1 turn in 60 s');
  s = createSim(); a = run(s, 3600, .5); ok(near(s.centre - a.centre, T, 1e-5), 'minute hand: 1 turn in 1 h'); ok(near(s.beats - a.beats, 21600, 1e-6), '21,600 beats in 1 h');
  a = run(s, 43200, 1); ok(near(s.hour - a.hour, T, 1e-4), 'hour hand: 1 turn in 12 h'); ok(near(s.centre - a.centre, 12 * T, 1e-4), 'minute hand: 12 turns in 12 h');
  const pairs = [['escape', N.escapePinion, 'fourth', N.fourth], ['fourth', N.fourthPinion, 'third', N.third], ['third', N.thirdPinion, 'centre', N.centre], ['centre', N.centrePinion, 'barrel', N.barrel], ['third', N.third, 'sweep', N.sweepPinion], ['centre', N.cannon, 'minute', N.minute], ['minute', N.minutePinion, 'hour', N.hour],
    ['rotor', N.rotor, 'reverser1', N.reverser], ['reverser1', N.reverser, 'reverser2', N.reverser], ['reduction', N.reduction, 'pinion1', N.reverserPinion], ['reduction', N.reduction, 'pinion2', N.reverserPinion], ['ratchetAngle', N.ratchet, 'reduction', N.reductionPinion], ['ratchetAngle', N.ratchet, 'crownWheel', N.crownWheel]];
  s = createSim(); for (let i = 0; i < 40; i++) s.step(.013); a = { ...s }; for (let i = 0; i < 70; i++) s.step(.011);
  for (const [p, n, q, m] of pairs) { const u = s[p] - a[p], v = s[q] - a[q]; ok(Math.abs(u) > 1e-9 && u * v < 0 && near(u * n, -v * m, 1e-9), `${p} and ${q} turn opposite ways at ${n}:${m}`); }
  // teeth really interleave: where two pitch circles touch, one gear shows a tooth and the other a gap
  const at = { escape: 'E', fourth: 'F', third: 'T', centre: 'C', barrel: 'B', sweep: 'C', minute: 'MW', hour: 'C', rotor: 'C', reverser1: 'R1', reverser2: 'R2', reduction: 'W', pinion1: 'R1', pinion2: 'R2', ratchetAngle: 'B', crownWheel: 'CW' };
  const mod = [MOD.fourth, MOD.third, MOD.centre, MOD.barrel, MOD.sweep, MOD.cannon, MOD.minute, MOD.rotor, MOD.rotor, MOD.reduction, MOD.reduction, MOD.ratchet, MOD.ratchet];
  pairs.forEach(([p, n, q, m], i) => { const A = AT[at[p]], B = AT[at[q]], d = Math.atan2(B[1] - A[1], B[0] - A[0]), f = x => x - Math.floor(x), u = f((d - s[p]) * n / T), v = f(-(d + Math.PI - s[q]) * m / T); ok(near(f(u - v + .25), .75, 1e-6) , `${p} and ${q}: tooth meets gap`); ok(near(Math.hypot(B[0] - A[0], B[1] - A[1]), (n + m) * mod[i] / 2, 1e-9), `${p} and ${q}: pitch circles touch`); });
  // escapement: exactly one half-tooth step per swing, only while the balance is near the middle, held still the rest of the time
  s = createSim(); let steps = 0, bad = 0, wrong = 0, still = 0, prev = s.beats, pb = s.balance;
  for (let i = 0; i < 6000; i++) { s.step(1 / 1800); if (s.beats < prev - 1e-9) bad++; if (s.beats > prev + 1e-12 && Math.min(Math.abs(s.balance), Math.abs(pb)) > BEAT.lift / 2 + 1e-9) wrong++; if (Math.sign(s.balance) !== Math.sign(pb)) steps++; if (s.phase === 'locked') still++; prev = s.beats; pb = s.balance; }
  ok(steps === 20 && near(s.beats, createSim().beats + 20, 1e-6), 'escape wheel makes one step per swing (20 in 20)'); ok(!bad && !wrong, 'it never runs back, and only moves while the ruby pin is in the fork'); ok(still / 6000 > .8, 'and stands still for most of each swing');
  // the drawn shapes: no tooth may cut into a ruby, and a locked tooth must be resting against one
  const { overlap } = await import('./js/objects/watch-sim.js'); s = createSim(); let deep = -1, loose = 0, locks = 0; const when = {};
  for (let i = 0; i < 4000; i++) { s.step(1 / 6000); const d = overlap(s.escape, s.fork); deep = Math.max(deep, d); when[s.phase] = Math.max(when[s.phase] ?? -1, d); if (s.phase === 'locked') { locks++; if (d < -.004) loose++; } }
  ok(deep < .004, `teeth never cut into the rubies (deepest ${JSON.stringify(when)}, a tooth is .12 tall)`); ok(locks > 3000 && !loose, `a locked tooth rests on a ruby (${loose} of ${locks} loose)`);
  // winding: both directions of swing add to the spring, a full spring slips, an empty one stops the watch
  for (const sign of [1, -1]) { s = createSim(); let g = 0, n = 0; for (let i = 0; i < 9000; i++) { const w = s.wound, b = s.barrel, r = s.rotor; s.step(.01); if (Math.sign(s.rotor - r) === sign) { n += Math.abs(s.rotor - r) / T; g += s.wound - w + Math.abs(s.barrel - b) / T; } } ok(near(n / g, N.reverser / N.rotor * N.reduction / N.reverserPinion * N.ratchet / N.reductionPinion, 1e-3) && near(n / g, 122.5, .2), `rotor swinging ${sign > 0 ? 'one way' : 'the other way'} winds, ${(n / g).toFixed(1)} turns to 1`); }
  s = createSim(); s.wound = SPRING.usable; run(s, 30, .05); ok(s.wound <= SPRING.usable && s.slip > 0, 'a full spring slips instead of overwinding');
  s = createSim(); s.wound = 0; const h = s.seconds; s.wrist = 0; s.step(1e-9); s.wound = 0; s.step(0); ok(s.seconds - h < .01, 'an empty spring stops the watch');
  ok(near(SPRING.usable * N.barrel / N.centrePinion, 42, .01), 'a full wind lasts 42 h');
  // and the model shows what the simulation says
  const v = window.takeApart, g = v.def.api.sim; v.def.update(v.time + 3.3, null, 0); const by = v.byId;
  ok(near(by.train.obj.children[0].rotation.y, g.centre) && near(by.train.obj.children[1].rotation.y, g.third) && near(by.train.obj.children[2].rotation.y, g.fourth) && near(by.escape.obj.children[0].rotation.y, g.escape) && near(by.fork.obj.children[0].rotation.y, g.fork), 'the drawn wheels follow the simulation');
  document.querySelector('#slow').click(); for (let i = 0; i < 200; i++) v.def.update(v.time + 3.3 + i * .02, null, 0); ok(near(g.rate, 1 / 12, 1e-3), 'slow motion slows the whole watch'); document.querySelector('#slow').click();
  document.querySelector('#follow').click(); ok(v.chain && v.byId.plate.opGoal < .2 && v.byId.train.opGoal === 1, 'follow the power fades everything outside the chain'); document.querySelector('#follow').click(); ok(!v.chain, 'and switches off again');
  return JSON.stringify(out);
})()"""

def watch(b):
    for c, m in json.loads(b.eval(WATCH)): check(c, "watch: " + m)

if __name__ == "__main__":
    t0 = time.time(); crash = []
    def run(f, *a):
        try: f(*a)
        except Exception as e: crash.append(f"{f.__name__}{a}: {e!r}")
    jobs = [threading.Thread(target=run, args=(files,)), threading.Thread(target=run, args=(browser,))]
    for j in jobs: j.start(); time.sleep(.2)
    for j in jobs: j.join()
    for c in crash: print("  CRASH", c)
    print(f"{good[0]} passed, {len(bad)} failed, {len(crash)} crashed, {time.time() - t0:.0f} s"); sys.exit(bool(bad or crash))
