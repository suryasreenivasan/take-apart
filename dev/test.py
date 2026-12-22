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
  for (const n of [40, 90, 170]) { if (!left.size) break; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    if (!left.size) break; const x = (i + .5) / n * W, y = (j + .5) / n * H, id = v.pick(x, y); if (id && left.delete(id)) out[id] = [x, y]; } }
  return out; })()"""
HOME = """(() => { const v = takeApart; v.setExplode(0); v.settle(); v.step(.016);
  return v.parts.filter(p => !p.obj.position.equals(p.home) || p.op !== 1 || p.mats.some(m => m.opacity !== m.userData.opacity)).map(p => p.id); })()"""

def browser(size):
    s, base = serve(); b = Browser(*size); tag = f"{size[0]}x{size[1]}"
    try:
        b.page("Page.navigate", {"url": base + "LICENSE"}); time.sleep(.4); b.eval("localStorage.setItem('take-apart.quality', 'low')")  # geometry checks need no shadows
        for o in OBJECTS:
            open_object(b, base, o["id"]); ids = [p["id"] for p in o["parts"]]; n = f"{tag} {o['id']}"
            check(b.eval("takeApart.parts.map(p => p.id).sort().join()") == ",".join(sorted(ids)), f"{n}: model parts match the scripts")
            check(b.eval("document.querySelectorAll('#parts button').length") == len(ids), f"{n}: every part has a keyboard button")
            hits = b.eval(PICK)
            for i in ids: check(i in hits, f"{n}/{i}: can be hit by a ray in the exploded view")
            if hits:  # one real mouse click, end to end
                i, (x, y) = next(iter(hits.items()))
                blocked = b.eval(f"document.elementFromPoint({x},{y}).id") != "stage"
                if not blocked:
                    for k in ("mousePressed", "mouseReleased"): b.page("Input.dispatchMouseEvent", {"type": k, "x": x, "y": y, "button": "left", "clickCount": 1})
                    b.wait_for(f"location.hash.endsWith('/{i}')", 4)
            for p in o["parts"]:
                b.eval(f"location.hash = '#/{o['id']}/{p['id']}'"); b.wait_for(f"!document.querySelector('#card').hidden && document.querySelector('#partname').textContent === {json.dumps(p['name'])}", 5)
                check(b.eval("document.querySelector('#script').textContent.trim()") == p["script"], f"{n}/{p['id']}: caption matches the script")
                check(b.eval(f"(() => {{ const v = takeApart; v.settle(); return v.focus.id === '{p['id']}' && v.parts.filter(p => p.op === 1).length >= 1 && isFinite(v.camera.position.x); }})()"), f"{n}/{p['id']}: isolates")
            b.eval(f"location.hash = '#/{o['id']}'"); b.wait_for("document.querySelector('#card').hidden", 5)
            check(b.eval(HOME) == [], f"{n}: slider at 0 returns every part exactly to its place")
        errs = [e for e in dict.fromkeys(b.errors())]
        check(not errs, f"{tag}: no console errors {errs[:3]}")
    finally: b.close(); s.shutdown()

if __name__ == "__main__":
    t0 = time.time(); crash = []
    def run(f, *a):
        try: f(*a)
        except Exception as e: crash.append(f"{f.__name__}{a}: {e!r}")
    jobs = [threading.Thread(target=run, args=(files,)), threading.Thread(target=run, args=(browser, (1280, 800))), threading.Thread(target=run, args=(browser, (390, 844)))]
    for j in jobs: j.start(); time.sleep(.2)
    for j in jobs: j.join()
    for c in crash: print("  CRASH", c)
    print(f"{good[0]} passed, {len(bad)} failed, {len(crash)} crashed, {time.time() - t0:.0f} s"); sys.exit(bool(bad or crash))
