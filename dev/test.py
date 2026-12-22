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

def browser():
    """One browser, each object loaded once and then checked at both screen shapes: quick, and light on memory."""
    s, base = serve(); b = Browser(*SIZES[0])
    try:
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
            b.page("Emulation.setDeviceMetricsOverride", {"width": SIZES[0][0], "height": SIZES[0][1], "deviceScaleFactor": 1, "mobile": False})
        playback(b, OBJECTS[-1])
        errs = list(dict.fromkeys(b.errors())); check(not errs, f"no console errors {errs[:3]}")
    finally: b.close(); s.shutdown()

def playback(b, o):
    """Really play one voice-over (muted browser): the lit word must be the one being spoken."""
    p = o["parts"][0]; T = json.loads((ROOT / f"data/timings/{o['id']}.json").read_text(encoding="utf-8"))[p["id"]]
    b.eval(f"location.hash = '#/{o['id']}/{p['id']}'"); b.wait_for("document.querySelector('#play').classList.contains('on')", 10)
    b.wait_for("document.querySelectorAll('#script .said').length > 4", 15)
    q = "(() => { const w = [...document.querySelectorAll('#script span')]; return [w.findIndex(x => x.classList.contains('now')), new DOMMatrix(getComputedStyle(document.querySelector('#progress')).transform).a]; })()"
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
